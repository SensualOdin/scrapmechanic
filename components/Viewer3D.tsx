'use client';

import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { GeneratedBuild, Part } from '@/lib/types';
import { catalog } from '@/lib/catalog';

function PartMesh({ part }: { part: Part }) {
  const entry = catalog[part.catalogId];
  const [sx, sy, sz] = part.size;
  const center: [number, number, number] = [
    part.pos[0] + sx / 2,
    part.pos[1] + sy / 2,
    part.pos[2] + sz / 2,
  ];

  if (entry.shape === 'cylinder') {
    const axis = part.axis ?? 'y';
    const rotation: [number, number, number] =
      axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    // radius from the two non-axis dimensions, length along the axis
    const length = axis === 'x' ? sx : axis === 'z' ? sz : sy;
    const radius = (axis === 'y' ? Math.max(sx, sz) : axis === 'z' ? Math.max(sx, sy) : Math.max(sy, sz)) / 2;
    return (
      <mesh position={center} rotation={rotation}>
        <cylinderGeometry args={[radius, radius, length, 20]} />
        <meshStandardMaterial color={entry.color} roughness={0.7} />
      </mesh>
    );
  }

  return (
    <mesh position={center}>
      <boxGeometry args={[sx, sy, sz]} />
      <meshStandardMaterial
        color={entry.color}
        roughness={0.85}
        transparent={entry.id === 'glass'}
        opacity={entry.id === 'glass' ? 0.45 : 1}
      />
    </mesh>
  );
}

export default function Viewer3D({ build }: { build: GeneratedBuild | null }) {
  return (
    <Canvas camera={{ position: [28, 22, 28], fov: 45 }} shadows={false}>
      <color attach="background" args={['#15171c']} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[30, 45, 20]} intensity={1.4} />
      <directionalLight position={[-20, 25, -25]} intensity={0.4} />
      <Grid
        position={[0, -0.01, 0]}
        args={[120, 120]}
        cellColor="#2a2e37"
        sectionColor="#3d4350"
        fadeDistance={90}
        infiniteGrid
      />
      {build?.parts.map((p, i) => <PartMesh key={i} part={p} />)}
      <OrbitControls makeDefault target={[0, 3, 0]} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  );
}
