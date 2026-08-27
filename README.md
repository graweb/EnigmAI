# EnigmAI

Escape room multiplayer com frontend em Next.js/React Three Fiber e backend Python com WebSocket, Redis e PostgreSQL.

## Rodando com Docker

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Health check: http://localhost:8000/health

O backend executa `alembic upgrade head` automaticamente quando o container sobe.

## Migrations

Para rodar migrations manualmente:

```bash
docker compose run --rm backend alembic upgrade head
```

Para criar uma nova migration:

```bash
docker compose run --rm backend alembic revision --autogenerate -m "describe change"
```

## WebSocket da sala

Conecte em:

```text
ws://localhost:8000/rooms/{ROOM_CODE}/ws?player_name=Gustavo
```

Mensagens aceitas pelo backend:

```json
{
  "type": "chat_message",
  "payload": {
    "message": "Como abrimos a porta?"
  }
}
```

Tipos suportados:

- `chat_message`
- `inventory_update`
- `puzzle_update`
