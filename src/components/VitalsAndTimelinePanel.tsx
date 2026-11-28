import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Bluetooth,
  Clock,
  Droplets,
  HeartPulse,
  Moon,
  PlusCircle,
  Thermometer,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Consultation, FamilyProfile, MedicalReport, VitalsReading } from '../types/health';

interface VitalsAndTimelinePanelProps {
  profile: FamilyProfile;
  vitals: VitalsReading[];
  consultations: Consultation[];
  reports: MedicalReport[];
  activeConsultation?: Consultation;
  onAddVitals: (reading: VitalsReading) => void;
  onLogSymptomProgress: (severity: number, status: 'improved' | 'unchanged' | 'worsened', note: string) => void;
  onEnableReminder: () => void;
}

export function VitalsAndTimelinePanel({
  profile,
  vitals,
  consultations,
  reports,
  activeConsultation,
  onAddVitals,
  onLogSymptomProgress,
  onEnableReminder,
}: VitalsAndTimelinePanelProps) {
  const [hr, setHr] = useState('76');
  const [spo2, setSpo2] = useState('98');
  const [bpSys, setBpSys] = useState('118');
  const [bpDia, setBpDia] = useState('78');
  const [temp, setTemp] = useState('36.8');
  const [sleep, setSleep] = useState('7.2');
  const [steps, setSteps] = useState('6400');

  const [severity, setSeverity] = useState(4);
  const [status, setStatus] = useState<'improved' | 'unchanged' | 'worsened'>('improved');
  const [note, setNote] = useState('');
  const [wearableStatus, setWearableStatus] = useState<string | null>(null);

  const latestVitals = vitals[0];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddVitals({
      id: `vit-${Date.now()}`,
      profileId: profile.id,
      timestamp: new Date().toISOString(),
      source: 'manual',
      sourceLabel: 'Manual Entry',
      heartRate: Number(hr) || undefined,
      spo2: Number(spo2) || undefined,
      bpSystolic: Number(bpSys) || undefined,
      bpDiastolic: Number(bpDia) || undefined,
      temperatureC: Number(temp) || undefined,
      sleepHours: Number(sleep) || undefined,
      steps: Number(steps) || undefined,
    });
  };

  const handleLoadDemoVitals = () => {
    onAddVitals({
      id: `vit-demo-${Date.now()}`,
      profileId: profile.id,
      timestamp: new Date().toISOString(),
      source: 'demo',
      sourceLabel: 'DEMO DATA MODE (Simulated Sample)',
      heartRate: 78,
      spo2: 98,
      bpSystolic: 120,
      bpDiastolic: 80,
      temperatureC: 37.0,
      sleepHours: 7.5,
      steps: 7120,
    });
  };

  const handleConnectWearable = async () => {
    const nav = navigator as Navigator & {
      bluetooth?: { requestDevice: (opts: unknown) => Promise<{ name?: string }> };
    };
    if (!nav.bluetooth) {
      setWearableStatus(
        'Web Bluetooth is not supported in this browser. Android Health Connect & Google Fit require a native companion bridge; use Manual Entry or Demo Data Mode below.'
      );
      return;
    }
    try {
      setWearableStatus('Requesting Bluetooth permission...');
      const device = await nav.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
      });
      setWearableStatus(`Connected to ${device.name || 'Heart Rate Wearable'} (consent granted).`);
    } catch {
      setWearableStatus('Wearable connection cancelled or no compatible Heart Rate device found.');
    }
  };

  const symptomData = (activeConsultation?.symptomLogs || []).map((s) => ({
    date: new Date(s.date).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    severity: s.severity,
    status: s.status,
  }));

  const timelineItems = [
    ...consultations.map((c) => ({
      id: c.id,
      date: c.updatedAt,
      kind: 'Consultation',
      title: c.title,
      detail: `Urgency: ${c.urgency} • ${c.messages.length} messages`,
    })),
    ...reports.map((r) => ({
      id: r.id,
      date: r.uploadedAt,
      kind: 'Report',
      title: r.fileName,
      detail: r.summary,
    })),
    ...vitals.slice(0, 5).map((v) => ({
      id: v.id,
      date: v.timestamp,
      kind: 'Vitals',
      title: `${v.sourceLabel}`,
      detail: `HR: ${v.heartRate ?? '—'} bpm • SpO2: ${v.spo2 ?? '—'}% • Temp: ${v.temperatureC ?? '—'}°C`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5">
      {/* Wearable & Vitals */}
      <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Vitals &amp; Wearable Integration</h2>
            <p className="text-xs text-slate-500">
              Smartwatch readings are not clinical confirmation. Always verify concerning readings with medical-grade devices.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConnectWearable}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold transition"
            >
              <Bluetooth className="w-3.5 h-3.5" />
              Connect Wearable
            </button>
            <button
              type="button"
              onClick={handleLoadDemoVitals}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition"
            >
              Load Demo-Data Sample
            </button>
          </div>
        </div>

        {wearableStatus && (
          <div className="mb-4 p-3 rounded-xl bg-violet-50 border border-violet-200 text-xs text-violet-900">
            {wearableStatus}
          </div>
        )}

        {latestVitals ? (
          <div className="mb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  latestVitals.source === 'demo'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                Source: {latestVitals.sourceLabel}
              </span>
              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(latestVitals.timestamp).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500" /> Heart Rate
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latestVitals.heartRate ?? '—'} bpm</div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-sky-500" /> SpO2
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latestVitals.spo2 ?? '—'}%</div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500">Blood Pressure</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {latestVitals.bpSystolic && latestVitals.bpDiastolic
                    ? `${latestVitals.bpSystolic}/${latestVitals.bpDiastolic}`
                    : '—'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-amber-500" /> Temp
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latestVitals.temperatureC ?? '—'} °C</div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Moon className="w-3.5 h-3.5 text-indigo-500" /> Sleep
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latestVitals.sleepHours ?? '—'} hrs</div>
              </div>
              <div className="p-3 rounded-xl bg-violet-50/70 border border-violet-100">
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-emerald-500" /> Activity
                </div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{latestVitals.steps ?? '—'} steps</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-4 p-4 rounded-xl border border-dashed border-violet-200 text-xs text-slate-500">
            No vitals recorded yet. Enter your measured vitals below or load a clearly labelled Demo-Data sample.
          </div>
        )}

        {/* Manual Vitals Form */}
        <form onSubmit={handleManualSubmit} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 items-end">
          <label className="text-xs text-slate-600">
            HR (bpm)
            <input type="number" value={hr} onChange={(e) => setHr(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            SpO2 (%)
            <input type="number" value={spo2} onChange={(e) => setSpo2(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            BP Sys
            <input type="number" value={bpSys} onChange={(e) => setBpSys(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            BP Dia
            <input type="number" value={bpDia} onChange={(e) => setBpDia(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            Temp (°C)
            <input type="number" step="0.1" value={temp} onChange={(e) => setTemp(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            Sleep (h)
            <input type="number" step="0.1" value={sleep} onChange={(e) => setSleep(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <label className="text-xs text-slate-600">
            Steps
            <input type="number" value={steps} onChange={(e) => setSteps(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-violet-200 text-sm" />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition"
          >
            <PlusCircle className="w-4 h-4" />
            Save Vitals
          </button>
        </form>
      </div>

      {/* Follow-Up & Symptom Progress Tracker */}
      <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Follow-Up &amp; Symptom Progress Tracker</h2>
            <p className="text-xs text-slate-500">
              Log how your symptoms are changing over time. Worsening trends trigger escalation guidance.
            </p>
          </div>
          <button
            type="button"
            onClick={onEnableReminder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-semibold transition"
          >
            <Bell className="w-3.5 h-3.5" />
            {activeConsultation?.followUpReminderSet ? 'Reminder Active (24h)' : 'Set 24h Follow-Up Reminder'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Current Symptom Severity: <span className="text-violet-700 font-bold">{severity}/10</span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="w-full accent-violet-600 mt-1"
              />
            </div>

            <div className="flex gap-2">
              {(['improved', 'unchanged', 'worsened'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize border transition ${
                    status === st
                      ? st === 'worsened'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-violet-600 text-white border-violet-600'
                      : 'bg-white text-slate-700 border-violet-200 hover:bg-violet-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {status === 'worsened' && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Because your symptoms have worsened, please arrange a prompt in-person medical evaluation (or call <strong>112</strong> if severe).
                </span>
              </div>
            )}

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g., fever down after rest)..."
              className="w-full px-3 py-2 rounded-xl border border-violet-200 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                onLogSymptomProgress(severity, status, note);
                setNote('');
              }}
              className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition"
            >
              Log Follow-Up Check-In
            </button>
          </div>

          <div className="lg:col-span-7 h-52 bg-violet-50/40 rounded-xl border border-violet-100 p-3">
            {symptomData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={symptomData}>
                  <defs>
                    <linearGradient id="sevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ede9fe" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Area type="monotone" dataKey="severity" stroke="#7c3aed" strokeWidth={2.5} fill="url(#sevGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Log your first symptom check-in to visualize severity progress over time.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personal Health Timeline */}
      <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-3">Personal Health Timeline ({profile.name})</h2>
        {timelineItems.length === 0 ? (
          <p className="text-xs text-slate-500">Your consultations, reports, and vitals will appear chronologically here.</p>
        ) : (
          <ol className="space-y-3 border-l-2 border-violet-200 pl-4">
            {timelineItems.slice(0, 12).map((item) => (
              <li key={item.id} className="relative">
                <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-violet-500 ring-4 ring-white" />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-violet-100 text-violet-800">
                    {item.kind}
                  </span>
                  <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                  <span className="text-[11px] text-slate-400">{new Date(item.date).toLocaleString()}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">{item.detail}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
