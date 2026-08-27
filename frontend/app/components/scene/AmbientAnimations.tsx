import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

type AnimatedFireProps = {
  position: [number, number, number];
  scale?: number;
};

type FlyingInsectsProps = {
  center: [number, number, number];
  count?: number;
  radius?: number;
};

export function AmbientAnimations() {
  return (
    <group>
      <AnimatedFire position={[3.3, 2.33, -2.16]} scale={1.05} />
      <AnimatedFire position={[0.83, 1.25, 1.96]} scale={0.46} />
      <FlyingInsects center={[3.05, 2.28, -1.92]} count={14} radius={0.72} />
      <FlyingInsects center={[0.8, 1.35, 2.0]} count={8} radius={0.36} />
    </group>
  );
}

function AnimatedFire({ position, scale = 1 }: AnimatedFireProps) {
  const outerFlameRef = useRef<THREE.Mesh>(null);
  const innerFlameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const emberRefs = useRef<Array<THREE.Mesh | null>>([]);
  const emberSeeds = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => ({
        angle: index * 1.74,
        speed: 0.75 + (index % 4) * 0.18,
        offset: index * 0.39,
        radius: 0.04 + (index % 3) * 0.018,
      })),
    [],
  );

  useFrame(({ clock }) => {
    const elapsed = clock.elapsedTime;
    const pulse = 1 + Math.sin(elapsed * 9.5) * 0.09 + Math.sin(elapsed * 17) * 0.04;
    const sway = Math.sin(elapsed * 5.7) * 0.035;

    if (outerFlameRef.current) {
      outerFlameRef.current.scale.set(0.9 + pulse * 0.12, 1.0 + pulse * 0.16, 0.9);
      outerFlameRef.current.rotation.z = sway;
    }

    if (innerFlameRef.current) {
      innerFlameRef.current.scale.set(0.85 + pulse * 0.1, 0.9 + pulse * 0.2, 0.85);
      innerFlameRef.current.rotation.z = -sway * 1.4;
    }

    if (lightRef.current) {
      lightRef.current.intensity = 1.45 + Math.sin(elapsed * 10) * 0.35;
    }

    emberSeeds.forEach((seed, index) => {
      const ember = emberRefs.current[index];
      if (!ember) return;

      const life = (elapsed * seed.speed + seed.offset) % 1;
      const drift = seed.angle + Math.sin(elapsed * 2 + index) * 0.5;
      ember.position.set(
        Math.cos(drift) * seed.radius * (1 + life),
        0.08 + life * 0.55,
        Math.sin(drift) * seed.radius * (1 + life),
      );
      ember.scale.setScalar((1 - life) * 0.035 + 0.006);
    });
  });

  return (
    <group position={position} scale={scale}>
      <pointLight ref={lightRef} color="#ff8a2a" distance={3.4} intensity={1.5} />
      <mesh ref={outerFlameRef}>
        <coneGeometry args={[0.2, 0.62, 7]} />
        <meshStandardMaterial
          color="#ff7a1f"
          emissive="#ff5c16"
          emissiveIntensity={2.7}
          flatShading
          transparent
          opacity={0.88}
        />
      </mesh>
      <mesh ref={innerFlameRef} position={[0.02, 0.06, 0.02]}>
        <coneGeometry args={[0.12, 0.44, 7]} />
        <meshStandardMaterial
          color="#ffe26a"
          emissive="#ffc43d"
          emissiveIntensity={2.4}
          flatShading
          transparent
          opacity={0.86}
        />
      </mesh>
      {emberSeeds.map((seed, index) => (
        <mesh
          key={`${seed.angle}-${index}`}
          ref={(mesh) => {
            emberRefs.current[index] = mesh;
          }}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color="#ffc45a" transparent opacity={0.72} />
        </mesh>
      ))}
    </group>
  );
}

function FlyingInsects({ center, count = 10, radius = 0.5 }: FlyingInsectsProps) {
  const insectRefs = useRef<Array<THREE.Group | null>>([]);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        angle: (index / count) * Math.PI * 2,
        speed: 0.55 + (index % 5) * 0.16,
        verticalOffset: (index % 4) * 0.08,
        radiusScale: 0.62 + (index % 3) * 0.22,
      })),
    [count],
  );

  useFrame(({ clock }) => {
    const elapsed = clock.elapsedTime;

    seeds.forEach((seed, index) => {
      const insect = insectRefs.current[index];
      if (!insect) return;

      const angle = seed.angle + elapsed * seed.speed + Math.sin(elapsed * 1.7 + index) * 0.5;
      insect.position.set(
        center[0] + Math.cos(angle) * radius * seed.radiusScale,
        center[1] + Math.sin(elapsed * 2.4 + index) * 0.16 + seed.verticalOffset,
        center[2] + Math.sin(angle * 1.35) * radius * 0.42,
      );
      insect.rotation.y = angle;
      insect.rotation.z = Math.sin(elapsed * 16 + index) * 0.35;
    });
  });

  return (
    <group>
      {seeds.map((seed, index) => (
        <group
          key={`${seed.angle}-${index}`}
          ref={(group) => {
            insectRefs.current[index] = group;
          }}
        >
          <mesh>
            <sphereGeometry args={[0.013, 6, 6]} />
            <meshBasicMaterial color="#111827" />
          </mesh>
          <mesh position={[0.018, 0.003, 0]} rotation={[0, 0, 0.5]}>
            <planeGeometry args={[0.026, 0.012]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.018, 0.003, 0]} rotation={[0, 0, -0.5]}>
            <planeGeometry args={[0.026, 0.012]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
