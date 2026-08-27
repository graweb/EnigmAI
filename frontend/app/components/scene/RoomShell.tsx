import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useEscapeRoomStore } from "../../store/useEscapeRoomStore";
import { InteractableHitbox } from "./InteractableHitbox";

const wallMaterial = { color: "#2b3335", roughness: 0.9 };
const floorMaterial = { color: "#47413b", roughness: 0.85 };
const woodMaterial = { color: "#2b1a10", roughness: 0.88 };

export function RoomShell() {
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.85]}>
        <planeGeometry args={[8.8, 6.6]} />
        <meshStandardMaterial {...floorMaterial} />
      </mesh>
      <FloorTiles />
      <mesh receiveShadow position={[0, 1.9, -2.75]}>
        <boxGeometry args={[8.8, 3.8, 0.2]} />
        <meshStandardMaterial {...wallMaterial} />
      </mesh>
      <mesh receiveShadow position={[-4.3, 1.9, 0.55]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[6.6, 3.8, 0.2]} />
        <meshStandardMaterial color="#202d35" roughness={0.92} />
      </mesh>
      <mesh receiveShadow position={[4.3, 1.9, 0.55]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[6.6, 3.8, 0.2]} />
        <meshStandardMaterial color="#2c2926" roughness={0.92} />
      </mesh>
      <CeilingBeams />
      <HangingLamp position={[-3.45, 3.78, 1.75]} />
      <HangingLamp position={[0.1, 3.68, 1.25]} />
      <Door />
      <EscapePoster />
    </group>
  );
}

function FloorTiles() {
  const tiles = [];
  for (let x = -4; x <= 4; x += 1) {
    tiles.push(
      <mesh key={`x-${x}`} position={[x, 0.006, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.018, 6.6]} />
        <meshBasicMaterial color="#332f2d" transparent opacity={0.55} />
      </mesh>,
    );
  }
  for (let z = -2.4; z <= 4; z += 1) {
    tiles.push(
      <mesh key={`z-${z}`} position={[0, 0.007, z]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[0.018, 8.8]} />
        <meshBasicMaterial color="#332f2d" transparent opacity={0.55} />
      </mesh>,
    );
  }
  return <>{tiles}</>;
}

function CeilingBeams() {
  return (
    <group>
      <mesh position={[0, 3.83, -0.1]}>
        <boxGeometry args={[8.9, 0.22, 0.28]} />
        <meshStandardMaterial {...woodMaterial} />
      </mesh>
      {[-3, -1, 1.1, 3.2].map((x) => (
        <mesh key={x} position={[x, 3.7, 0.4]} rotation={[0, 0.02, 0]}>
          <boxGeometry args={[0.2, 0.28, 6.25]} />
          <meshStandardMaterial {...woodMaterial} />
        </mesh>
      ))}
      {[-2.85, 2.15].map((z) => (
        <mesh key={z} position={[0, 3.56, z]}>
          <boxGeometry args={[8.75, 0.22, 0.2]} />
          <meshStandardMaterial color="#24150d" roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
}

function HangingLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, -0.16, 0]}>
        <cylinderGeometry args={[0.36, 0.2, 0.2, 6]} />
        <meshStandardMaterial color="#f1e5c4" emissive="#ffd25a" emissiveIntensity={0.9} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.5, 8]} />
        <meshStandardMaterial color="#1a1410" />
      </mesh>
    </group>
  );
}

function Door() {
  const doorUnlocked = useEscapeRoomStore((state) => state.puzzleState.doorUnlocked);
  const doorRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!doorRef.current) return;

    const targetRotation = doorUnlocked ? -1.18 : 0;
    doorRef.current.rotation.y = THREE.MathUtils.damp(
      doorRef.current.rotation.y,
      targetRotation,
      4.2,
      delta,
    );
  });

  return (
    <group position={[0.05, 0, -2.61]}>
      <mesh position={[0.05, 1.28, -0.01]}>
        <boxGeometry args={[0.95, 2.25, 0.04]} />
        <meshBasicMaterial
          color="#9fffb0"
          opacity={doorUnlocked ? 0.32 : 0}
          transparent
        />
      </mesh>
      <mesh position={[0, 2.72, 0.16]}>
        <boxGeometry args={[1.38, 0.32, 0.18]} />
        <meshStandardMaterial
          color="#172319"
          emissive="#1ee95c"
          emissiveIntensity={doorUnlocked ? 1.1 : 0.35}
        />
      </mesh>
      <Text position={[0, 2.725, 0.255]} fontSize={0.2} color="#5cff73" anchorX="center" anchorY="middle">
        EXIT
      </Text>
      <group ref={doorRef} position={[-0.59, 0, 0.08]}>
        <group position={[0.59, 0, 0]}>
          <mesh castShadow receiveShadow position={[0, 1.25, 0]}>
            <boxGeometry args={[1.18, 2.5, 0.16]} />
            <meshStandardMaterial
              color={doorUnlocked ? "#31463a" : "#4a4038"}
              emissive={doorUnlocked ? "#10391f" : "#000000"}
              emissiveIntensity={doorUnlocked ? 0.35 : 0}
              roughness={0.92}
            />
          </mesh>
          <mesh position={[0.28, 1.52, 0.1]}>
            <boxGeometry args={[0.34, 0.42, 0.08]} />
            <meshStandardMaterial color="#121b17" roughness={0.6} />
          </mesh>
          {[-0.1, 0.1].map((x) =>
            [-0.12, 0.05, 0.22].map((y) => (
              <mesh key={`${x}-${y}`} position={[0.28 + x, 1.52 + y, 0.152]}>
                <boxGeometry args={[0.045, 0.045, 0.018]} />
                <meshStandardMaterial
                  color={doorUnlocked ? "#8dff9d" : "#32ff62"}
                  emissive="#20ff54"
                  emissiveIntensity={doorUnlocked ? 3.2 : 1.7}
                />
              </mesh>
            )),
          )}
          <mesh castShadow position={[0.54, 1.05, 0.16]}>
            <boxGeometry args={[0.12, 0.38, 0.12]} />
            <meshStandardMaterial color="#8e8b82" metalness={0.3} roughness={0.35} />
          </mesh>
          <mesh castShadow position={[0.7, 1.08, 0.19]}>
            <boxGeometry args={[0.32, 0.08, 0.08]} />
            <meshStandardMaterial color="#c2c0b8" metalness={0.45} roughness={0.28} />
          </mesh>
        </group>
      </group>
      <InteractableHitbox
        target="door-keypad"
        position={[0.29, 1.52, 0.42]}
        scale={[0.48, 0.62, 0.18]}
      />
    </group>
  );
}

function EscapePoster() {
  const lanternLit = useEscapeRoomStore((state) => state.puzzleState.lanternLit);
  const posterDecoded = useEscapeRoomStore((state) => state.puzzleState.posterDecoded);
  const hiddenInkVisible = lanternLit || posterDecoded;

  return (
    <group position={[-3.5, 1.55, -2.52]} rotation={[0, 0.08, 0]}>
      <mesh castShadow>
        <boxGeometry args={[1.12, 1.48, 0.04]} />
        <meshStandardMaterial
          color={posterDecoded ? "#c79a5a" : "#b88a4c"}
          emissive={posterDecoded ? "#4f3313" : "#000000"}
          emissiveIntensity={posterDecoded ? 0.22 : 0}
          roughness={0.9}
        />
      </mesh>
      <Text position={[0, 0.28, 0.035]} fontSize={0.23} color="#2b2016" anchorX="center" anchorY="middle">
        ESCAPE
      </Text>
      <Text position={[0, -0.08, 0.035]} fontSize={0.24} color="#2b2016" anchorX="center" anchorY="middle">
        ROOM
      </Text>
      <mesh position={[-0.28, -0.48, 0.04]}>
        <torusGeometry args={[0.08, 0.018, 8, 18]} />
        <meshStandardMaterial color="#2b2016" />
      </mesh>
      <mesh position={[0.12, -0.48, 0.04]}>
        <boxGeometry args={[0.62, 0.035, 0.035]} />
        <meshStandardMaterial color="#2b2016" />
      </mesh>
      {hiddenInkVisible ? (
        <>
          <Text position={[0, -0.72, 0.04]} fontSize={0.085} color="#4c2a10" anchorX="center" anchorY="middle">
            CHAVE -&gt; BAU
          </Text>
          <Text position={[0, -0.88, 0.04]} fontSize={0.075} color="#4c2a10" anchorX="center" anchorY="middle">
            LIVROS -&gt; ORDEM
          </Text>
        </>
      ) : null}
      <InteractableHitbox
        target="escape-poster"
        position={[0, -0.02, 0.2]}
        scale={[1.2, 1.54, 0.16]}
      />
    </group>
  );
}
