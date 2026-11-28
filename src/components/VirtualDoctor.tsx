import { motion, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { DoctorState, LanguageCode } from '../types/health';
import { UI_TEXT } from '../data/i18n';

interface VirtualDoctorProps {
  state: DoctorState;
  language: LanguageCode;
  compact?: boolean;
}

export function VirtualDoctor({ state, language, compact = false }: VirtualDoctorProps) {
  const prefersReducedMotion = useReducedMotion();
  const t = UI_TEXT[language];

  const stateLabel =
    state === 'listening'
      ? t.listening
      : state === 'thinking'
      ? t.thinking
      : state === 'speaking'
      ? t.speaking
      : t.idle;

  const badgeColor =
    state === 'listening'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : state === 'thinking'
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : state === 'speaking'
      ? 'bg-violet-100 text-violet-800 border-violet-300'
      : 'bg-white/90 text-violet-700 border-violet-200';

  const sizeClass = compact ? 'w-16 h-16' : 'w-24 h-24 sm:w-28 sm:h-28';

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex items-center justify-center shrink-0">
        {/* Ambient halo */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-gradient-to-tr from-violet-400/30 via-fuchsia-300/25 to-indigo-300/30 blur-md"
          animate={
            prefersReducedMotion
              ? undefined
              : state === 'speaking' || state === 'listening'
              ? { scale: [1, 1.16, 1], opacity: [0.65, 1, 0.65] }
              : { scale: [1, 1.05, 1], opacity: [0.4, 0.6, 0.4] }
          }
          transition={{ duration: state === 'speaking' ? 1.1 : 3, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Character SVG */}
        <motion.div
          className={`relative ${sizeClass} rounded-full bg-gradient-to-b from-violet-100 via-white to-purple-50 border-2 border-violet-200/90 shadow-md flex items-center justify-center overflow-hidden`}
          animate={
            prefersReducedMotion
              ? undefined
              : state === 'thinking'
              ? { y: [0, -3, 0], rotate: [0, -1.5, 1.5, 0] }
              : state === 'listening'
              ? { scale: [1, 1.03, 1] }
              : { y: [0, -2, 0] }
          }
          transition={{ duration: state === 'thinking' ? 1.8 : 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg viewBox="0 0 120 120" className="w-full h-full" role="img" aria-label="DocChat Virtual AI Doctor">
            {/* Soft background circle */}
            <circle cx="60" cy="60" r="58" fill="url(#docBg)" />
            <defs>
              <linearGradient id="docBg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f5f3ff" />
                <stop offset="100%" stopColor="#ede9fe" />
              </linearGradient>
            </defs>

            {/* White lab coat shoulders */}
            <path d="M22 118 C24 90, 40 84, 60 84 C80 84, 96 90, 98 118 Z" fill="#ffffff" stroke="#ddd6fe" strokeWidth="2" />
            {/* Lavender scrub collar */}
            <path d="M46 84 L60 102 L74 84 Z" fill="#8b5cf6" opacity="0.9" />
            {/* Stethoscope */}
            <path
              d="M41 88 C39 102, 46 110, 60 110 C74 110, 81 102, 79 88"
              fill="none"
              stroke="#6d28d9"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="60" cy="111" r="4.5" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.5" />

            {/* Neck */}
            <rect x="52" y="72" width="16" height="15" rx="6" fill="#fde2c8" />

            {/* Hair back */}
            <path d="M32 54 C30 30, 44 20, 60 20 C76 20, 90 30, 88 54 C88 62, 84 68, 80 70 L40 70 C36 68, 32 62, 32 54 Z" fill="#4c1d95" />

            {/* Head */}
            <ellipse cx="60" cy="52" rx="22" ry="24" fill="#fde2c8" />

            {/* Hair bangs */}
            <path d="M38 46 C40 28, 55 24, 66 26 C77 28, 82 36, 82 46 C75 37, 65 34, 54 37 C46 39, 41 42, 38 46 Z" fill="#5b21b6" />

            {/* Cheeks */}
            <circle cx="46" cy="57" r="3.5" fill="#f9a8d4" opacity="0.55" />
            <circle cx="74" cy="57" r="3.5" fill="#f9a8d4" opacity="0.55" />

            {/* Eyes with gentle blink */}
            <motion.g
              animate={prefersReducedMotion ? undefined : { scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.45, 0.48, 0.52, 1] }}
              style={{ transformOrigin: '60px 50px' }}
            >
              <circle cx="50" cy="50" r="3.1" fill="#1e1b4b" />
              <circle cx="70" cy="50" r="3.1" fill="#1e1b4b" />
              <circle cx="51" cy="49" r="1" fill="#ffffff" />
              <circle cx="71" cy="49" r="1" fill="#ffffff" />
            </motion.g>

            {/* Eyebrows */}
            <path d="M45 43 Q50 40 55 43" fill="none" stroke="#4c1d95" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M65 43 Q70 40 75 43" fill="none" stroke="#4c1d95" strokeWidth="1.8" strokeLinecap="round" />

            {/* Mouth based on state */}
            {state === 'speaking' ? (
              <motion.ellipse
                cx="60"
                cy="63"
                rx="5"
                ry="3.5"
                fill="#be185d"
                animate={prefersReducedMotion ? undefined : { ry: [2, 5, 2.5, 4.5, 2] }}
                transition={{ duration: 0.45, repeat: Infinity }}
              />
            ) : state === 'thinking' ? (
              <path d="M55 63 Q60 61 65 63" fill="none" stroke="#9d174d" strokeWidth="2.2" strokeLinecap="round" />
            ) : (
              <path d="M53 61 Q60 67 67 61" fill="none" stroke="#9d174d" strokeWidth="2.2" strokeLinecap="round" />
            )}
          </svg>
        </motion.div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">DocChat Assistant</h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-violet-100 text-violet-800 border border-violet-200">
            <Sparkles className="w-3 h-3" />
            AI Guide (Not a Doctor)
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeColor}`}>
            <span
              className={`w-2 h-2 rounded-full ${
                state === 'listening'
                  ? 'bg-emerald-500 animate-pulse'
                  : state === 'thinking'
                  ? 'bg-amber-500 animate-pulse'
                  : state === 'speaking'
                  ? 'bg-violet-600 animate-pulse'
                  : 'bg-violet-400'
              }`}
            />
            {stateLabel}
          </span>

          {(state === 'listening' || state === 'speaking') && !prefersReducedMotion && (
            <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
              {[0.5, 1, 0.7, 0.9, 0.4].map((h, i) => (
                <motion.span
                  key={i}
                  className="w-1 rounded-full bg-violet-500"
                  animate={{ height: ['25%', `${h * 100}%`, '30%'] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
