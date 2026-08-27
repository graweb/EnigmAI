# EnigmAI

Escape room multiplayer com frontend em Next.js/React Three Fiber e backend Python com WebSocket, Redis, PostgreSQL e Ollama.

## Rodando com Docker

```bash
docker compose up -d ollama
docker compose exec ollama ollama pull llama3.2:latest
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Ollama: http://localhost:11434
- Health check: http://localhost:8000/health

O backend usa `http://ollama:11434` dentro do Docker e executa `alembic upgrade head` automaticamente ao subir.

## Migrations

```bash
# Rodar migrations manualmente
docker compose run --rm backend alembic upgrade head

# Criar nova migration
docker compose run --rm backend alembic revision --autogenerate -m "describe change"
```

## Configuração

Copie `.env.example` para `.env` se precisar alterar portas, CORS ou o modelo do Ollama.
