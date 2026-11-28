import { AlertOctagon, PhoneCall, X } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNearby: () => void;
}

export function EmergencyModal({ isOpen, onClose, onOpenNearby }: EmergencyModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-rose-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Emergency Assistance"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border-2 border-rose-300 shadow-2xl p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertOctagon className="w-6 h-6" />
            <h2 className="text-lg font-extrabold">Emergency Medical Assistance</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-rose-50" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-700">
          Do <strong>not</strong> wait for an AI consultation if anyone has:
        </p>
        <ul className="mt-2 space-y-1 text-xs text-slate-700 list-disc list-inside bg-rose-50 p-3 rounded-xl border border-rose-200">
          <li>Chest pain, pressure, or suspected heart attack</li>
          <li>Severe breathing difficulty or bluish lips</li>
          <li>Stroke signs (face droop, arm weakness, slurred speech)</li>
          <li>Unconsciousness, seizures, or severe allergic swelling</li>
          <li>Uncontrolled bleeding, poisoning, or overdose</li>
        </ul>

        <div className="mt-5 space-y-2.5">
          <a
            href="tel:112"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow transition"
          >
            <PhoneCall className="w-4 h-4" />
            Call 112 (India Emergency Services)
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNearby();
            }}
            className="w-full py-2.5 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 font-semibold text-sm transition"
          >
            Find Nearest Emergency Hospital
          </button>
        </div>
      </div>
    </div>
  );
}
