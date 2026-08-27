export function RoomProps() {
  return (
    <group>
      <Torch position={[3.3, 1.78, -2.16]} />
      <Rocks position={[2.95, 0.12, -1.3]} />
      <Rug />
      <CornerShadow />
    </group>
  );
}

function Torch({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.2, 0]}>
      <mesh castShadow position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.17, 0.25, 0.52, 5]} />
        <meshStandardMaterial color="#221814" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[0.31, -0.05, -0.02]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 0.58, 8]} />
        <meshStandardMaterial color="#2b1a12" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.56, 0]}>
        <coneGeometry args={[0.23, 0.62, 6]} />
        <meshStandardMaterial color="#ff8a24" emissive="#ff661d" emissiveIntensity={2.7} flatShading />
      </mesh>
      <mesh position={[0.02, 0.63, 0.03]}>
        <coneGeometry args={[0.14, 0.45, 6]} />
        <meshStandardMaterial color="#ffe05d" emissive="#ffb02d" emissiveIntensity={2.1} flatShading />
      </mesh>
    </group>
  );
}

function Rocks({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[
        [0, 0, 0, 0.2],
        [0.25, 0.05, 0.1, 0.16],
        [-0.2, 0.03, 0.1, 0.13],
        [0.08, 0.13, -0.16, 0.12],
      ].map(([x, y, z, scale]) => (
        <mesh key={`${x}-${z}`} castShadow position={[x, y, z]} scale={scale}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#514a43" flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Rug() {
  return (
    <mesh receiveShadow position={[0.15, 0.018, 2.28]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.45, 2.05]} />
      <meshStandardMaterial color="#6b241a" roughness={0.88} />
    </mesh>
  );
}

function CornerShadow() {
  return (
    <mesh position={[-4.18, 1.45, 1.3]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[2.8, 2.7]} />
      <meshBasicMaterial color="#06101a" transparent opacity={0.28} />
    </mesh>
  );
}
