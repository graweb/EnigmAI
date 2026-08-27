import { Text } from "@react-three/drei";
import { AssetModel, assetPaths } from "./AssetModel";
import { InteractableHitbox } from "./InteractableHitbox";
import { useEscapeRoomStore } from "../../store/useEscapeRoomStore";

export function FurnitureSet() {
  return (
    <group>
      <Bookshelf />
      <SideCabinet />
      <CenterTable />
      <AssetModel
        src={assetPaths.cabinetBedDrawerTable}
        position={[-3.42, 0.02, -0.1]}
        rotation={[0, 0.1, 0]}
        scale={[1.05, 1.05, 1.05]}
      />
      <TreasureChest position={[1.58, 0.02, -1.46]} scale={0.55} />
      <AssetModel
        src={assetPaths.cabinet}
        position={[3.38, 0.18, 0.42]}
        rotation={[0, -0.28, 0]}
        scale={[0.86, 0.86, 0.86]}
      />
      <RightBoxPedestal position={[3.34, 0, 0.42]} />
      <LockedBox position={[3.34, 0.68, 0.42]} scale={0.66} />
      <AssetModel
        src={assetPaths.officeChair}
        position={[2.55, 0.03, 2.42]}
        rotation={[0, -2.45, 0]}
        scale={0.86}
      />
      <AssetModel
        src={assetPaths.key}
        position={[-3.63, 1.24, 0.52]}
        rotation={[Math.PI / 2, 0.2, -0.35]}
        scale={0.34}
      />
    </group>
  );
}

function Bookshelf() {
  const booksOrdered = useEscapeRoomStore((state) => state.puzzleState.booksOrdered);

  return (
    <group position={[-2.5, 0, -1.85]}>
      <AssetModel
        src={assetPaths.shelfSmall}
        position={[0, 0.02, 0.03]}
        rotation={[0, 0, 0]}
        scale={[2.0, 2.55, 1.7]}
      />
      <AssetModel
        src={assetPaths.skull}
        position={[-0.2, 1.04, 0.27]}
        rotation={[0, -0.18, 0]}
        scale={0.33}
      />
      <AssetModel
        src={assetPaths.housePlant}
        position={[0.34, 1.0, 0.24]}
        rotation={[0, -0.35, 0]}
        scale={0.22}
      />
      <BookOrderClue highlighted={booksOrdered} />
      <InteractableHitbox
        target="bookshelf"
        position={[0.02, 1.05, 0.42]}
        scale={[1.25, 1.45, 0.28]}
      />
    </group>
  );
}

function BookOrderClue({ highlighted }: { highlighted: boolean }) {
  const colors = ["#b4312d", "#61a72e", "#4aa4bd", "#e4a915"];

  return (
    <group position={[-0.25, 1.18, 0.34]}>
      {colors.map((color, index) => (
        <mesh key={color} position={[index * 0.12, 0, 0]}>
          <boxGeometry args={[0.08, 0.42, 0.08]} />
          <meshStandardMaterial
            color={color}
            emissive={highlighted ? color : "#000000"}
            emissiveIntensity={highlighted ? 0.35 : 0}
            roughness={0.72}
          />
        </mesh>
      ))}
    </group>
  );
}

function SideCabinet() {
  return (
    <group position={[-3.55, 0, 0.1]}>
      <AssetModel
        src={assetPaths.deskCreativeTrio}
        position={[0.04, 0.02, 0]}
        rotation={[0, 0.02, 0]}
        scale={[1.18, 1.1, 1.18]}
      />
      <DisplaySurface position={[0, 0.95, 0]} />
      <Globe position={[-0.34, 1.45, 0.04]} />
      <SmallChest position={[0.35, 1.0, 0.02]} />
    </group>
  );
}

function CenterTable() {
  return (
    <group position={[0.05, 0, 1.9]} rotation={[0, -0.02, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.78, 0]}>
        <boxGeometry args={[2.48, 0.22, 1.5]} />
        <meshStandardMaterial color="#70431f" roughness={0.84} />
      </mesh>
      {[
        [-1.03, 0.34, -0.55],
        [1.03, 0.34, -0.55],
        [-1.03, 0.34, 0.55],
        [1.03, 0.34, 0.55],
      ].map(([x, y, z]) => (
        <mesh key={`${x}-${z}`} castShadow position={[x, y, z]}>
          <boxGeometry args={[0.18, 0.68, 0.18]} />
          <meshStandardMaterial color="#2a160b" roughness={0.9} />
        </mesh>
      ))}
      <mesh receiveShadow position={[0, 0.905, -0.14]} rotation={[-Math.PI / 2, 0, 0]}>
        <boxGeometry args={[1.33, 0.9, 0.09]} />
        <meshStandardMaterial color="#6d421d" roughness={0.82} />
      </mesh>
      <MosaicPuzzle />
      <TableLantern position={[0.78, 0.92, 0.06]} />
      <CipherPaper position={[0.46, 0.92, 0.56]} />
      <InteractableHitbox
        target="lantern"
        position={[0.78, 1.16, 0.06]}
        scale={[0.48, 0.7, 0.48]}
      />
      <InteractableHitbox
        target="cipher-paper"
        position={[0.46, 0.97, 0.56]}
        rotation={[-Math.PI / 2, 0, 0.2]}
        scale={[0.72, 0.54, 0.12]}
      />
    </group>
  );
}

function MosaicPuzzle() {
  const colors = ["#e7d54f", "#3194ad", "#e4422b", "#75a85d", "#284c8d", "#d8e7dc"];
  const coords = [
    [-0.42, -0.42],
    [0, -0.42],
    [0.42, -0.42],
    [-0.21, 0],
    [0.21, 0],
    [0, 0.42],
  ];

  return (
    <group position={[-0.28, 0.965, -0.16]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      {coords.map(([x, y], index) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.04]}>
          <boxGeometry args={[0.38, 0.38, 0.035]} />
          <meshStandardMaterial color={colors[index]} roughness={0.62} />
        </mesh>
      ))}
    </group>
  );
}

export function TreasureChest({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const chestUnlocked = useEscapeRoomStore((state) => state.puzzleState.chestUnlocked);

  return (
    <group position={position} scale={scale}>
      <ClosedChestBody />
      {chestUnlocked ? <OpenChestState /> : <ClosedChestLid />}
      {!chestUnlocked ? <Lock position={[0, 0.46, 0.68]} scale={0.5} /> : null}
      <InteractableHitbox
        target="treasure-chest"
        position={[0, 0.55, 0.08]}
        scale={[2.5, 1.6, 1.65]}
      />
    </group>
  );
}

function ClosedChestBody() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.34, 0]}>
        <boxGeometry args={[2.2, 0.68, 1.22]} />
        <meshStandardMaterial color="#5b321a" roughness={0.84} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
        <boxGeometry args={[2.28, 0.12, 1.28]} />
        <meshStandardMaterial color="#8a541f" roughness={0.78} />
      </mesh>
      {[-0.82, 0.82].map((x) => (
        <mesh key={x} castShadow position={[x, 0.43, 0.65]}>
          <boxGeometry args={[0.16, 0.78, 0.12]} />
          <meshStandardMaterial color="#c58b2c" metalness={0.25} roughness={0.38} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.18, 0.67]}>
        <boxGeometry args={[2.32, 0.12, 0.14]} />
        <meshStandardMaterial color="#2d1b10" roughness={0.78} />
      </mesh>
    </group>
  );
}

function ClosedChestLid() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.88, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.64, 0.64, 2.24, 16, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#6f3d1f" roughness={0.78} />
      </mesh>
      <mesh castShadow position={[0, 0.86, 0.67]}>
        <boxGeometry args={[2.24, 0.15, 0.13]} />
        <meshStandardMaterial color="#c58b2c" metalness={0.28} roughness={0.35} />
      </mesh>
    </group>
  );
}

function OpenChestState() {
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.78, 0.06]}>
        <boxGeometry args={[2.0, 0.12, 1.02]} />
        <meshStandardMaterial color="#17100b" roughness={0.92} />
      </mesh>
      <mesh castShadow position={[0, 1.2, -0.58]} rotation={[-0.95, 0, 0]}>
        <boxGeometry args={[2.22, 0.16, 0.94]} />
        <meshStandardMaterial color="#7b3f22" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0, 0.98, 0.14]} rotation={[0.2, 0.4, 0.1]}>
        <icosahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#e23b35"
          emissive="#8f1518"
          emissiveIntensity={0.7}
          flatShading
          roughness={0.42}
        />
      </mesh>
    </group>
  );
}

function LockedBox({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[1.24, 0.72, 0.92]} />
        <meshStandardMaterial color="#5a3520" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[1.32, 0.09, 1]} />
        <meshStandardMaterial color="#c99155" roughness={0.8} />
      </mesh>
      <Lock position={[0, 0.18, 0.51]} scale={0.72} />
      <CipherMarks position={[0, 0.755, 0.05]} />
    </group>
  );
}

function SmallChest({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} scale={0.48}>
      <mesh castShadow receiveShadow position={[0, -0.05, 0]}>
        <boxGeometry args={[1.34, 0.12, 0.86]} />
        <meshStandardMaterial color="#3b2416" roughness={0.86} />
      </mesh>
      <mesh castShadow position={[0, 0.28, 0]}>
        <boxGeometry args={[1.2, 0.6, 0.75]} />
        <meshStandardMaterial color="#8a521f" roughness={0.8} />
      </mesh>
      <Lock position={[0, 0.13, 0.4]} scale={0.68} />
    </group>
  );
}

function Lock({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <AssetModel
      src={assetPaths.simplePadlock}
      position={position}
      rotation={[0, -Math.PI / 2, 0]}
      scale={scale}
    />
  );
}

function Globe({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <icosahedronGeometry args={[0.35, 2]} />
        <meshStandardMaterial color="#1f86ad" flatShading roughness={0.78} />
      </mesh>
      <mesh position={[-0.08, 0.05, 0.25]}>
        <icosahedronGeometry args={[0.17, 0]} />
        <meshStandardMaterial color="#b6ae37" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0.17, -0.08, 0.23]}>
        <icosahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color="#7fb54d" flatShading roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 0.35, 12]} />
        <meshStandardMaterial color="#1b120b" />
      </mesh>
      <mesh castShadow receiveShadow position={[0, -0.43, 0]}>
        <cylinderGeometry args={[0.24, 0.3, 0.08, 14]} />
        <meshStandardMaterial color="#1b120b" />
      </mesh>
    </group>
  );
}

function DisplaySurface({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[1.74, 0.12, 0.92]} />
        <meshStandardMaterial color="#6a4226" roughness={0.88} />
      </mesh>
      <mesh castShadow receiveShadow position={[-0.72, -0.28, -0.32]}>
        <boxGeometry args={[0.1, 0.56, 0.1]} />
        <meshStandardMaterial color="#2a170d" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[0.72, -0.28, -0.32]}>
        <boxGeometry args={[0.1, 0.56, 0.1]} />
        <meshStandardMaterial color="#2a170d" roughness={0.9} />
      </mesh>
    </group>
  );
}

function RightBoxPedestal({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.62, 0.72, 0.36, 4]} />
        <meshStandardMaterial color="#332016" roughness={0.9} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.48, 0]}>
        <boxGeometry args={[1.24, 0.16, 0.96]} />
        <meshStandardMaterial color="#8b5a32" roughness={0.84} />
      </mesh>
      <mesh receiveShadow position={[0, 0.59, 0]}>
        <boxGeometry args={[1.36, 0.08, 1.04]} />
        <meshStandardMaterial color="#c19058" roughness={0.78} />
      </mesh>
    </group>
  );
}

function TableLantern({ position }: { position: [number, number, number] }) {
  const lanternLit = useEscapeRoomStore((state) => state.puzzleState.lanternLit);

  return (
    <group position={position}>
      <AssetModel
        src={assetPaths.lantern}
        position={[0, 0, 0]}
        rotation={[0, -0.55, 0]}
        scale={0.42}
      />
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 0.34, 6]} />
        <meshStandardMaterial
          color={lanternLit ? "#ffe177" : "#8a6131"}
          emissive={lanternLit ? "#ff9d32" : "#281103"}
          emissiveIntensity={lanternLit ? 3.2 : 0.35}
          transparent
          opacity={lanternLit ? 0.9 : 0.55}
        />
      </mesh>
    </group>
  );
}

function CipherPaper({ position }: { position: [number, number, number] }) {
  const cipherRevealed = useEscapeRoomStore((state) => state.puzzleState.cipherRevealed);
  const lanternLit = useEscapeRoomStore((state) => state.puzzleState.lanternLit);
  const ruleVisible = cipherRevealed || lanternLit;

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0.2]}>
      <mesh receiveShadow>
        <boxGeometry args={[0.62, 0.46, 0.018]} />
        <meshStandardMaterial
          color={cipherRevealed ? "#f1d596" : "#d7b783"}
          emissive={cipherRevealed ? "#6f4217" : "#000000"}
          emissiveIntensity={cipherRevealed ? 0.18 : 0}
          roughness={0.78}
        />
      </mesh>
      {ruleVisible ? (
        <>
          <Text position={[0, 0.08, 0.02]} fontSize={0.08} color="#2b1609" anchorX="center" anchorY="middle">
            CONTE
          </Text>
          <Text position={[0, -0.06, 0.02]} fontSize={0.075} color="#2b1609" anchorX="center" anchorY="middle">
            LADOS
          </Text>
        </>
      ) : (
        <CipherMarks position={[0, 0, 0.015]} />
      )}
    </group>
  );
}

function CipherMarks({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[-0.2, 0, 0.2].map((x) =>
        [-0.14, 0.02, 0.18].map((y, index) => (
          <mesh key={`${x}-${y}`} position={[x, y, 0.012]} rotation={[0, 0, index * 0.78]}>
            <boxGeometry args={[0.08, 0.018, 0.01]} />
            <meshBasicMaterial color="#20150d" />
          </mesh>
        )),
      )}
    </group>
  );
}
