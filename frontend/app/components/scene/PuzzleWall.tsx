import { Text } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { useEscapeRoomStore } from "../../store/useEscapeRoomStore";
import { InteractableHitbox } from "./InteractableHitbox";

export function PuzzleWall() {
  return (
    <group>
      <ShapeGrid position={[1.68, 1.75, -2.5]} />
      <NumberPanel position={[1.48, 1.02, -2.48]} />
      <RuneBoard position={[3.72, 1.78, -1.75]} />
    </group>
  );
}

function ShapeGrid({ position }: { position: [number, number, number] }) {
  const shapesDecoded = useEscapeRoomStore((state) => state.puzzleState.shapesDecoded);

  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[1.55, 1.52, 0.12]} />
        <meshStandardMaterial
          color="#3d2a1d"
          emissive={shapesDecoded ? "#28421b" : "#000000"}
          emissiveIntensity={shapesDecoded ? 0.32 : 0}
          roughness={0.84}
        />
      </mesh>
      {[
        [-0.39, 0.37],
        [0.39, 0.37],
        [-0.39, -0.37],
        [0.39, -0.37],
      ].map(([x, y]) => (
        <mesh key={`${x}-${y}`} position={[x, y, 0.08]}>
          <boxGeometry args={[0.59, 0.58, 0.06]} />
          <meshStandardMaterial color="#1c1918" roughness={0.88} />
        </mesh>
      ))}
      <Triangle position={[-0.39, 0.37, 0.14]} />
      <mesh position={[0.39, 0.37, 0.14]}>
        <boxGeometry args={[0.34, 0.34, 0.06]} />
        <meshStandardMaterial color="#61a72e" roughness={0.68} />
      </mesh>
      <mesh position={[-0.39, -0.37, 0.14]}>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 5]} />
        <meshStandardMaterial color="#4aa4bd" roughness={0.68} />
      </mesh>
      <Star position={[0.39, -0.37, 0.16]} />
      <InteractableHitbox
        target="shape-grid"
        position={[0, 0, 0.38]}
        scale={[1.68, 1.62, 0.18]}
      />
    </group>
  );
}

function NumberPanel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.86, 0.34, 0.12]} />
        <meshStandardMaterial color="#1a120d" roughness={0.75} />
      </mesh>
      <Text position={[0, 0, 0.08]} fontSize={0.2} color="#ffd34f" anchorX="center" anchorY="middle">
        1 2 4 8
      </Text>
      <InteractableHitbox
        target="number-panel"
        position={[0, 0, 0.24]}
        scale={[0.96, 0.42, 0.16]}
      />
    </group>
  );
}

function RuneBoard({ position }: { position: [number, number, number] }) {
  const marks = ["◇", "王", "♨", "△", "♙", "Ж", "♜", "▽", "♄", "⌯", "▱", "⌘"];
  const runeBoardDecoded = useEscapeRoomStore((state) => state.puzzleState.runeBoardDecoded);

  return (
    <group position={position} rotation={[0, -0.23, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.92, 1.65, 0.11]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.84} />
      </mesh>
      <mesh position={[0, 0, 0.065]}>
        <boxGeometry args={[0.72, 1.37, 0.04]} />
        <meshStandardMaterial
          color={runeBoardDecoded ? "#caa063" : "#b78b54"}
          emissive={runeBoardDecoded ? "#5e3a14" : "#000000"}
          emissiveIntensity={runeBoardDecoded ? 0.28 : 0}
          roughness={0.9}
        />
      </mesh>
      {marks.map((mark, index) => {
        const x = (index % 3) * 0.24 - 0.24;
        const y = 0.48 - Math.floor(index / 3) * 0.32;
        return (
          <Text
            key={mark}
            position={[x, y, 0.1]}
            fontSize={0.14}
            color="#1d140d"
            anchorX="center"
            anchorY="middle"
          >
            {mark}
          </Text>
        );
      })}
      <InteractableHitbox
        target="rune-board"
        position={[0, 0, 0.28]}
        rotation={[0, 0, 0]}
        scale={[1.02, 1.74, 0.16]}
      />
    </group>
  );
}

function Triangle({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} rotation={[0, 0, Math.PI]}>
      <coneGeometry args={[0.22, 0.34, 3]} />
      <meshStandardMaterial color="#b4312d" roughness={0.7} />
    </mesh>
  );
}

function Star({ position }: { position: [number, number, number] }) {
  const shape = useMemo(() => {
    const starShape = new THREE.Shape();
    for (let index = 0; index < 10; index += 1) {
      const radius = index % 2 === 0 ? 0.24 : 0.1;
      const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (index === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    return starShape;
  }, []);

  return (
    <mesh position={position}>
      <extrudeGeometry args={[shape, { depth: 0.06, bevelEnabled: false }]} />
      <meshStandardMaterial color="#e4a915" roughness={0.65} />
    </mesh>
  );
}
