import { create } from "zustand";

type InventoryItem = {
  id: string;
  label: string;
  color: string;
  collected: boolean;
};

export type ChatMessage = {
  id: string;
  sender: "player" | "nexus" | "system";
  author: string;
  content: string;
  timestamp: string;
  streaming?: boolean;
};

type RoomEvent = {
  type:
    | "player_joined"
    | "player_left"
    | "chat_message"
    | "nexus_message_start"
    | "nexus_message_delta"
    | "nexus_message_done"
    | "nexus_message_error"
    | "room_state"
    | "system_message";
  room_code: string;
  player?: {
    id: string;
    name: string;
  } | null;
  payload?: Record<string, unknown>;
};

type EscapeRoomState = {
  roomCode: string;
  playerId: string;
  playerName: string;
  gameStarted: boolean;
  playersOnline: number;
  playersTotal: number;
  remainingSeconds: number;
  remainingTime: string;
  inventory: InventoryItem[];
  selectedItem: string;
  chatMessages: ChatMessage[];
  connectionStatus: "offline" | "connecting" | "online";
  puzzleState: {
    lanternLit: boolean;
    posterDecoded: boolean;
    booksOrdered: boolean;
    cipherRevealed: boolean;
    shapesDecoded: boolean;
    chestUnlocked: boolean;
    runeBoardDecoded: boolean;
    doorUnlocked: boolean;
  };
  completionVisible: boolean;
  timeoutVisible: boolean;
  activeClue: string;
  socket?: WebSocket;
  startGame: (playerName: string, roomCode: string) => void;
  leaveRoom: () => void;
  selectItem: (id: string) => void;
  interactWith: (target: InteractionTarget) => void;
  resetRoom: () => void;
  tickTimer: () => void;
  connectRoom: () => void;
  sendChatMessage: (content: string) => void;
};

export type InteractionTarget =
  | "lantern"
  | "escape-poster"
  | "bookshelf"
  | "cipher-paper"
  | "shape-grid"
  | "number-panel"
  | "rune-board"
  | "treasure-chest"
  | "door-keypad";

const apiWsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
const playerId =
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

function timestamp() {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

function formatRemainingTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function initialMessages(): ChatMessage[] {
  return [
    {
      id: "intro-nexus",
      sender: "nexus",
      author: "Nexus IA",
      content:
        "Olá. Eu sou a Nexus IA.\n\nA saída não responde à força. Primeiro encontrem a luz, depois a ordem, então o núcleo.\n\nBoa sorte.",
      timestamp: "14:22",
    },
  ];
}

function initialInventory(): InventoryItem[] {
  return [
    { id: "key", label: "Chave", color: "#d99628", collected: true },
    { id: "ruby", label: "Rubi", color: "#e23b35", collected: false },
    { id: "note", label: "Cifra", color: "#c49a67", collected: true },
    { id: "gem", label: "Gema", color: "#3271bd", collected: true },
    { id: "empty", label: "Vazio", color: "#132031", collected: false },
  ];
}

function initialPuzzleState(): EscapeRoomState["puzzleState"] {
  return {
    lanternLit: false,
    posterDecoded: false,
    booksOrdered: false,
    cipherRevealed: false,
    shapesDecoded: false,
    chestUnlocked: false,
    runeBoardDecoded: false,
    doorUnlocked: false,
  };
}

export const useEscapeRoomStore = create<EscapeRoomState>((set) => ({
  roomCode: "X8K4P2",
  playerId,
  playerName: "",
  gameStarted: false,
  playersOnline: 0,
  playersTotal: 4,
  remainingSeconds: 300,
  remainingTime: formatRemainingTime(300),
  inventory: initialInventory(),
  selectedItem: "",
  chatMessages: initialMessages(),
  connectionStatus: "offline",
  puzzleState: initialPuzzleState(),
  completionVisible: false,
  timeoutVisible: false,
  activeClue: "Comecem pela lanterna. A sala esconde pistas na luz.",
  startGame: (playerName, roomCode) => {
    const cleanName = playerName.trim().slice(0, 24) || "Explorador";
    const cleanRoomCode = roomCode.trim().toUpperCase() || "X8K4P2";
    set({
      roomCode: cleanRoomCode,
      playerName: cleanName,
      gameStarted: true,
    });
    queueMicrotask(() => useEscapeRoomStore.getState().connectRoom());
  },
  leaveRoom: () => {
    const { socket } = useEscapeRoomStore.getState();
    socket?.close(1000, "player_left_room");

    set({
      gameStarted: false,
      playerName: "",
      playersOnline: 0,
      inventory: initialInventory(),
      selectedItem: "",
      chatMessages: initialMessages(),
      connectionStatus: "offline",
      socket: undefined,
      puzzleState: initialPuzzleState(),
      completionVisible: false,
      timeoutVisible: false,
      remainingSeconds: 300,
      remainingTime: formatRemainingTime(300),
      activeClue: "Comecem pela lanterna. A sala esconde pistas na luz.",
    });
  },
  selectItem: (id) => {
    const item = useEscapeRoomStore
      .getState()
      .inventory.find((inventoryItem) => inventoryItem.id === id);
    if (!item?.collected) return;
    set({
      selectedItem: id,
      activeClue: `${item.label} selecionado.`,
    });
  },
  interactWith: (target) => {
    const state = useEscapeRoomStore.getState();
    if (state.timeoutVisible || state.puzzleState.doorUnlocked) return;

    const result = resolveInteraction(target, state);

    set((currentState) => ({
      inventory: result.inventory ?? currentState.inventory,
      selectedItem: result.selectedItem ?? currentState.selectedItem,
      puzzleState: {
        ...currentState.puzzleState,
        ...result.puzzleState,
      },
      completionVisible:
        result.puzzleState?.doorUnlocked === true
          ? true
          : currentState.completionVisible,
      timeoutVisible: false,
      activeClue: result.clue,
      chatMessages: [
        ...currentState.chatMessages,
        {
          id: `nexus-interaction-${Date.now()}`,
          sender: "nexus",
          author: "Nexus IA",
          content: result.message,
          timestamp: timestamp(),
        },
      ],
    }));
  },
  resetRoom: () =>
    set({
      inventory: initialInventory(),
      selectedItem: "",
      chatMessages: initialMessages(),
      puzzleState: initialPuzzleState(),
      completionVisible: false,
      timeoutVisible: false,
      remainingSeconds: 300,
      remainingTime: formatRemainingTime(300),
      activeClue: "Comecem pela lanterna. A sala esconde pistas na luz.",
    }),
  tickTimer: () => {
    const state = useEscapeRoomStore.getState();
    if (!state.gameStarted || state.completionVisible || state.timeoutVisible) return;

    const nextSeconds = Math.max(state.remainingSeconds - 1, 0);
    set({
      remainingSeconds: nextSeconds,
      remainingTime: formatRemainingTime(nextSeconds),
      timeoutVisible: nextSeconds === 0,
      activeClue:
        nextSeconds === 0
          ? "Tempo esgotado. Reinicie o cenário para tentar novamente."
          : state.activeClue,
    });
  },
  connectRoom: () => {
    const { connectionStatus, gameStarted, roomCode, playerId, playerName, socket } =
      useEscapeRoomStore.getState();

    if (!gameStarted) return;

    if (
      connectionStatus === "online" ||
      connectionStatus === "connecting" ||
      socket?.readyState === WebSocket.OPEN
    ) {
      return;
    }

    set({ connectionStatus: "connecting" });

    const cleanPlayerName = playerName.trim() || "Explorador";
    const url = `${apiWsUrl}/rooms/${roomCode}/ws?player_id=${encodeURIComponent(
      playerId,
    )}&player_name=${encodeURIComponent(cleanPlayerName)}`;
    const nextSocket = new WebSocket(url);

    nextSocket.addEventListener("open", () => {
      set({ connectionStatus: "online", socket: nextSocket });
    });

    nextSocket.addEventListener("close", () => {
      set({ connectionStatus: "offline", socket: undefined });
    });

    nextSocket.addEventListener("error", () => {
      set({ connectionStatus: "offline", socket: undefined });
    });

    nextSocket.addEventListener("message", (message) => {
      const event = JSON.parse(message.data) as RoomEvent;
      handleRoomEvent(event, playerId, set);
    });
  },
  sendChatMessage: (content) => {
    const cleanContent = content.trim();
    if (!cleanContent) return;

    const { socket } = useEscapeRoomStore.getState();
    if (socket?.readyState !== WebSocket.OPEN) {
      set((state) => ({
        chatMessages: [
          ...state.chatMessages,
          {
            id: `system-${Date.now()}`,
            sender: "system",
            author: "Sistema",
            content:
              "Ainda estou tentando conectar com a sala. Tente novamente em alguns segundos.",
            timestamp: timestamp(),
          },
        ],
      }));
      return;
    }

    socket.send(
      JSON.stringify({
        type: "chat_message",
        payload: { content: cleanContent },
      }),
    );
  },
}));

function resolveInteraction(
  target: InteractionTarget,
  state: EscapeRoomState,
): {
  message: string;
  clue: string;
  selectedItem?: string;
  inventory?: InventoryItem[];
  puzzleState?: Partial<EscapeRoomState["puzzleState"]>;
} {
  const selectedItem = state.selectedItem;

  if (target === "lantern") {
    if (state.puzzleState.lanternLit) {
      return {
        message:
          "A lanterna apaga. As marcas escondidas voltam a sumir no pôster e no papel.",
        clue: "Clique na lanterna novamente quando precisar ler pistas ocultas.",
        puzzleState: { lanternLit: false },
      };
    }

    return {
      message:
        "A lanterna desperta com uma luz âmbar. O pôster antigo e o papel sobre a mesa começam a revelar marcas ocultas.",
      clue: "Examine o pôster e o papel enquanto a lanterna estiver acesa.",
      puzzleState: { lanternLit: true },
    };
  }

  if (target === "escape-poster") {
    if (!state.puzzleState.lanternLit) {
      return {
        message:
          "O pôster parece comum no escuro. A tinta antiga talvez responda melhor à luz da lanterna.",
        clue: "Acenda a lanterna e examine o pôster outra vez.",
      };
    }

    return {
      message:
        "Sob a luz, surge uma frase no pôster: a chave abre tesouro, não saída. A próxima pista está na ordem dos livros.",
      clue: "A chave pertence ao baú. Antes das formas, leia a ordem colorida dos livros.",
      puzzleState: { posterDecoded: true },
    };
  }

  if (target === "bookshelf") {
    if (!state.puzzleState.posterDecoded) {
      return {
        message:
          "Os livros coloridos chamam atenção, mas falta uma pista dizendo como usá-los.",
        clue: "Revele a inscrição do pôster com a lanterna antes de ler a estante.",
      };
    }

    return {
      message:
        "Na estante, quatro lombadas se destacam: vermelho, verde, azul e amarelo. Essa é a ordem de leitura das formas.",
      clue: "Use a ordem vermelho, verde, azul e amarelo no quadro de formas.",
      puzzleState: { booksOrdered: true },
    };
  }

  if (target === "cipher-paper") {
    if (!state.puzzleState.lanternLit) {
      return {
        message:
          "O papel tem símbolos incompletos. Talvez uma fonte de luz mais próxima revele o que falta.",
        clue: "Acenda ou examine a lanterna antes de decifrar o papel.",
      };
    }

    return {
      message:
        "Com a luz da lanterna, a cifra revela a regra: conte lados. Ignore nomes bonitos; procure números nas formas.",
      clue: "O papel explica a regra. A estante colorida explica a ordem.",
      puzzleState: { cipherRevealed: true },
    };
  }

  if (target === "shape-grid") {
    if (!state.puzzleState.cipherRevealed) {
      return {
        message:
          "As formas coloridas parecem importantes, mas ainda falta uma regra para ordená-las.",
        clue: "O papel cifrado deve explicar a ordem das formas.",
      };
    }

    if (!state.puzzleState.booksOrdered) {
      return {
        message:
          "As formas já têm uma regra, mas ainda falta a ordem correta de leitura.",
        clue: "Examine os livros coloridos depois de revelar a inscrição do pôster.",
      };
    }

    return {
      message:
        "Na ordem dos livros, as formas viram números: triângulo 3, quadrado 4, pentágono 5 e estrela 5.",
      clue: "A sequência das formas é 3-4-5-5. Confirme isso nas runas com a gema.",
      puzzleState: { shapesDecoded: true },
    };
  }

  if (target === "number-panel") {
    return {
      message:
        "O visor 1248 não é a senha. Ele é um lembrete de progressão: a sala só abre quando as pistas crescem uma sobre a outra.",
      clue: "Siga a cadeia: luz, ordem, formas, runas, baú e rubi.",
    };
  }

  if (target === "treasure-chest") {
    if (state.puzzleState.chestUnlocked) {
      return {
        message:
          "O baú já está aberto. O rubi recuperado parece encaixar em algum mecanismo próximo à saída.",
        clue: "Use o rubi no painel da porta.",
      };
    }

    if (selectedItem !== "key") {
      return {
        message:
          "O cadeado do baú resiste. Um item mais direto talvez funcione melhor aqui.",
        clue: "Selecione a chave antes de clicar no baú.",
      };
    }

    if (!state.puzzleState.posterDecoded) {
      return {
        message:
          "A chave encaixa no cadeado, mas a Nexus IA bloqueia a abertura. A inscrição do pôster ainda precisa explicar o papel desse baú.",
        clue: "Use a lanterna no pôster antes de abrir o baú.",
      };
    }

    return {
      message:
        "A chave gira no cadeado, exatamente como a inscrição indicava. Dentro do baú, um rubi lapidado pulsa como núcleo da saída.",
      clue: "Rubi coletado. Selecione-o e teste no painel da porta.",
      inventory: state.inventory.map((item) =>
        item.id === "ruby" ? { ...item, collected: true } : item,
      ),
      selectedItem: "ruby",
      puzzleState: { chestUnlocked: true },
    };
  }

  if (target === "rune-board") {
    if (!state.puzzleState.shapesDecoded) {
      return {
        message:
          "As runas ainda não têm o que confirmar. Elas precisam da sequência nascida das formas.",
        clue: "Resolva o papel, os livros e o quadro de formas antes de ativar as runas.",
      };
    }

    if (selectedItem !== "gem") {
      return {
        message:
          "Os símbolos na parede permanecem silenciosos. Uma gema talvez consiga energizar essas marcas.",
        clue: "Selecione a gema azul e clique no quadro de símbolos.",
      };
    }

    return {
      message:
        "A gema ilumina quatro runas. Elas confirmam a leitura: a estrela vale cinco pontas, não dez linhas.",
      clue: "As runas validam a sequência 3-4-5-5.",
      puzzleState: { runeBoardDecoded: true },
    };
  }

  if (target === "door-keypad") {
    if (state.puzzleState.doorUnlocked) {
      return {
        message:
          "A porta já está destravada. A saída está pronta para a próxima etapa da sala.",
        clue: "Porta destravada.",
      };
    }

    if (!state.puzzleState.shapesDecoded || !state.puzzleState.runeBoardDecoded) {
      return {
        message:
          "O painel pisca, mas rejeita a tentativa. A porta só aceita uma sequência confirmada pelas runas.",
        clue: "Decifre as formas e confirme a sequência usando a gema no quadro de runas.",
      };
    }

    if (!state.puzzleState.chestUnlocked) {
      return {
        message:
          "A sequência foi aceita como ideia, mas falta o núcleo físico. A saída precisa do rubi guardado no baú.",
        clue: "Use a chave no baú para coletar o rubi.",
      };
    }

    if (selectedItem !== "ruby") {
      return {
        message:
          "O painel reconhece a sequência, mas pede um núcleo para concluir a abertura.",
        clue: "Selecione o rubi coletado no baú e clique no painel da porta.",
      };
    }

    return {
      message:
        "O rubi encaixa no painel. As luzes verdes se alinham, o código 3455 é aceito e a porta destrava.",
      clue: "Porta destravada. A sala foi resolvida.",
      puzzleState: { doorUnlocked: true },
    };
  }

  return {
    message: "Nada mudou. Ainda assim, cada objeto aqui foi colocado com intenção.",
    clue: "Continue observando os objetos principais.",
  };
}

function handleRoomEvent(
  event: RoomEvent,
  currentPlayerId: string,
  set: (
    partial:
      | Partial<EscapeRoomState>
      | ((state: EscapeRoomState) => Partial<EscapeRoomState>),
  ) => void,
) {
  if (event.type === "room_state") {
    const players = Array.isArray(event.payload?.players)
      ? event.payload.players.length
      : undefined;
    if (players !== undefined) set({ playersOnline: Math.max(players, 1) });
    return;
  }

  if (event.type === "player_joined" || event.type === "player_left") {
    set((state) => ({
      playersOnline:
        event.type === "player_joined"
          ? Math.min(state.playersOnline + 1, state.playersTotal)
          : Math.max(state.playersOnline - 1, 1),
    }));
    return;
  }

  if (event.type === "chat_message") {
    const content = String(event.payload?.content ?? "").trim();
    if (!content) return;

    set((state) => ({
      chatMessages: [
        ...state.chatMessages,
        {
          id: `player-${Date.now()}-${state.chatMessages.length}`,
          sender: event.player?.id === currentPlayerId ? "player" : "system",
          author: event.player?.id === currentPlayerId ? "Você" : event.player?.name ?? "Jogador",
          content,
          timestamp: timestamp(),
        },
      ],
    }));
    return;
  }

  if (event.type === "system_message") {
    const content = String(event.payload?.content ?? "").trim();
    if (!content) return;

    set((state) => ({
      chatMessages: [
        ...state.chatMessages,
        {
          id: `system-${Date.now()}-${state.chatMessages.length}`,
          sender: "system",
          author: "Sistema",
          content,
          timestamp: timestamp(),
        },
      ],
    }));
    return;
  }

  if (event.type === "nexus_message_start") {
    const id = String(event.payload?.id ?? `nexus-${Date.now()}`);
    set((state) => ({
      chatMessages: [
        ...state.chatMessages,
        {
          id,
          sender: "nexus",
          author: "Nexus IA",
          content: "",
          timestamp: timestamp(),
          streaming: true,
        },
      ],
    }));
    return;
  }

  if (event.type === "nexus_message_delta") {
    const id = String(event.payload?.id ?? "");
    const delta = String(event.payload?.delta ?? "");
    set((state) => ({
      chatMessages: state.chatMessages.map((message) =>
        message.id === id
          ? { ...message, content: `${message.content}${delta}` }
          : message,
      ),
    }));
    return;
  }

  if (event.type === "nexus_message_done" || event.type === "nexus_message_error") {
    const id = String(event.payload?.id ?? "");
    const content = String(event.payload?.content ?? "");
    set((state) => ({
      chatMessages: state.chatMessages.map((message) =>
        message.id === id
          ? {
              ...message,
              content: message.content || content,
              streaming: false,
            }
          : message,
      ),
    }));
  }
}
