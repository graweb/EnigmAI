import asyncio
from datetime import datetime, timezone
from uuid import UUID
from uuid import uuid4

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from redis.asyncio import Redis
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redis import get_redis
from app.db.database import async_session, get_session
from app.llm.nexus import stream_nexus_reply
from app.models import Room as DbRoom
from app.models import RoomEvent as DbRoomEvent
from app.models import RoomPlayer as DbRoomPlayer
from app.realtime.room_manager import room_manager
from app.realtime.schemas import ClientMessage, Player, RoomEvent

router = APIRouter(prefix="/rooms", tags=["rooms"])
MAX_PLAYERS_PER_ROOM = 4


@router.post("")
async def create_room(session: AsyncSession = Depends(get_session)) -> dict[str, str]:
    room_code = uuid4().hex[:6].upper()
    room = DbRoom(code=room_code)
    session.add(room)
    await session.commit()

    redis = get_redis()
    await redis.hset(
        f"room:{room_code}:metadata",
        mapping={"status": "waiting", "current_puzzle": "door_keypad"},
    )

    return {"room_code": room_code, "room_id": str(room.id)}


@router.get("")
async def list_open_rooms(session: AsyncSession = Depends(get_session)) -> list[dict[str, object]]:
    result = await session.execute(
        select(DbRoom)
        .where(DbRoom.status.in_(["waiting", "playing"]))
        .order_by(DbRoom.created_at.desc())
    )
    rooms = result.scalars().all()
    redis = get_redis()
    open_rooms: list[dict[str, object]] = []

    for room in rooms:
        players = await redis.hlen(f"room:{room.code}:players")
        if players >= MAX_PLAYERS_PER_ROOM:
            continue

        open_rooms.append(
            {
                "room_code": room.code,
                "room_id": str(room.id),
                "players": players,
                "max_players": MAX_PLAYERS_PER_ROOM,
                "available_slots": MAX_PLAYERS_PER_ROOM - players,
                "status": room.status,
            }
        )

    return open_rooms


@router.get("/{room_code}")
async def get_room(
    room_code: str,
    session: AsyncSession = Depends(get_session),
) -> dict[str, object]:
    result = await session.execute(select(DbRoom).where(DbRoom.code == room_code))
    room = result.scalar_one_or_none()
    redis = get_redis()
    players = await redis.hlen(f"room:{room_code}:players")
    metadata = await redis.hgetall(f"room:{room_code}:metadata")

    return {
        "room_code": room_code,
        "room_id": str(room.id) if room is not None else None,
        "players": players,
        "metadata": metadata
        or {
            "status": room.status if room is not None else "waiting",
            "current_puzzle": room.current_puzzle if room is not None else "door_keypad",
        },
    }


@router.websocket("/{room_code}/ws")
async def room_websocket(
    websocket: WebSocket,
    room_code: str,
    player_id: str | None = None,
    player_name: str = "Explorador",
) -> None:
    redis = get_redis()
    safe_player_name = player_name.strip()[:24] or "Explorador"
    player = Player(id=player_id or uuid4().hex, name=safe_player_name)
    player_key = f"room:{room_code}:players"
    existing_player = await redis.hexists(player_key, player.id)
    players_online = await redis.hlen(player_key)

    if players_online >= MAX_PLAYERS_PER_ROOM and not existing_player:
        await websocket.accept()
        await websocket.send_json(
            RoomEvent(
                type="system_message",
                room_code=room_code,
                payload={
                    "content": "Sala cheia. Esta sala aceita no máximo 4 jogadores.",
                },
            ).model_dump()
        )
        await websocket.close(code=1008)
        return

    db_room = await get_or_create_room(room_code)
    room_player_id = await persist_player_joined(
        room_id=db_room.id,
        player=player,
    )

    await room_manager.connect(
        websocket=websocket,
        redis=redis,
        room_code=room_code,
        player=player,
    )
    await persist_room_event(
        room_id=db_room.id,
        event=RoomEvent(type="player_joined", room_code=room_code, player=player),
    )
    await room_manager.send_room_state(
        websocket=websocket,
        redis=redis,
        room_code=room_code,
    )

    try:
        while True:
            data = await websocket.receive_json()
            message = ClientMessage.model_validate(data)
            room_event = RoomEvent(
                type=message.type,
                room_code=room_code,
                player=player,
                payload=message.payload,
            )
            await publish_and_persist(
                redis=redis,
                room_id=db_room.id,
                event=room_event,
            )
            if message.type == "chat_message":
                asyncio.create_task(
                    answer_with_nexus(
                        redis=redis,
                        room_id=db_room.id,
                        room_code=room_code,
                        player=player,
                        message=message,
                    )
                )
    except WebSocketDisconnect:
        pass
    finally:
        await room_manager.disconnect(
            websocket=websocket,
            redis=redis,
            room_code=room_code,
            player=player,
        )
        await persist_player_left(room_player_id=room_player_id)
        await persist_room_event(
            room_id=db_room.id,
            event=RoomEvent(type="player_left", room_code=room_code, player=player),
        )


async def answer_with_nexus(
    *,
    redis: Redis,
    room_id: UUID,
    room_code: str,
    player: Player,
    message: ClientMessage,
) -> None:
    content = str(message.payload.get("content", "")).strip()
    if not content:
        return

    history_key = f"room:{room_code}:chat_history"
    await redis.rpush(
        history_key,
        f"user::{player.name}::{content}",
    )
    await redis.ltrim(history_key, -20, -1)

    recent_messages = await load_recent_chat_messages(redis=redis, room_code=room_code)
    message_id = uuid4().hex
    full_reply = ""

    await publish_and_persist(
        redis=redis,
        room_id=room_id,
        event=RoomEvent(
            type="nexus_message_start",
            room_code=room_code,
            payload={"id": message_id},
        ),
    )

    try:
        async for token in stream_nexus_reply(
            user_message=content,
            room_code=room_code,
            player_name=player.name,
            recent_messages=recent_messages,
        ):
            full_reply += token
            await room_manager.publish(
                redis=redis,
                event=RoomEvent(
                    type="nexus_message_delta",
                    room_code=room_code,
                    payload={"id": message_id, "delta": token},
                ),
            )

        await redis.rpush(history_key, f"nexus::Nexus IA::{full_reply}")
        await redis.ltrim(history_key, -20, -1)
        await publish_and_persist(
            redis=redis,
            room_id=room_id,
            event=RoomEvent(
                type="nexus_message_done",
                room_code=room_code,
                payload={"id": message_id, "content": full_reply},
            ),
        )
    except Exception:
        fallback = (
            "Meu vínculo com o núcleo local oscilou. Ainda assim, observem o painel "
            "da porta e comparem as formas coloridas com o código 1248."
        )
        await publish_and_persist(
            redis=redis,
            room_id=room_id,
            event=RoomEvent(
                type="nexus_message_error",
                room_code=room_code,
                payload={"id": message_id, "content": fallback},
            ),
        )


async def load_recent_chat_messages(
    *,
    redis: Redis,
    room_code: str,
) -> list[dict[str, str]]:
    raw_messages = await redis.lrange(f"room:{room_code}:chat_history", -8, -1)
    messages: list[dict[str, str]] = []

    for raw_message in raw_messages:
        sender, _, rest = raw_message.partition("::")
        _, _, content = rest.partition("::")
        messages.append({"sender": sender, "content": content})

    return messages


async def publish_and_persist(
    *,
    redis: Redis,
    room_id: UUID,
    event: RoomEvent,
) -> None:
    await room_manager.publish(redis=redis, event=event)
    await persist_room_event(room_id=room_id, event=event)


async def get_or_create_room(room_code: str) -> DbRoom:
    async with async_session() as session:
        result = await session.execute(select(DbRoom).where(DbRoom.code == room_code))
        room = result.scalar_one_or_none()

        if room is None:
            room = DbRoom(code=room_code)
            session.add(room)
            await session.commit()
            await session.refresh(room)

        return room


async def persist_player_joined(*, room_id: UUID, player: Player) -> UUID:
    async with async_session() as session:
        room_player = DbRoomPlayer(
            room_id=room_id,
            player_key=player.id,
            name=player.name,
        )
        session.add(room_player)
        await session.commit()
        return room_player.id


async def persist_player_left(*, room_player_id: UUID) -> None:
    async with async_session() as session:
        await session.execute(
            update(DbRoomPlayer)
            .where(DbRoomPlayer.id == room_player_id)
            .values(left_at=datetime.now(timezone.utc))
        )
        await session.commit()


async def persist_room_event(*, room_id: UUID, event: RoomEvent) -> None:
    if event.type == "nexus_message_delta":
        return

    async with async_session() as session:
        session.add(
            DbRoomEvent(
                room_id=room_id,
                event_type=event.type,
                player_key=event.player.id if event.player else None,
                payload={
                    "room_code": event.room_code,
                    "player": event.player.model_dump() if event.player else None,
                    **event.payload,
                },
            )
        )
        await session.commit()
