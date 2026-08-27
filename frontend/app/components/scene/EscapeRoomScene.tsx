import { ContactShadows } from "@react-three/drei";
import { LightingRig } from "./LightingRig";
import { RoomShell } from "./RoomShell";
import { FurnitureSet } from "./FurnitureSet";
import { PuzzleWall } from "./PuzzleWall";
import { RoomProps } from "./RoomProps";
import { AmbientAnimations } from "./AmbientAnimations";

export function EscapeRoomScene() {
  return (
    <group position={[0, -0.16, 0]}>
      <LightingRig />
      <RoomShell />
      <FurnitureSet />
      <PuzzleWall />
      <RoomProps />
      <AmbientAnimations />
      <ContactShadows
        position={[0, 0.012, 0]}
        opacity={0.42}
        scale={9}
        blur={2.8}
        far={4}
      />
    </group>
  );
}
