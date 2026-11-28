import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FlaskConical,
  Heart,
  Loader2,
  Pill,
  Plus,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { MEDICATION_INTERACTIONS } from '../data/medicalKnowledge';
import { processMedicalReportFile, validateReportFile } from '../services/reportParser';
import type { FamilyProfile, LabMetric, MedicalReport, PharmacyGuidanceOrder } from '../types/health';

interface ReportsAndMedsPanelProps {
  profile: FamilyProfile;
  reports: MedicalReport[];
  pharmacyOrders?: PharmacyGuidanceOrder[];
  onCollectOrder?: (orderId: string) => void;
  onAddReport: (report: MedicalReport) => void;
  onDiscussReportInChat: (report: MedicalReport) => void;
}

export function ReportsAndMedsPanel({
  profile,
  reports,
  pharmacyOrders = [],
  onCollectOrder,
  onAddReport,
  onDiscussReportInChat,
}: ReportsAndMedsPanelProps) {
  const [uploading, setUploading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<LabMetric | null>(null);
  const [extraMeds, setExtraMeds] = useState<string[]>([]);
  const [medInput, setMedInput] = useState('');
  const [justCollectedName, setJustCollectedName] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationError = validateReportFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setUploading(true);
    setOcrProgress(0);

    try {
      const report = await processMedicalReportFile(file, profile.id, (pct) => setOcrProgress(pct));
      onAddReport(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract text from this file.');
    } finally {
      setUploading(false);
      setOcrProgress(0);
    }
  };

  const allMedications = useMemo(() => {
    const set = new Set<string>();
    profile.medications.forEach((m) => set.add(m.trim()));
    reports.forEach((r) => r.extractedMedications.forEach((m) => set.add(m.trim())));
    extraMeds.forEach((m) => set.add(m.trim()));
    return Array.from(set).filter(Boolean);
  }, [profile.medications, reports, extraMeds]);

  const detectedInteractions = useMemo(() => {
    const lowerMeds = allMedications.map((m) => m.toLowerCase());
    return MEDICATION_INTERACTIONS.filter((item) => {
      const [a, b] = item.pair;
      return lowerMeds.some((m) => m.includes(a)) && lowerMeds.some((m) => m.includes(b));
    });
  }, [allMedications]);

  // Historical comparison across reports
  const metricTrends = useMemo(() => {
    if (reports.length < 2) return [];
    const sorted = [...reports].sort((a, b) => a.reportDate.localeCompare(b.reportDate));
    const latest = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    const trends: { name: string; prev: string; curr: string; delta: number; unit: string }[] = [];

    for (const currM of latest.metrics) {
      const prevM = previous.metrics.find((m) => m.name === currM.name);
      if (prevM && currM.numericValue !== undefined && prevM.numericValue !== undefined) {
        trends.push({
          name: currM.name,
          prev: prevM.value,
          curr: currM.value,
          delta: Number((currM.numericValue - prevM.numericValue).toFixed(2)),
          unit: currM.unit,
        });
      }
    }
    return trends;
  }, [reports]);

  const addMedToCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = medInput.trim();
    if (!cleaned) return;
    setExtraMeds((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setMedInput('');
  };

  return (
    <div className="space-y-5">
      {/* Clinic-to-Pharmacy Guidance Report Counter */}
      {pharmacyOrders.length > 0 && (
        <div className="bg-gradient-to-br from-emerald-50 to-white rounded-2xl border-2 border-emerald-200 shadow-sm p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">Pharmacy Counter — Clinic Guidance Reports</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
              {pharmacyOrders.filter((o) => o.status === 'ready').length} Ready
            </span>
          </div>

          <div className="space-y-3">
            {justCollectedName && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-violet-600 text-white shadow-md flex items-center gap-3.5"
              >
                <motion.div
                  animate={prefersReducedMotion ? undefined : { scale: [1, 1.18, 1], rotate: [0, 8, -8, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0"
                >
                  <Heart className="w-6 h-6 text-white fill-white/80" />
                </motion.div>
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-extrabold">
                    <Sparkles className="w-4 h-4" />
                    Medicines Received — Wishing You a Speedy Recovery, {profile.name}!
                  </div>
                  <p className="text-xs text-white/90 mt-0.5">
                    Take it easy, stay hydrated, and rest well. Small steps every day help you heal faster!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJustCollectedName(null)}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30"
                >
                  OK
                </button>
              </motion.div>
            )}
            {pharmacyOrders.map((order) => (
              <div key={order.id} className="p-4 rounded-xl bg-white border border-emerald-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-900">{order.symptomsSummary}</span>
                    <p className="text-[11px] text-slate-500">
                      Issued: {new Date(order.createdAt).toLocaleString()} • Urgency: {order.urgency}
                    </p>
                  </div>
                  {order.status === 'collected' ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Received at Pharmacy
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onCollectOrder?.(order.id);
                        setJustCollectedName(order.symptomsSummary);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Receive Medicines at Counter
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 text-xs">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[11px] text-emerald-800">{item.genericClass} — {item.purpose}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.note}</div>
                    </div>
                  ))}
                </div>

                <p className="text-[10px] font-semibold text-violet-900 bg-violet-50 border border-violet-200 rounded-lg p-2">
                  AI-GENERATED HEALTH GUIDANCE — NOT A VALID MEDICAL PRESCRIPTION. Confirm all medicines and treatment decisions with a registered medical practitioner.
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload Card */}
      <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Medical Report Intelligence</h2>
            <p className="text-xs text-slate-500">
              Upload PDF, JPG, or PNG lab reports or prescriptions (max 10 MB). Processed locally in your browser.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold cursor-pointer shadow-sm transition">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>{uploading ? (ocrProgress > 0 ? `OCR ${ocrProgress}%...` : 'Extracting...') : 'Upload Report'}</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="sr-only"
              disabled={uploading}
              onChange={handleFileChange}
            />
          </label>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {reports.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-violet-200 bg-violet-50/40">
            <FileText className="w-8 h-8 text-violet-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No medical reports uploaded for {profile.name} yet.</p>
            <p className="text-xs text-slate-500 mt-1">
              Upload a blood test PDF or prescription photo to highlight abnormal values and explain results.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((rep) => (
              <div key={rep.id} className="rounded-xl border border-violet-100 bg-violet-50/30 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{rep.fileName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-100 text-violet-800">
                        {rep.fileType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">Report Date: {rep.reportDate}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDiscussReportInChat(rep)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-violet-50 text-violet-700 border border-violet-200 text-xs font-semibold transition"
                  >
                    Discuss in Chat
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-700">{rep.summary}</p>

                {rep.metrics.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                      Tap any result for &ldquo;Explain My Report&rdquo;
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {rep.metrics.map((m) => {
                        const isAbnormal = m.status === 'high' || m.status === 'low';
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMetric(m)}
                            className={`text-left p-3 rounded-xl border transition ${
                              isAbnormal
                                ? 'bg-rose-50/80 border-rose-200 hover:border-rose-300'
                                : 'bg-white border-violet-100 hover:border-violet-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-800 truncate">{m.name}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  m.status === 'high'
                                    ? 'bg-rose-200 text-rose-900'
                                    : m.status === 'low'
                                    ? 'bg-amber-200 text-amber-900'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {m.status}
                              </span>
                            </div>
                            <div className="mt-1 text-base font-bold text-slate-900">
                              {m.value} <span className="text-xs font-normal text-slate-500">{m.unit}</span>
                            </div>
                            <div className="text-[11px] text-slate-500">Ref: {m.referenceRange}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Explain My Report Drawer/Card */}
        {selectedMetric && (
          <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-violet-50 to-fuchsia-50 border border-violet-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-violet-700" />
                <div>
                  <h3 className="text-sm font-bold text-violet-950">Explain My Report: {selectedMetric.name}</h3>
                  <p className="text-xs text-violet-700">
                    Your value: <strong>{selectedMetric.value} {selectedMetric.unit}</strong> (Typical range: {selectedMetric.referenceRange})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMetric(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-700">{selectedMetric.explanation}</p>
          </div>
        )}

        {/* Historical Comparison */}
        {metricTrends.length > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Comparison With Previous Report
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {metricTrends.map((t) => (
                <div key={t.name} className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-slate-200 text-xs">
                  <span className="font-medium text-slate-800">{t.name}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">{t.prev} → {t.curr} {t.unit}</span>
                    {t.delta > 0 ? (
                      <TrendingUp className="w-3.5 h-3.5 text-rose-600" />
                    ) : t.delta < 0 ? (
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Medication Safety Checker */}
      <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-1">
          <Pill className="w-5 h-5 text-violet-600" />
          <h2 className="text-lg font-bold text-slate-900">Medication Safety Checker</h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Checks reported &amp; extracted medications for known interactions. Never stop or change prescribed medicines without consulting your doctor.
        </p>

        <form onSubmit={addMedToCheck} className="flex gap-2 mb-4">
          <input
            type="text"
            value={medInput}
            onChange={(e) => setMedInput(e.target.value)}
            placeholder="Add a medicine name to check (e.g., Ibuprofen, Warfarin, Metformin)..."
            className="flex-1 px-3 py-2 rounded-xl border border-violet-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-800 text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {allMedications.length === 0 ? (
            <span className="text-xs text-slate-500">No active medications listed for {profile.name}.</span>
          ) : (
            allMedications.map((m) => (
              <span key={m} className="px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-xs font-medium text-violet-900">
                {m}
              </span>
            ))
          )}
        </div>

        {detectedInteractions.length > 0 ? (
          <div className="space-y-2.5">
            {detectedInteractions.map((inter, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                  {inter.severity} Interaction Flag: {inter.pair[0].toUpperCase()} + {inter.pair[1].toUpperCase()}
                </div>
                <p className="mt-1 text-xs text-amber-900">{inter.summary}</p>
                <p className="mt-1 text-xs font-semibold text-amber-950">{inter.action}</p>
              </div>
            ))}
          </div>
        ) : allMedications.length >= 2 ? (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            No major interactions found in our preliminary reference list. Always confirm full compatibility with a pharmacist or physician.
          </div>
        ) : null}

        <p className="mt-4 text-[11px] font-semibold text-violet-900 bg-violet-50 border border-violet-200 rounded-lg p-2.5">
          AI-GENERATED HEALTH GUIDANCE — NOT A VALID MEDICAL PRESCRIPTION. Confirm all medicines and treatment decisions with a registered medical practitioner.
        </p>
      </div>
    </div>
  );
}
