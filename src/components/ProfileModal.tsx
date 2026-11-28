import { useState } from 'react';
import { Plus, UserCheck, X } from 'lucide-react';
import type { FamilyProfile } from '../types/health';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: FamilyProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: FamilyProfile) => void;
}

export function ProfileModal({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  onSelectProfile,
  onSaveProfile,
}: ProfileModalProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Family Member');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<FamilyProfile['sex']>('Prefer not to say');
  const [conditions, setConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medications, setMedications] = useState('');
  const [consent, setConsent] = useState(false);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !consent) return;
    const newProfile: FamilyProfile = {
      id: `prof-${Date.now()}`,
      name: name.trim(),
      relation: relation.trim() || 'Family',
      age: age.trim(),
      sex,
      conditions: conditions.split(',').map((s) => s.trim()).filter(Boolean),
      allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean),
      medications: medications.split(',').map((s) => s.trim()).filter(Boolean),
      consentGiven: true,
    };
    onSaveProfile(newProfile);
    onSelectProfile(newProfile.id);
    setCreating(false);
    setName('');
    setAge('');
    setConditions('');
    setAllergies('');
    setMedications('');
    setConsent(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Family Health Profiles"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-violet-100 shadow-xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Family Health Profiles</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 mb-4">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectProfile(p.id);
                onClose();
              }}
              className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between ${
                p.id === activeProfileId
                  ? 'bg-violet-50 border-violet-400'
                  : 'bg-white border-slate-200 hover:border-violet-200'
              }`}
            >
              <div>
                <div className="font-semibold text-sm text-slate-900">
                  {p.name} <span className="text-xs font-normal text-slate-500">({p.relation})</span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Age: {p.age || '—'} • Allergies: {p.allergies.join(', ') || 'None'}
                </div>
              </div>
              {p.id === activeProfileId && <UserCheck className="w-4 h-4 text-violet-700" />}
            </button>
          ))}
        </div>

        {!creating ? (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Add Family Member Profile
          </button>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3 border-t border-violet-100 pt-4">
            <h3 className="text-sm font-bold text-slate-900">New Profile</h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Name / Label"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-violet-200 text-sm"
              />
              <input
                placeholder="Relation (e.g., Mother)"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="px-3 py-2 rounded-xl border border-violet-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Age (years)"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="px-3 py-2 rounded-xl border border-violet-200 text-sm"
              />
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as FamilyProfile['sex'])}
                className="px-3 py-2 rounded-xl border border-violet-200 text-sm bg-white"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
            <input
              placeholder="Existing conditions (comma-separated)"
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-violet-200 text-sm"
            />
            <input
              placeholder="Allergies (comma-separated)"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-violet-200 text-sm"
            />
            <input
              placeholder="Current medications (comma-separated)"
              value={medications}
              onChange={(e) => setMedications(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-violet-200 text-sm"
            />
            <label className="flex items-start gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-violet-600" />
              <span>
                I confirm I have permission to store this family member&apos;s preliminary health profile locally on this device.
              </span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!consent || !name.trim()}
                className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
