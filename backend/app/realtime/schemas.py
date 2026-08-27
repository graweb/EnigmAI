from typing import Any, Literal

from pydantic import BaseModel, Field


RoomEventType = Literal[
    "player_joined",
    "player_left",
    "chat_message",
    "nexus_message_start",
    "nexus_message_delta",
    "nexus_message_done",
    "nexus_message_error",
    "inventory_update",
    "puzzle_update",
    "room_state",
    "system_message",
]


class Player(BaseModel):
    id: str
    name: str


class RoomEvent(BaseModel):
    type: RoomEventType
    room_code: str
    player: Player | None = None
    payload: dict[str, Any] = Field(default_factory=dict)


class ClientMessage(BaseModel):
    type: Literal["chat_message", "inventory_update", "puzzle_update"]
    payload: dict[str, Any] = Field(default_factory=dict)
