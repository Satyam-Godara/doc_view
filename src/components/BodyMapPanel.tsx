import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowRight, RotateCw, Info } from 'lucide-react';
import { BODY_REGIONS, type BodyRegionInfo } from '../data/medicalKnowledge';

interface BodyMapPanelProps {
  selectedRegionId?: string;
  onSelectRegion: (region: BodyRegionInfo) => void;
  onSendRegionToChat: (region: BodyRegionInfo) => void;
}

export function BodyMapPanel({ selectedRegionId, onSelectRegion, onSendRegionToChat }: BodyMapPanelProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const prefersReducedMotion = useReducedMotion();
  const activeRegion = selectedRegionId ? BODY_REGIONS[selectedRegionId] : BODY_REGIONS.head_neck;

  const clickableZones: {
    id: string;
    label: string;
    view: 'front' | 'back' | 'both';
    shape: 'circle' | 'rect';
    props: Record<string, number | string>;
  }[] = [
    { id: 'head_neck', label: 'Head & Neck', view: 'both', shape: 'circle', props: { cx: 100, cy: 36, r: 22 } },
    { id: 'chest', label: 'Chest', view: 'front', shape: 'rect', props: { x: 72, y: 66, width: 56, height: 42, rx: 10 } },
    { id: 'upper_abdomen', label: 'Upper Abdomen', view: 'front', shape: 'rect', props: { x: 74, y: 112, width: 52, height: 32, rx: 8 } },
    { id: 'lower_abdomen', label: 'Lower Abdomen', view: 'front', shape: 'rect', props: { x: 74, y: 148, width: 52, height: 36, rx: 10 } },
    { id: 'upper_back', label: 'Upper Back', view: 'back', shape: 'rect', props: { x: 72, y: 66, width: 56, height: 48, rx: 10 } },
    { id: 'lower_back', label: 'Lower Back', view: 'back', shape: 'rect', props: { x: 74, y: 118, width: 52, height: 52, rx: 10 } },
    { id: 'left_arm', label: 'Left Arm', view: 'both', shape: 'rect', props: { x: 40, y: 68, width: 24, height: 96, rx: 12 } },
    { id: 'right_arm', label: 'Right Arm', view: 'both', shape: 'rect', props: { x: 136, y: 68, width: 24, height: 96, rx: 12 } },
    { id: 'legs', label: 'Legs & Knees', view: 'both', shape: 'rect', props: { x: 70, y: 190, width: 60, height: 128, rx: 14 } },
  ];

  const visibleZones = clickableZones.filter((z) => z.view === 'both' || z.view === view);

  return (
    <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Interactive Body Model</h2>
          <p className="text-xs text-slate-500">
            Educational anatomical guide — tap a region to highlight pain location and explore possible causes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setView((v) => (v === 'front' ? 'back' : 'front'))}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold border border-violet-200 transition"
        >
          <RotateCw className="w-3.5 h-3.5" />
          Switch to {view === 'front' ? 'Back' : 'Front'} View
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* SVG Body Canvas */}
        <div className="md:col-span-5 flex flex-col items-center bg-gradient-to-b from-violet-50/70 to-white rounded-2xl border border-violet-100 p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-600 mb-2">
            {view === 'front' ? 'Anterior (Front) View' : 'Posterior (Back) View'}
          </span>

          <svg viewBox="0 0 200 340" className="w-52 h-80 select-none" role="img" aria-label={`Interactive human body ${view} view`}>
            {/* Silhouette */}
            <g fill="#ede9fe" stroke="#c4b5fd" strokeWidth="1.5">
              <circle cx="100" cy="36" r="21" />
              <rect x="92" y="56" width="16" height="12" rx="4" />
              <path d="M68 68 Q100 62 132 68 L128 184 Q100 190 72 184 Z" />
              <rect x="42" y="70" width="20" height="94" rx="10" />
              <rect x="138" y="70" width="20" height="94" rx="10" />
              <rect x="74" y="188" width="22" height="130" rx="11" />
              <rect x="104" y="188" width="22" height="130" rx="11" />
            </g>

            {/* Interactive regions */}
            {visibleZones.map((zone) => {
              const isSelected = activeRegion.id === zone.id;
              const fill = isSelected ? 'rgba(124, 58, 237, 0.36)' : 'rgba(139, 92, 246, 0.08)';
              const stroke = isSelected ? '#6d28d9' : 'rgba(139, 92, 246, 0.35)';

              if (zone.shape === 'circle') {
                return (
                  <motion.circle
                    key={zone.id}
                    {...(zone.props as { cx: number; cy: number; r: number })}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 2.5 : 1.2}
                    className="cursor-pointer focus:outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={zone.label}
                    onClick={() => onSelectRegion(BODY_REGIONS[zone.id])}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelectRegion(BODY_REGIONS[zone.id]);
                    }}
                    animate={
                      isSelected && !prefersReducedMotion
                        ? { scale: [1, 1.07, 1], opacity: [0.85, 1, 0.85] }
                        : undefined
                    }
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                );
              }
              return (
                <motion.rect
                  key={zone.id}
                  {...(zone.props as { x: number; y: number; width: number; height: number; rx: number })}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.5 : 1.2}
                  className="cursor-pointer focus:outline-none"
                  tabIndex={0}
                  role="button"
                  aria-label={zone.label}
                  onClick={() => onSelectRegion(BODY_REGIONS[zone.id])}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSelectRegion(BODY_REGIONS[zone.id]);
                  }}
                  animate={
                    isSelected && !prefersReducedMotion
                      ? { opacity: [0.75, 1, 0.75] }
                      : undefined
                  }
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
              );
            })}
          </svg>
        </div>

        {/* Region Details */}
        <div className="md:col-span-7 space-y-4">
          <div className="p-4 rounded-xl bg-violet-50/70 border border-violet-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-violet-950">{activeRegion.name}</h3>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white text-violet-700 border border-violet-200">
                Educational View
              </span>
            </div>

            <div className="mt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Nearby Anatomical Structures</h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {activeRegion.structures.map((s) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-white text-xs text-slate-700 border border-violet-100">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Common Possible Causes</h4>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-700 list-disc list-inside">
                {activeRegion.possibleCauses.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Warning Signs Requiring Immediate Care
              </div>
              <ul className="mt-1 space-y-0.5 text-xs text-rose-900 list-disc list-inside">
                {activeRegion.redFlags.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-violet-500" />
              Non-diagnostic educational reference.
            </p>
            <button
              type="button"
              onClick={() => onSendRegionToChat(activeRegion)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition"
            >
              Discuss {activeRegion.name} in Chat
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
