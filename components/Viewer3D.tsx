'use client';

import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, Html, OrbitControls, useCursor } from '@react-three/drei';
import type { GeneratedBuild, Part } from '@/lib/types';
import { catalog, CATEGORY_LABELS } from '@/lib/catalog';

interface MeshProps {
  part: Part;
  index: number;
  label: string | null;
  showLabels: boolean;
  hovered: boolean;
  selected: boolean;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}

function PartMesh({ part, index, label, showLabels, hovered, selected, onHover, onSelect }: MeshProps) {
  const entry = catalog[part.catalogId];
  const [sx, sy, sz] = part.size;
  const center: [number, number, number] = [
    part.pos[0] + sx / 2,
    part.pos[1] + sy / 2,
    part.pos[2] + sz / 2,
  ];
  const active = hovered || selected;

  const events = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onHover(index);
    },
    onPointerOut: () => onHover(null),
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelect(index);
    },
  };

  const material = (
    <meshStandardMaterial
      color={entry.color}
      roughness={0.85}
      transparent={entry.id === 'glass'}
      opacity={entry.id === 'glass' ? 0.45 : 1}
      emissive={active ? '#ff8a00' : '#000000'}
      emissiveIntensity={active ? (selected ? 0.55 : 0.3) : 0}
    />
  );

  const labelTag = showLabels && label && (
    <Html position={[0, sy / 2 + 0.6, 0]} center distanceFactor={30} zIndexRange={[10, 0]}>
      <span className="pointer-events-none whitespace-nowrap rounded bg-zinc-900/85 px-1.5 py-0.5 text-[10px] text-zinc-200 ring-1 ring-zinc-700">
        {label}
      </span>
    </Html>
  );

  if (entry.shape === 'cylinder') {
    const axis = part.axis ?? 'y';
    const rotation: [number, number, number] =
      axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    const length = axis === 'x' ? sx : axis === 'z' ? sz : sy;
    const radius =
      (axis === 'y' ? Math.max(sx, sz) : axis === 'z' ? Math.max(sx, sy) : Math.max(sy, sz)) / 2;
    return (
      <group position={center}>
        <mesh rotation={rotation} {...events}>
          <cylinderGeometry args={[radius, radius, length, 20]} />
          {material}
        </mesh>
        {labelTag}
      </group>
    );
  }

  return (
    <group position={center}>
      <mesh {...events}>
        <boxGeometry args={[sx, sy, sz]} />
        {material}
      </mesh>
      {labelTag}
    </group>
  );
}

export default function Viewer3D({ build }: { build: GeneratedBuild | null }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  useCursor(hovered !== null);

  // reset selection when a new build is generated (adjust-state-during-render pattern)
  const [prevBuild, setPrevBuild] = useState(build);
  if (build !== prevBuild) {
    setPrevBuild(build);
    setSelected(null);
    setHovered(null);
  }

  // Label the first occurrence of each mechanical/logic part type to avoid clutter
  const labels = useMemo(() => {
    const seen = new Set<string>();
    const out = new Map<number, string>();
    build?.parts.forEach((p, i) => {
      const entry = catalog[p.catalogId];
      if ((entry.category === 'mechanical' || entry.category === 'logic') && !seen.has(p.catalogId)) {
        seen.add(p.catalogId);
        out.set(i, entry.name);
      }
    });
    return out;
  }, [build]);

  const hoveredEntry = hovered !== null && build ? catalog[build.parts[hovered].catalogId] : null;
  const selectedPart = selected !== null && build ? build.parts[selected] : null;
  const selectedEntry = selectedPart ? catalog[selectedPart.catalogId] : null;

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ position: [28, 22, 28], fov: 45 }}
        shadows={false}
        onPointerMissed={() => setSelected(null)}
      >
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
        {build?.parts.map((p, i) => (
          <PartMesh
            key={`${build.spec.type}-${i}`}
            part={p}
            index={i}
            label={labels.get(i) ?? null}
            showLabels={showLabels}
            hovered={hovered === i}
            selected={selected === i}
            onHover={setHovered}
            onSelect={setSelected}
          />
        ))}
        <OrbitControls makeDefault target={[0, 3, 0]} maxPolarAngle={Math.PI / 2.05} />
      </Canvas>

      {build && (
        <button
          onClick={() => setShowLabels((v) => !v)}
          className={`absolute right-4 top-3 rounded-full border px-3 py-1 text-xs transition ${
            showLabels
              ? 'border-orange-500 text-orange-400'
              : 'border-zinc-700 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Labels {showLabels ? 'on' : 'off'}
        </button>
      )}

      {hoveredEntry && selected === null && (
        <div className="pointer-events-none absolute left-4 top-3 rounded-lg bg-zinc-900/90 px-3 py-1.5 text-sm ring-1 ring-zinc-700">
          <span
            className="mr-2 inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: hoveredEntry.color }}
          />
          {hoveredEntry.name}
          <span className="ml-2 text-xs text-zinc-500">click for details</span>
        </div>
      )}

      {selectedEntry && selectedPart && (
        <div className="absolute left-4 top-3 w-72 rounded-lg bg-zinc-900/95 p-3 ring-1 ring-zinc-700">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <span
                className="inline-block h-3 w-3 rounded-sm"
                style={{ backgroundColor: selectedEntry.color }}
              />
              {selectedEntry.name}
            </h3>
            <button
              onClick={() => setSelected(null)}
              className="text-xs text-zinc-500 hover:text-zinc-200"
            >
              ✕
            </button>
          </div>
          <p className="mt-0.5 text-[11px] uppercase tracking-wider text-orange-500">
            {CATEGORY_LABELS[selectedEntry.category]}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{selectedEntry.blurb}</p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            {selectedPart.size[0]}×{selectedPart.size[1]}×{selectedPart.size[2]} at (
            {selectedPart.pos[0]}, {selectedPart.pos[1]}, {selectedPart.pos[2]})
          </p>
        </div>
      )}
    </div>
  );
}
