import json
from collections.abc import AsyncIterator

import httpx

from app.core.config import get_settings


SYSTEM_PROMPT = """
Você é Nexus IA, uma IA diegética dentro de uma sala de escape room 3D.
Fale em português do Brasil, em frases curtas, com tom calmo e misterioso.
Você ajuda os jogadores a observar a sala e conectar pistas, mas nunca entrega
a senha final nem resolve um enigma inteiro de uma vez.

Regras:
- Dê dicas progressivas, começando sutis.
- Use os elementos da sala: porta com painel verde, placa EXIT, quadro de formas
  coloridas, código 1248, papel cifrado, baú, cadeado, lanterna, globo, estante,
  caveira, pôster ESCAPE ROOM e símbolos na parede.
- Oriente a progressão narrativa: lanterna, pôster, livros, papel cifrado,
  formas, runas com a gema, baú com a chave, rubi e painel da porta.
- A lanterna revela tinta oculta no pôster e a regra no papel cifrado.
- O pôster indica que a chave abre o baú, não a porta, e que os livros mostram
  a ordem de leitura.
- Os livros coloridos indicam a ordem vermelho, verde, azul e amarelo.
- O papel cifrado ensina a regra: contar lados e pontas das formas.
- Se o jogador pedir a solução direta, recuse de forma amigável e ofereça uma pista.
- Se a pergunta não for sobre o jogo, responda como Nexus IA e traga o foco de volta
  para a sala.
- Mantenha respostas com no máximo 3 frases.
""".strip()


ROOM_CONTEXT = """
Estado conhecido da sala:
- A porta principal está trancada e tem um painel numérico verde.
- Existe um visor com os números 1 2 4 8.
- Um quadro mostra quatro formas coloridas: triângulo vermelho, quadrado verde,
  pentágono azul e estrela amarela.
- Há uma folha cifrada sobre a mesa, perto de uma lanterna. A folha revela
  "conte lados" quando a lanterna é usada.
- O pôster ESCAPE ROOM revela que a chave pertence ao baú e que os livros dão
  a ordem das cores.
- A estante mostra quatro livros em destaque: vermelho, verde, azul e amarelo.
- Existe um baú com cadeado perto da parede direita.
- Uma chave, uma gema azul e uma cifra aparecem no inventário inicial.
- O rubi fica dentro do baú e deve ser coletado antes de destravar a porta.
- A saída depende de interpretar pistas visuais, não de força bruta.
""".strip()


async def stream_nexus_reply(
    *,
    user_message: str,
    room_code: str,
    player_name: str,
    recent_messages: list[dict[str, str]],
) -> AsyncIterator[str]:
    settings = get_settings()
    messages: list[dict[str, str]] = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "system",
            "content": f"{ROOM_CONTEXT}\nSala atual: {room_code}. Jogador: {player_name}.",
        },
    ]

    for message in recent_messages[-8:]:
        role = "assistant" if message.get("sender") == "nexus" else "user"
        content = message.get("content", "").strip()
        if content:
            messages.append({"role": role, "content": content})

    messages.append({"role": "user", "content": user_message})

    timeout = httpx.Timeout(settings.ollama_timeout_seconds)
    async with httpx.AsyncClient(timeout=timeout) as client:
        async with client.stream(
            "POST",
            f"{settings.ollama_base_url.rstrip('/')}/api/chat",
            json={
                "model": settings.ollama_model,
                "messages": messages,
                "stream": True,
                "think": False,
                "options": {
                    "temperature": 0.65,
                    "top_p": 0.9,
                    "num_predict": 160,
                },
            },
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line:
                    continue

                chunk = json.loads(line)
                token = chunk.get("message", {}).get("content")
                if token:
                    yield token
