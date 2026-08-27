import asyncio
import json
from collections import defaultdict

from fastapi import WebSocket
from redis.asyncio import Redis

from app.realtime.schemas import Player, RoomEvent


class RoomConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)
        self._pubsub_tasks: dict[str, asyncio.Task[None]] = {}
        self._lock = asyncio.Lock()

    async def connect(
        self,
        *,
        websocket: WebSocket,
        redis: Redis,
        room_code: str,
        player: Player,
    ) -> None:
        await websocket.accept()

        async with self._lock:
            self._connections[room_code].add(websocket)
            if room_code not in self._pubsub_tasks:
                self._pubsub_tasks[room_code] = asyncio.create_task(
                    self._listen_to_room(redis=redis, room_code=room_code)
                )

        await redis.hset(f"room:{room_code}:players", player.id, player.model_dump_json())
        await self.publish(
            redis=redis,
            event=RoomEvent(type="player_joined", room_code=room_code, player=player),
        )

    async def disconnect(
        self,
        *,
        websocket: WebSocket,
        redis: Redis,
        room_code: str,
        player: Player,
    ) -> None:
        async with self._lock:
            self._connections[room_code].discard(websocket)
            should_stop = not self._connections[room_code]
            if should_stop:
                self._connections.pop(room_code, None)
                task = self._pubsub_tasks.pop(room_code, None)
                if task is not None:
                    task.cancel()

        await redis.hdel(f"room:{room_code}:players", player.id)
        await self.publish(
            redis=redis,
            event=RoomEvent(type="player_left", room_code=room_code, player=player),
        )

    async def publish(self, *, redis: Redis, event: RoomEvent) -> None:
        encoded = event.model_dump_json()
        await redis.publish(self._channel(event.room_code), encoded)
        await redis.lpush(f"room:{event.room_code}:events", encoded)
        await redis.ltrim(f"room:{event.room_code}:events", 0, 99)

    async def send_room_state(
        self,
        *,
        websocket: WebSocket,
        redis: Redis,
        room_code: str,
    ) -> None:
        players = [
            json.loads(player)
            for player in await redis.hvals(f"room:{room_code}:players")
        ]
        events = [
            json.loads(event)
            for event in reversed(await redis.lrange(f"room:{room_code}:events", 0, 19))
        ]
        await websocket.send_json(
            RoomEvent(
                type="room_state",
                room_code=room_code,
                payload={"players": players, "recent_events": events},
            ).model_dump()
        )

    async def _listen_to_room(self, *, redis: Redis, room_code: str) -> None:
        pubsub = redis.pubsub()
        await pubsub.subscribe(self._channel(room_code))

        try:
            async for message in pubsub.listen():
                if message["type"] != "message":
                    continue

                await self._broadcast(room_code=room_code, data=message["data"])
        except asyncio.CancelledError:
            raise
        finally:
            await pubsub.unsubscribe(self._channel(room_code))
            await pubsub.aclose()

    async def _broadcast(self, *, room_code: str, data: str) -> None:
        stale_connections: list[WebSocket] = []

        for websocket in list(self._connections.get(room_code, set())):
            try:
                await websocket.send_text(data)
            except RuntimeError:
                stale_connections.append(websocket)

        if stale_connections:
            async with self._lock:
                for websocket in stale_connections:
                    self._connections[room_code].discard(websocket)

    @staticmethod
    def _channel(room_code: str) -> str:
        return f"room:{room_code}:events"


room_manager = RoomConnectionManager()
