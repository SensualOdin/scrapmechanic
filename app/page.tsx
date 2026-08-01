'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { parsePrompt, describeSpec } from '@/lib/parser';
import { compose } from '@/lib/composer';
import { catalog, CATEGORY_LABELS, WIRE_COLORS, WIRE_LABELS } from '@/lib/catalog';
import type { ConnectionKind, GeneratedBuild, PartCategory, WiringStep } from '@/lib/types';

const Viewer3D = dynamic(() => import('@/components/Viewer3D'), { ssr: false });

const PRESETS = [
  'Farm with base defenses',
  'Raid level 8 mega farm with crushers and moat',
  'Greenhouse farm with turrets',
  'Four-leg walker mech',
  'Underground mining rig',
  'Windmill',
  'Guard tower',
  '6-wheel truck with cargo bed',
  'Small starter base',
];

/** "Sensor ×4 → Logic Gate" style summary of a wiring step's endpoints. */
function stepEndpoints(build: GeneratedBuild, step: WiringStep): string {
  const byId = new Map(build.parts.filter((p) => p.id).map((p) => [p.id as string, p.catalogId]));
  const side = (ids: string[]) => {
    const counts = new Map<string, number>();
    for (const id of ids) {
      const cid = byId.get(id);
      if (!cid) continue;
      const name = catalog[cid].name;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].map(([n, c]) => (c > 1 ? `${n} ×${c}` : n)).join(' + ');
  };
  return `${side(step.from)} → ${side(step.to)}`;
}

type Tab = 'parts' | 'wiring' | 'notes';

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [build, setBuild] = useState<GeneratedBuild | null>(null);
  const [tab, setTab] = useState<Tab>('parts');

  const generate = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setPrompt(trimmed);
    setBuild(compose(parsePrompt(trimmed)));
  };

  return (
    <div className="flex h-dvh flex-col bg-zinc-950 text-zinc-100 lg:flex-row">
      <aside className="flex w-full flex-col gap-4 overflow-y-auto border-b border-zinc-800 p-5 lg:h-full lg:w-[400px] lg:shrink-0 lg:border-b-0 lg:border-r">
        <header>
          <h1 className="text-xl font-bold tracking-tight">
            <span className="text-orange-500">Scrap</span>Vision
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Describe a build. Get a Scrap Mechanic design that respects the game&apos;s raid,
            fire, and building mechanics.
          </p>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            generate(prompt);
          }}
          className="flex flex-col gap-2"
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. farm with base defenses for raid level 6…"
            rows={3}
            className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-900 p-3 text-sm outline-none placeholder:text-zinc-500 focus:border-orange-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-orange-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-orange-400"
          >
            Generate design
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => generate(p)}
              className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-300 transition hover:border-orange-500 hover:text-orange-400"
            >
              {p}
            </button>
          ))}
        </div>

        {build && (
          <>
            <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3">
              <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-orange-500">
                Understood as
              </h2>
              <ul className="space-y-0.5 text-sm text-zinc-300">
                {describeSpec(build.spec).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>

            <nav className="flex gap-1 rounded-lg bg-zinc-900 p-1 text-sm">
              {(['parts', 'wiring', 'notes'] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 rounded-md px-3 py-1.5 capitalize transition ${
                    tab === t ? 'bg-zinc-700 font-medium' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {t === 'parts' ? `Parts (${build.bom.length})` : t}
                </button>
              ))}
            </nav>

            {tab === 'parts' && (
              <div className="flex flex-col gap-3">
                {(Object.keys(CATEGORY_LABELS) as PartCategory[])
                  .map((cat) => ({
                    cat,
                    lines: build.bom.filter((l) => catalog[l.catalogId].category === cat),
                  }))
                  .filter(({ lines }) => lines.length > 0)
                  .map(({ cat, lines }) => (
                    <section key={cat}>
                      <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        {CATEGORY_LABELS[cat]}
                      </h3>
                      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 text-sm">
                        {lines.map((line) => (
                          <li key={line.catalogId} className="flex items-center gap-2 px-3 py-2">
                            <span
                              className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-white/10"
                              style={{ backgroundColor: catalog[line.catalogId].color }}
                            />
                            <span>{line.name}</span>
                            <span className="ml-auto font-mono text-zinc-400">×{line.count}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                <p className="text-xs text-zinc-500">
                  Colors match the 3D view — hover any part in the scene to identify it, click
                  for details.
                </p>
              </div>
            )}
            {tab === 'wiring' &&
              (build.wiring.length ? (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1 rounded-lg border border-zinc-800 p-3 text-[11px] text-zinc-400">
                    {(Object.keys(WIRE_LABELS) as ConnectionKind[]).map((k) => (
                      <span key={k} className="flex items-center gap-2">
                        <span
                          className="h-0.5 w-5 rounded-full"
                          style={{ backgroundColor: WIRE_COLORS[k] }}
                        />
                        {WIRE_LABELS[k]}
                      </span>
                    ))}
                    <span className="mt-1 text-zinc-500">
                      Step numbers match the badges on the wires in the 3D view.
                    </span>
                  </div>
                  <ol className="space-y-2">
                    {build.wiring.map((w, i) => (
                      <li
                        key={`${w.from.join()}-${i}`}
                        className="rounded-lg border border-zinc-800 p-3 text-sm text-zinc-300"
                      >
                        <div className="mb-1 flex items-center gap-2">
                          <span
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-zinc-950"
                            style={{ backgroundColor: WIRE_COLORS[w.kind] }}
                          >
                            {i + 1}
                          </span>
                          <span className="text-xs font-medium text-zinc-200">
                            {stepEndpoints(build, w)}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-400">{w.note}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <p className="rounded-lg border border-zinc-800 p-3 text-sm text-zinc-500">
                  No logic wiring needed for this build.
                </p>
              ))}
            {tab === 'notes' && (
              <ul className="space-y-2 rounded-lg border border-zinc-800 p-3 text-sm text-zinc-300">
                {build.notes.map((n) => (
                  <li key={n} className="flex gap-2">
                    <span className="text-orange-500">▸</span>
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </aside>

      <main className="relative min-h-[50dvh] flex-1">
        <Viewer3D build={build} />
        {!build && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-zinc-500">
              Your design will appear here — try a preset to start.
            </p>
          </div>
        )}
        {build && (
          <p className="absolute bottom-3 right-4 text-xs text-zinc-500">
            drag to orbit · scroll to zoom
          </p>
        )}
      </main>
    </div>
  );
}
