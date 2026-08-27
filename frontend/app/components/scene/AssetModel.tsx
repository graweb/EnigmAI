import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeElements } from "@react-three/fiber";

type AssetModelProps = Pick<
  ThreeElements["group"],
  "position" | "rotation" | "scale"
> & {
  src: string;
};

export const assetPaths = {
  cabinet: "/assests/models/cabinet.glb",
  tableLargeCircular: "/assests/models/table-large-circular.glb",
  cabinetBedDrawerTable: "/assests/models/cabinet-bed-drawer-table.glb",
  officeChair: "/assests/models/office-chair.glb",
  deskCreativeTrio: "/assests/models/desk-creative-trio.glb",
  shelfSmall: "/assests/models/shelf-small.glb",
  oceanChest: "/assests/models/ocean-chest.glb",
  treasureChestGold: "/assests/models/treasure-chest-gold.glb",
  skull: "/assests/models/skull.glb",
  housePlant: "/assests/models/house-plant-google.glb",
  present: "/assests/models/present-creative-trio.glb",
  lantern: "/assests/models/lantern.glb",
  key: "/assests/models/key.glb",
  simplePadlock: "/assests/models/simple-padlock.glb",
} as const;

export function AssetModel({ src, position, rotation, scale }: AssetModelProps) {
  const { scene } = useGLTF(src) as { scene: THREE.Group };
  const model = useMemo(() => {
    const clone = scene.clone(true);

    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });

    return clone;
  }, [scene]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

Object.values(assetPaths).forEach((path) => useGLTF.preload(path));
