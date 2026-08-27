import {
  Clock3,
  LogOut,
  RotateCcw,
  Send,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { Suspense, FormEvent, useEffect, useRef, useState } from "react";
import { AssetModel, assetPaths } from "./scene/AssetModel";
import { useEscapeRoomStore } from "../store/useEscapeRoomStore";

export function Hud() {
  const [draftMessage, setDraftMessage] = useState("");
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [virusDetected, setVirusDetected] = useState(false);
  const [completionShaking, setCompletionShaking] = useState(false);
  const eyeTargetRef = useRef({ x: 0, y: 0 });
  const eyeCurrentRef = useRef({ x: 0, y: 0 });
  const chatViewportRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const {
    roomCode,
    playerName,
    playersOnline,
    playersTotal,
    remainingTime,
    inventory,
    selectedItem,
    chatMessages,
    connectionStatus,
    completionVisible,
    timeoutVisible,
    activeClue,
    selectItem,
    connectRoom,
    leaveRoom,
    resetRoom,
    sendChatMessage,
    tickTimer,
  } = useEscapeRoomStore();

  useEffect(() => {
    connectRoom();
  }, [connectRoom]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      tickTimer();
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [tickTimer]);

  useEffect(() => {
    const viewport = chatViewportRef.current;
    if (!viewport) return;

    viewport.scrollTop = viewport.scrollHeight;
    chatEndRef.current?.scrollIntoView({ block: "end" });
  }, [chatMessages]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const centeredX = event.clientX / window.innerWidth - 0.5;
      const centeredY = event.clientY / window.innerHeight - 0.5;
      const intensity = Math.min(1, Math.hypot(centeredX, centeredY) * 2.2);

      eyeTargetRef.current = {
        x: Math.max(-3.6, Math.min(3.6, centeredX * 9 * intensity)),
        y: Math.max(-2.8, Math.min(2.8, centeredY * 7 * intensity)),
      };
    }

    function handlePointerLeave() {
      eyeTargetRef.current = { x: 0, y: 0 };
    }

    let frameId = 0;
    function animateEyes() {
      const current = eyeCurrentRef.current;
      const target = eyeTargetRef.current;
      const next = {
        x: current.x + (target.x - current.x) * 0.22,
        y: current.y + (target.y - current.y) * 0.22,
      };

      eyeCurrentRef.current = next;
      setEyeOffset(next);
      frameId = window.requestAnimationFrame(animateEyes);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", handlePointerLeave);
    frameId = window.requestAnimationFrame(animateEyes);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendChatMessage(draftMessage);
    setDraftMessage("");
  }

  function handlePresentClick() {
    if (virusDetected || completionShaking) return;

    setCompletionShaking(true);
    document.body.classList.add("virus-browser-shake");
    window.setTimeout(() => {
      setCompletionShaking(false);
      setVirusDetected(true);
      document.body.classList.remove("virus-browser-shake");
    }, 720);
  }

  function handleCompletionReset() {
    setVirusDetected(false);
    setCompletionShaking(false);
    document.body.classList.remove("virus-browser-shake");
    resetRoom();
  }

  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 top-0 z-30 flex h-[74px] items-center justify-between border-b border-white/10 bg-[#07101a]/88 px-5 shadow-[0_16px_46px_rgba(0,0,0,.42)] backdrop-blur-xl">
        <div />

        <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-5">
          <TopPill>
            Sala: <strong className="ml-1 tracking-wide">{roomCode}</strong>
          </TopPill>
          <TopPill>
            <UsersRound size={18} />
            Jogadores:{" "}
            <strong>
              {playersOnline} / {playersTotal}
            </strong>
          </TopPill>
          <TopPill>
            <Clock3 size={18} />
            Tempo restante:{" "}
            <strong className="text-emerald-400">{remainingTime}</strong>
          </TopPill>
        </div>

        <div className="flex items-center gap-3">
          <button
            className="pointer-events-auto inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-slate-800/82 px-3 text-sm font-medium text-slate-200 transition hover:border-red-300/40 hover:bg-red-400/10 hover:text-red-200"
            onClick={leaveRoom}
            title="Sair da sala"
            type="button"
          >
            <LogOut size={17} />
            Sair
          </button>
          <div className="flex items-center gap-3 rounded-full px-2 py-1">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-200 text-slate-900">
              <UserRound size={23} fill="currentColor" />
            </span>
            <span className="text-sm font-medium">{playerName}</span>
          </div>
        </div>
      </div>

      <aside className="pointer-events-auto absolute left-3 top-3 z-[80] flex h-[calc(100vh-36px)] w-[260px] flex-col overflow-hidden rounded-xl border border-white/8 bg-[#07111b]/92 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3 px-5 pt-6">
          <div className="grid h-11 w-11 place-items-center rounded-lg bg-slate-700">
            <RobotIcon eyeOffset={eyeOffset} />
          </div>
          <div>
            <p className="font-bold text-emerald-400">Nexus IA</p>
            <p className="text-xs text-emerald-300">
              ● {connectionStatus === "online" ? "online" : "conectando"}
            </p>
          </div>
        </div>
        <div
          className="nexus-chat-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 pt-3 [scrollbar-color:#334155_transparent] [scrollbar-width:thin]"
          ref={chatViewportRef}
        >
          {chatMessages.map((message) => (
            <ChatBubble
              key={message.id}
              sender={message.sender}
              author={message.author}
              streaming={message.streaming}
            >
              {message.content}
              <Time>{message.timestamp}</Time>
            </ChatBubble>
          ))}
          <div ref={chatEndRef} />
        </div>
        <form
          className="pointer-events-auto flex items-center gap-2 border-t border-white/8 p-4"
          onSubmit={handleSubmit}
        >
          <input
            className="min-w-0 flex-1 rounded-lg border border-white/12 bg-[#07111b]/80 px-3 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-emerald-300/50"
            onChange={(event) => setDraftMessage(event.target.value)}
            placeholder="Digite sua mensagem..."
            value={draftMessage}
          />
          <button
            className="grid h-10 w-10 place-items-center rounded-lg text-emerald-400 transition hover:bg-emerald-400/10"
            title="Enviar mensagem"
            type="submit"
          >
            <Send size={22} />
          </button>
        </form>
      </aside>

      <div className="absolute bottom-5 left-1/2 z-20 w-[540px] -translate-x-1/2 rounded-xl border border-sky-200/10 bg-[#07111b]/88 px-5 pb-4 pt-6 shadow-2xl backdrop-blur-xl">
        <div className="absolute left-1/2 top-2 -translate-x-1/2 text-xs font-medium uppercase tracking-wide text-slate-200">
          Inventário
        </div>
        <div className="grid grid-cols-5 gap-7">
          {inventory.map((item) => (
            <button
              key={item.id}
              className={`pointer-events-auto grid h-[78px] place-items-center rounded-lg border bg-[#0b1420]/80 transition ${
                selectedItem === item.id
                  ? "border-sky-300/60 shadow-[0_0_22px_rgba(56,189,248,.18)]"
                  : "border-slate-500/40"
              } ${item.collected ? "opacity-100" : "cursor-not-allowed opacity-28"}`}
              disabled={!item.collected}
              onClick={() => selectItem(item.id)}
              title={item.label}
              type="button"
            >
              {item.collected ? (
                <InventoryGlyph id={item.id} color={item.color} />
              ) : (
                <span className="text-2xl text-slate-600">?</span>
              )}
            </button>
          ))}
        </div>
        <p className="mt-3 truncate text-center text-xs text-slate-300">{activeClue}</p>
      </div>

      {completionVisible ? (
        <div className="pointer-events-auto absolute inset-0 z-[90] grid place-items-center bg-black/42 px-6 backdrop-blur-[2px]">
          <section
            className={`w-full max-w-[560px] rounded-xl border p-8 text-center shadow-[0_24px_90px_rgba(16,185,129,.22)] ${
              virusDetected
                ? "border-red-300/40 bg-[#17070b]/95 shadow-[0_24px_90px_rgba(248,113,113,.2)]"
                : "border-emerald-300/30 bg-[#08131d]/94"
            }`}
          >
            {virusDetected ? (
              <>
                <h2 className="text-3xl font-black uppercase tracking-wide text-red-300">
                  Virus detectado!
                </h2>
                <div className="mx-auto mt-5 h-36 w-36">
                  <ModalModelPreview src={assetPaths.skull} rotation={[0, 0.2, 0]} scale={1.85} />
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-emerald-300">Sala concluída</h2>
                <p className="mt-5 text-base leading-7 text-slate-100">
                  Parabéns, vocês decifraram o enigma da Nexus IA. Seu prêmio vai
                  ser uma tarefa mais desafiadora nos projetos do seu time, fale com
                  seu líder!
                </p>
                <p className="mt-3 text-sm font-bold uppercase tracking-wide text-emerald-300">
                  Clique e pegue seu brinde
                </p>
                <button
                  className="present-pulse mx-auto mt-5 grid h-64 w-64 place-items-center rounded-xl border border-emerald-300/30 bg-emerald-400/10 transition hover:border-emerald-200/60 hover:bg-emerald-300/15"
                  onClick={handlePresentClick}
                  title="Abrir presente"
                  type="button"
                >
                  <ModalModelPreview src={assetPaths.present} rotation={[0.1, -0.42, 0]} scale={6.5} />
                </button>
              </>
            )}
            {virusDetected ? (
              <button
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-lg bg-red-300 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-red-200"
                onClick={handleCompletionReset}
                type="button"
              >
                <RotateCcw size={18} />
                Fechar e resetar cenário
              </button>
            ) : null}
          </section>
        </div>
      ) : null}

      {timeoutVisible ? (
        <div className="pointer-events-auto absolute inset-0 z-[90] grid place-items-center bg-black/52 px-6 backdrop-blur-[2px]">
          <section className="w-full max-w-[460px] rounded-xl border border-red-300/30 bg-[#130b10]/94 p-8 text-center shadow-[0_24px_90px_rgba(248,113,113,.18)]">
            <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-lg border border-red-300/40 bg-red-400/10">
              <Clock3 size={28} className="text-red-300" />
            </div>
            <h2 className="text-2xl font-bold text-red-200">Tempo esgotado</h2>
            <p className="mt-5 text-base leading-7 text-slate-100">
              Tempo esgotado, tente novamente!
            </p>
            <button
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-lg bg-red-300 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-red-200"
              onClick={resetRoom}
              type="button"
            >
              <RotateCcw size={18} />
              Resetar cenário
            </button>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function TopPill({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-12 min-w-[225px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-black/48 px-6 text-[15px] shadow-inner shadow-white/5">
      {children}
    </div>
  );
}

function ModalModelPreview({
  src,
  rotation,
  scale,
}: {
  src: string;
  rotation: [number, number, number];
  scale: number;
}) {
  return (
    <Canvas camera={{ position: [0, 0.72, 4.2], fov: 34 }} shadows>
      <ambientLight intensity={1.8} />
      <directionalLight position={[2.5, 3, 2.5]} intensity={2.4} />
      <Suspense fallback={null}>
        <AssetModel src={src} position={[0, -0.42, 0]} rotation={rotation} scale={scale} />
      </Suspense>
    </Canvas>
  );
}

function ChatBubble({
  children,
  sender,
  author,
  streaming = false,
}: {
  children: React.ReactNode;
  sender: "player" | "nexus" | "system";
  author: string;
  streaming?: boolean;
}) {
  const isPlayer = sender === "player";
  const isSystem = sender === "system";

  return (
    <div
      className={`relative mx-5 mt-2.5 rounded-lg p-3 text-sm leading-5 ${
        isPlayer ? "bg-blue-950/82" : "bg-slate-800/72"
      }`}
    >
      <strong
        className={
          isPlayer ? "text-sky-300" : isSystem ? "text-slate-300" : "text-emerald-400"
        }
      >
        {isPlayer ? author : `▣ ${author}`}
      </strong>
      <br />
      <br />
      <span className="whitespace-pre-line">
        {children}
        {streaming ? <span className="animate-pulse text-emerald-300"> ▌</span> : null}
      </span>
    </div>
  );
}

function Time({ children }: { children: React.ReactNode }) {
  return <span className="float-right mt-2 text-xs text-slate-400">{children}</span>;
}

function RobotIcon({
  eyeOffset = { x: 0, y: 0 },
  size = "default",
}: {
  eyeOffset?: { x: number; y: number };
  size?: "default" | "large";
}) {
  const isLarge = size === "large";

  return (
    <div
      className={`relative rounded-lg border border-slate-400 bg-slate-800 ${
        isLarge ? "h-14 w-14" : "h-9 w-9"
      }`}
    >
      <div
        className={`absolute left-1/2 -translate-x-1/2 bg-slate-400 ${
          isLarge ? "top-[-7px] h-4 w-[2px]" : "top-[-4px] h-2 w-px"
        }`}
      />
      <div
        className={`absolute left-1/2 -translate-x-1/2 rounded bg-slate-950 shadow-inner shadow-emerald-300/10 ${
          isLarge ? "top-[9px] h-9 w-11" : "top-[6px] h-[22px] w-7"
        }`}
      >
        <span
          className={`absolute grid place-items-center rounded-full border border-emerald-300/30 bg-slate-900 ${
            isLarge ? "left-[7px] top-[9px] h-4 w-4" : "left-[4px] top-[6px] h-[10px] w-[10px]"
          }`}
        >
          <span
            className={`rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.95)] ${
              isLarge ? "h-2 w-2" : "h-[5px] w-[5px]"
            }`}
            style={{
              transform: `translate(${eyeOffset.x * (isLarge ? 1.35 : 1)}px, ${
                eyeOffset.y * (isLarge ? 1.35 : 1)
              }px)`,
            }}
          />
        </span>
        <span
          className={`absolute grid place-items-center rounded-full border border-emerald-300/30 bg-slate-900 ${
            isLarge ? "right-[7px] top-[9px] h-4 w-4" : "right-[4px] top-[6px] h-[10px] w-[10px]"
          }`}
        >
          <span
            className={`rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,.95)] ${
              isLarge ? "h-2 w-2" : "h-[5px] w-[5px]"
            }`}
            style={{
              transform: `translate(${eyeOffset.x * (isLarge ? 1.35 : 1)}px, ${
                eyeOffset.y * (isLarge ? 1.35 : 1)
              }px)`,
            }}
          />
        </span>
        <span
          className={`absolute left-1/2 -translate-x-1/2 bg-emerald-300/35 ${
            isLarge ? "bottom-[6px] h-[2px] w-4" : "bottom-[3px] h-px w-2"
          }`}
        />
      </div>
    </div>
  );
}

function InventoryGlyph({ id, color }: { id: string; color: string }) {
  if (id === "key") return <span className="text-4xl" style={{ color }}>⚿</span>;
  if (id === "note") return <span className="rotate-12 text-4xl" style={{ color }}>▧</span>;
  if (id === "empty") return <span />;

  return (
    <span
      className="h-9 w-9 rotate-45 rounded-sm shadow-lg"
      style={{ background: color }}
    />
  );
}
