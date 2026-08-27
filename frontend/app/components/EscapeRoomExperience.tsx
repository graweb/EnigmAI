import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { EscapeRoomScene } from "./scene/EscapeRoomScene";
import { Hud } from "./Hud";
import { useEscapeRoomStore } from "../store/useEscapeRoomStore";

export function EscapeRoomExperience() {
  const gameStarted = useEscapeRoomStore((state) => state.gameStarted);
  const roomCode = useEscapeRoomStore((state) => state.roomCode);
  const cameraResetKey = gameStarted ? `room-${roomCode}` : "lobby";

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070d14] text-white">
      <Canvas
        key={cameraResetKey}
        shadows
        camera={{ position: [0.15, 2.18, 7.25], fov: 43 }}
        gl={{ antialias: true }}
        dpr={[1, 2]}
        className="h-full w-full"
      >
        <color attach="background" args={["#111821"]} />
        <fog attach="fog" args={["#111821", 7, 14]} />
        <Suspense fallback={null}>
          <EscapeRoomScene />
          <Environment preset="night" />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 2.8}
          maxPolarAngle={Math.PI / 2.05}
          minAzimuthAngle={-0.42}
          maxAzimuthAngle={0.42}
          target={[0, 1.48, 0.25]}
        />
      </Canvas>
      {gameStarted ? <Hud /> : <StartOverlay />}
    </main>
  );
}

function StartOverlay() {
  const [name, setName] = useState("");
  const [rooms, setRooms] = useState<OpenRoom[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [nameError, setNameError] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const playersTotal = useEscapeRoomStore((state) => state.playersTotal);
  const startGame = useEscapeRoomStore((state) => state.startGame);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    setRoomError("");

    try {
      const response = await fetch(`${apiUrl}/rooms`, { cache: "no-store" });
      if (!response.ok) throw new Error("Não foi possível carregar as salas.");
      const data = (await response.json()) as OpenRoom[];
      setRooms(data);
    } catch {
      setRoomError("Backend indisponível. Verifique se a API está rodando.");
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadRooms();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadRooms]);

  async function createRoom() {
    setCreatingRoom(true);
    setRoomError("");

    try {
      const response = await fetch(`${apiUrl}/rooms`, { method: "POST" });
      if (!response.ok) throw new Error("Não foi possível criar uma sala.");
      await loadRooms();
    } catch {
      setRoomError("Não foi possível criar uma nova sala agora.");
    } finally {
      setCreatingRoom(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstAvailableRoom = rooms[0];
    if (!firstAvailableRoom) {
      setRoomError("Crie uma sala antes de iniciar.");
      return;
    }

    enterRoom(firstAvailableRoom.room_code);
  }

  function enterRoom(roomCode: string) {
    if (!name.trim()) {
      setNameError(true);
      return;
    }

    setNameError(false);
    startGame(name, roomCode);
  }

  return (
    <div className="absolute inset-0 z-[100] grid place-items-center bg-[#020711]/72 px-6 backdrop-blur-sm">
      <form
        className="pointer-events-auto w-full max-w-[560px] rounded-xl border border-emerald-300/25 bg-[#08131d]/95 p-7 shadow-[0_24px_90px_rgba(0,0,0,.45)]"
        onSubmit={handleSubmit}
      >
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">
            Lobby Nexus
          </p>
          <h1 className="mt-3 text-2xl font-bold text-white">Entrar no EnigmAI</h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Informe seu nome e escolha uma sala aberta. Cada sala aceita até {playersTotal} jogadores.
          </p>
        </div>

        <label className="text-sm font-medium text-slate-200" htmlFor="player-name">
          Nome do jogador
        </label>
        <input
          autoFocus
          aria-invalid={nameError}
          className={`mt-2 w-full rounded-lg border bg-[#07111b] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 ${
            nameError
              ? "border-red-400 focus:border-red-300"
              : "border-white/12 focus:border-emerald-300/60"
          }`}
          id="player-name"
          maxLength={24}
          onChange={(event) => {
            setName(event.target.value);
            if (event.target.value.trim()) setNameError(false);
          }}
          placeholder="Ex: Gustavo"
          value={name}
        />
        {nameError ? (
          <p className="mt-2 text-sm text-red-300">Favor, digite seu nome</p>
        ) : null}

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-100">Salas abertas</h2>
            <button
              className="rounded-lg border border-emerald-300/30 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-400/10 disabled:cursor-wait disabled:opacity-60"
              disabled={creatingRoom}
              onClick={createRoom}
              type="button"
            >
              {creatingRoom ? "Criando..." : "Nova sala"}
            </button>
          </div>

          <div className="max-h-[220px] space-y-2 overflow-y-auto pr-1">
            {loadingRooms ? (
              <p className="rounded-lg border border-white/8 bg-white/5 px-4 py-3 text-sm text-slate-300">
                Buscando salas abertas...
              </p>
            ) : null}

            {!loadingRooms && rooms.length === 0 ? (
              <p className="rounded-lg border border-white/8 bg-white/5 px-4 py-3 text-sm text-slate-300">
                Nenhuma sala aberta no momento.
              </p>
            ) : null}

            {rooms.map((room) => (
              <button
                className="flex w-full items-center justify-between gap-4 rounded-lg border border-white/10 bg-[#07111b] px-4 py-3 text-left transition hover:border-emerald-300/50 hover:bg-emerald-400/8 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={room.players >= room.max_players}
                key={room.room_id}
                onClick={() => enterRoom(room.room_code)}
                type="button"
              >
                <span>
                  <span className="block text-sm font-bold text-white">Sala {room.room_code}</span>
                  <span className="mt-1 block text-xs text-slate-400">
                    {room.available_slots}{" "}
                    {room.available_slots === 1
                      ? "vaga disponível"
                      : "vagas disponíveis"}
                  </span>
                </span>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
                  Entrar
                </span>
              </button>
            ))}
          </div>

          {roomError ? <p className="mt-3 text-sm text-red-300">{roomError}</p> : null}
        </div>
      </form>
    </div>
  );
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type OpenRoom = {
  room_code: string;
  room_id: string;
  players: number;
  max_players: number;
  available_slots: number;
  status: string;
};
