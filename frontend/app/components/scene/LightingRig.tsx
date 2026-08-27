export function LightingRig() {
  return (
    <>
      <ambientLight intensity={0.48} color="#8fb3c5" />
      <directionalLight
        castShadow
        color="#b7d3ff"
        intensity={0.62}
        position={[-4, 6, 5]}
        shadow-mapSize={[2048, 2048]}
      />
      <spotLight
        castShadow
        angle={0.5}
        color="#ffd98f"
        intensity={3.2}
        penumbra={0.7}
        position={[-3.4, 4.15, 2.1]}
      >
        <object3D attach="target" position={[-3.35, 0.15, 1.2]} />
      </spotLight>
      <spotLight
        castShadow
        angle={0.45}
        color="#ffd98f"
        intensity={2.45}
        penumbra={0.7}
        position={[0.1, 4.05, 1.7]}
      >
        <object3D attach="target" position={[0.1, 0.2, 0.35]} />
      </spotLight>
      <pointLight color="#ffb34d" intensity={3.4} position={[1.15, 0.96, 2.2]} distance={4.8} />
      <pointLight color="#ff7d2e" intensity={4.4} position={[3.52, 2.55, -1.55]} distance={4.2} />
      <pointLight color="#38f16c" intensity={1.6} position={[0.35, 2.7, -2.86]} distance={1.35} />
    </>
  );
}
