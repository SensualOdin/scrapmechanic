'use client';

import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, Html, Line, OrbitControls, useCursor } from '@react-three/drei';
import { PerspectiveCamera, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { GeneratedBuild, Part } from '@/lib/types';
import { catalog, CATEGORY_LABELS } from '@/lib/catalog';

interface MeshProps {
  part: Part;
  index: number;
  hovered: boolean;
  selected: boolean;
  onHover: (index: number | null) => void;
  onSelect: (index: number) => void;
}

function PartMesh({ part, index, hovered, selected, onHover, onSelect }: MeshProps) {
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

  if (entry.shape === 'cylinder') {
    const axis = part.axis ?? 'y';
    const rotation: [number, number, number] =
      axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    const length = axis === 'x' ? sx : axis === 'z' ? sz : sy;
    const radius =
      (axis === 'y' ? Math.max(sx, sz) : axis === 'z' ? Math.max(sx, sy) : Math.max(sy, sz)) / 2;
    return (
      <mesh position={center} rotation={rotation} {...events}>
        <cylinderGeometry args={[radius, radius, length, 20]} />
        {material}
      </mesh>
    );
  }

  return (
    <mesh position={center} {...events}>
      <boxGeometry args={[sx, sy, sz]} />
      {material}
    </mesh>
  );
}

interface Callout {
  name: string;
  color: string;
  from: [number, number, number];
  anchor: [number, number, number];
}

/**
 * Engineering-diagram style callouts: one label per part type, fanned out beside
 * the build at staggered heights with leader lines back to the part.
 */
function Callouts({ build, labels }: { build: GeneratedBuild; labels: Map<number, string> }) {
  const callouts = useMemo<Callout[]>(() => {
    if (labels.size === 0) return [];
    let minX = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of build.parts) {
      minX = Math.min(minX, p.pos[0]);
      maxX = Math.max(maxX, p.pos[0] + p.size[0]);
      maxY = Math.max(maxY, p.pos[1] + p.size[1]);
    }
    const cx = (minX + maxX) / 2;
    const items = [...labels.entries()].map(([i, name]) => {
      const p = build.parts[i];
      const from: [number, number, number] = [
        p.pos[0] + p.size[0] / 2,
        p.pos[1] + p.size[1],
        p.pos[2] + p.size[2] / 2,
      ];
      return { name, color: catalog[p.catalogId].color, from, side: from[0] < cx ? -1 : 1 };
    });
    // Fixed-screen-size chips need generous world-space separation on small
    // builds; scale the stagger with build extent so big bases don't overshoot.
    const extent = Math.max(maxX - minX, 8);
    const pad = Math.min(Math.max(2.5, extent * 0.2), 6);
    const step = Math.min(Math.max(2.4, extent * 0.12), 3);
    const out: Callout[] = [];
    for (const side of [-1, 1] as const) {
      items
        .filter((it) => it.side === side)
        .sort((a, b) => b.from[1] - a.from[1] || a.from[2] - b.from[2])
        .forEach((it, idx) => {
          const ax = side === -1 ? minX - pad : maxX + pad;
          out.push({ ...it, anchor: [ax, maxY + 1.5 + idx * step, it.from[2]] });
        });
    }
    return out;
  }, [build, labels]);

  return (
    <>
      {callouts.map((c) => (
        <group key={c.name}>
          <Line
            points={[c.from, [c.anchor[0], c.anchor[1] - 0.3, c.anchor[2]]]}
            color="#7c828c"
            lineWidth={1}
            transparent
            opacity={0.75}
          />
          <mesh position={c.from}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#c8ccd2" />
          </mesh>
          <Html position={c.anchor} center zIndexRange={[10, 0]}>
            <span className="pointer-events-none flex items-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-900/90 px-2 py-0.5 text-[11px] text-zinc-200 ring-1 ring-zinc-600">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </span>
          </Html>
        </group>
      ))}
    </>
  );
}

/** Reframe the camera whenever a new build is generated so the whole model + labels fit. */
function FitCamera({ build }: { build: GeneratedBuild }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = -Infinity;
    for (const p of build.parts) {
      minX = Math.min(minX, p.pos[0]);
      maxX = Math.max(maxX, p.pos[0] + p.size[0]);
      minZ = Math.min(minZ, p.pos[2]);
      maxZ = Math.max(maxZ, p.pos[2] + p.size[2]);
      maxY = Math.max(maxY, p.pos[1] + p.size[1]);
    }
    const labelHeadroom = 12; // space the callout stack occupies above the build
    const center = new Vector3((minX + maxX) / 2, (maxY + labelHeadroom * 0.4) / 2, (minZ + maxZ) / 2);
    const radius =
      new Vector3(maxX - minX, maxY + labelHeadroom, maxZ - minZ).length() / 2;
    const fov = (camera.fov * Math.PI) / 180;
    const dist = (radius / Math.sin(fov / 2)) * 1.05;
    camera.position.copy(center.clone().add(new Vector3(1, 0.7, 1).normalize().multiplyScalar(dist)));
    if (controls) {
      controls.target.copy(center);
      controls.update();
    } else {
      camera.lookAt(center);
    }
  }, [build, camera, controls]);

  return null;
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
            hovered={hovered === i}
            selected={selected === i}
            onHover={setHovered}
            onSelect={setSelected}
          />
        ))}
        {build && showLabels && <Callouts build={build} labels={labels} />}
        {build && <FitCamera build={build} />}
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
