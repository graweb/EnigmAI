import { useCursor } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useState } from "react";
import type { InteractionTarget } from "../../store/useEscapeRoomStore";
import { useEscapeRoomStore } from "../../store/useEscapeRoomStore";

type InteractableHitboxProps = {
  target: InteractionTarget;
  position: [number, number, number];
  scale: [number, number, number];
  rotation?: [number, number, number];
};

export function InteractableHitbox({
  target,
  position,
  rotation,
  scale,
}: InteractableHitboxProps) {
  const [hovered, setHovered] = useState(false);
  const interactWith = useEscapeRoomStore((state) => state.interactWith);

  useCursor(hovered, "pointer", "auto");

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    interactWith(target);
  }

  return (
    <mesh
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={handleClick}
      onPointerOut={() => setHovered(false)}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial
        color={hovered ? "#34d399" : "#38bdf8"}
        depthWrite={false}
        opacity={hovered ? 0.18 : 0.002}
        transparent
      />
    </mesh>
  );
}
