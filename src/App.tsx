import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Droplets,
  FileDown,
  HeartHandshake,
  Languages,
  Mic,
  MicOff,
  Paperclip,
  Pill,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BodyMapPanel } from './components/BodyMapPanel';
import {
  CareVille3DWorld,
  type InteractiveActionId,
  type WorldSceneMode,
} from './components/CareVille3DWorld';
import { EmergencyModal } from './components/EmergencyModal';
import { FormattedMessage } from './components/FormattedMessage';
import { NearbyHelpPanel } from './components/NearbyHelpPanel';
import { ProfileModal } from './components/ProfileModal';
import { ReportsAndMedsPanel } from './components/ReportsAndMedsPanel';
import { VirtualDoctor } from './components/VirtualDoctor';
import { VitalsAndTimelinePanel } from './components/VitalsAndTimelinePanel';
import { LANGUAGE_LABELS, SPEECH_LOCALES, UI_TEXT } from './data/i18n';
import type { BodyRegionInfo } from './data/medicalKnowledge';
import { type AiConfigStatus, fetchAiConfig, streamClinicalChat } from './services/aiService';
import { exportConsultationPdf } from './services/pdfExport';
import type {
  ChatMessage,
  Consultation,
  DoctorState,
  FamilyProfile,
  LanguageCode,
  MedicalReport,
  PharmacyGuidanceOrder,
  UrgencyLevel,
  VitalsReading,
} from './types/health';

const DEFAULT_PROFILE: FamilyProfile = {
  id: 'prof-self',
  name: 'Alex',
  relation: 'Primary',
  age: '28',
  sex: 'Prefer not to say',
  conditions: [],
  allergies: [],
  medications: [],
  consentGiven: true,
};

interface WellnessTask {
  id: string;
  title: string;
  subtitle: string;
  done: boolean;
}

const DEFAULT_TASKS: WellnessTask[] = [
  { id: 't-water', title: 'Take a water break', subtitle: 'Visit the town fountain', done: false },
  { id: 't-pause', title: 'Take a mindful pause', subtitle: 'Rest on the park bench', done: false },
  { id: 't-vitals', title: 'Check in on your vitals', subtitle: 'Visit Home to log readings', done: false },
];

type ActiveDrawer = 'chat' | 'bodymap' | 'reports' | 'nearby' | 'home' | null;

function createNewConsultation(profileId: string, language: LanguageCode): Consultation {
  const greeting =
    language === 'hi'
      ? 'नमस्ते! मैं **Dr. Nova (DocChat AI)** हूँ, आपका 24/7 AI स्वास्थ्य साथी *(मैं एक AI सहायक हूँ, मानव डॉक्टर नहीं)*। आज आप कैसा महसूस कर रहे हैं?'
      : language === 'pa'
      ? 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ **Dr. Nova (DocChat AI)** ਹਾਂ, ਤੁਹਾਡਾ 24/7 AI ਸਿਹਤ ਸਾਥੀ *(ਮੈਂ ਇੱਕ AI ਸਹਾਇਕ ਹਾਂ, ਮਨੁੱਖੀ ਡਾਕਟਰ ਨਹੀਂ)*। ਅੱਜ ਤੁਸੀਂ ਕਿਵੇਂ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ?'
      : "Hello! I'm **Dr. Nova**, your friendly AI health guide *(I am an AI assistant, not a human doctor)*. How are you feeling today? Tell me your symptoms or use the **Body Map** to point where it hurts.";

  return {
    id: `cons-${Date.now()}`,
    profileId,
    title: 'New Consultation',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    urgency: 'Mild',
    messages: [
      {
        id: `msg-welcome-${Date.now()}`,
        role: 'assistant',
        content: greeting,
        timestamp: new Date().toISOString(),
      },
    ],
    symptomLogs: [],
  };
}

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [language, setLanguage] = useState<LanguageCode>(() => loadStorage('docchat_lang', 'en'));
  const [profiles, setProfiles] = useState<FamilyProfile[]>(() => loadStorage('docchat_profiles', [DEFAULT_PROFILE]));
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    loadStorage('docchat_active_profile', DEFAULT_PROFILE.id)
  );
  const [consultations, setConsultations] = useState<Consultation[]>(() =>
    loadStorage('docchat_consultations', [createNewConsultation(DEFAULT_PROFILE.id, 'en')])
  );
  const [activeConsultId, setActiveConsultId] = useState<string>(() => loadStorage('docchat_active_consult', ''));
  const [reports, setReports] = useState<MedicalReport[]>(() => loadStorage('docchat_reports', []));
  const [vitals, setVitals] = useState<VitalsReading[]>(() => loadStorage('docchat_vitals', []));
  const [pharmacyOrders, setPharmacyOrders] = useState<PharmacyGuidanceOrder[]>(() =>
    loadStorage('docchat_pharmacy_orders', [])
  );
  const [dailyTasks, setDailyTasks] = useState<WellnessTask[]>(() => loadStorage('docchat_tasks', DEFAULT_TASKS));

  const [sceneMode, setSceneMode] = useState<WorldSceneMode>('town');
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);

  const [input, setInput] = useState('');
  const [doctorState, setDoctorState] = useState<DoctorState>('idle');
  const [isStreaming, setIsStreaming] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiConfigStatus>({
    liveAiAvailable: false,
    provider: 'mock',
    model: 'clinical-mock-v1',
  });
  const [selectedRegionId, setSelectedRegionId] = useState<string | undefined>();

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const t = UI_TEXT[language];
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || DEFAULT_PROFILE;

  const profileConsultations = useMemo(
    () => consultations.filter((c) => c.profileId === activeProfile.id),
    [consultations, activeProfile.id]
  );

  const activeConsultation = useMemo(
    () => profileConsultations.find((c) => c.id === activeConsultId) || profileConsultations[0],
    [profileConsultations, activeConsultId]
  );

  const profileReports = useMemo(
    () => reports.filter((r) => r.profileId === activeProfile.id),
    [reports, activeProfile.id]
  );

  const profileVitals = useMemo(
    () => vitals.filter((v) => v.profileId === activeProfile.id),
    [vitals, activeProfile.id]
  );

  useEffect(() => {
    localStorage.setItem('docchat_lang', JSON.stringify(language));
    localStorage.setItem('docchat_profiles', JSON.stringify(profiles));
    localStorage.setItem('docchat_active_profile', JSON.stringify(activeProfileId));
    localStorage.setItem('docchat_consultations', JSON.stringify(consultations));
    localStorage.setItem('docchat_active_consult', JSON.stringify(activeConsultId));
    localStorage.setItem('docchat_reports', JSON.stringify(reports));
    localStorage.setItem('docchat_vitals', JSON.stringify(vitals));
    localStorage.setItem('docchat_pharmacy_orders', JSON.stringify(pharmacyOrders));
    localStorage.setItem('docchat_tasks', JSON.stringify(dailyTasks));
  }, [language, profiles, activeProfileId, consultations, activeConsultId, reports, vitals, pharmacyOrders, dailyTasks]);

  useEffect(() => {
    fetchAiConfig().then(setAiConfig);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConsultation?.messages.length, isStreaming, activeDrawer]);

  const stopSpeech = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (doctorState === 'speaking') setDoctorState('idle');
  };

  const speakText = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    stopSpeech();
    const clean = text.replace(/[#*`>_]/g, '').slice(0, 800);
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = SPEECH_LOCALES[language];
    utterance.onstart = () => setDoctorState('speaking');
    utterance.onend = () => setDoctorState('idle');
    utterance.onerror = () => setDoctorState('idle');
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (overrideText?: string, regionName?: string) => {
    const content = (overrideText ?? input).trim();
    if (!content || isStreaming || !activeConsultation) return;

    stopSpeech();
    if (!overrideText) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
      bodyRegion: regionName,
    };

    const assistantMsgId = `a-${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    };

    const updatedMessages = [...activeConsultation.messages, userMsg];
    const newTitle =
      activeConsultation.title === 'New Consultation'
        ? content.slice(0, 38) + (content.length > 38 ? '...' : '')
        : activeConsultation.title;

    setConsultations((prev) =>
      prev.map((c) =>
        c.id === activeConsultation.id
          ? {
              ...c,
              title: newTitle,
              bodyRegion: regionName || c.bodyRegion,
              updatedAt: new Date().toISOString(),
              messages: [...updatedMessages, placeholderAssistant],
            }
          : c
      )
    );

    setIsStreaming(true);
    setDoctorState('thinking');
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    const reportsSummary = profileReports
      .slice(0, 3)
      .map((r) => `${r.fileName} (${r.reportDate}): ${r.summary}`)
      .join(' | ');

    await streamClinicalChat({
      messages: updatedMessages,
      language,
      profile: activeProfile,
      vitals: profileVitals[0],
      reportsSummary,
      bodyRegion: regionName || activeConsultation.bodyRegion,
      signal: controller.signal,
      onToken: (token) => {
        accumulated += token;
        setDoctorState('speaking');
        setConsultations((prev) =>
          prev.map((c) =>
            c.id === activeConsultation.id
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: accumulated } : m
                  ),
                }
              : c
          )
        );
      },
      onComplete: ({ mode, urgency }) => {
        setIsStreaming(false);
        setConsultations((prev) =>
          prev.map((c) =>
            c.id === activeConsultation.id
              ? {
                  ...c,
                  urgency,
                  updatedAt: new Date().toISOString(),
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, mode, urgency } : m
                  ),
                }
              : c
          )
        );
        // Generate Pharmacy Guidance Report once an assessment is completed
        if (accumulated.includes('AI-GENERATED HEALTH GUIDANCE') || accumulated.includes('### 6.')) {
          setPharmacyOrders((prev) => {
            if (prev.some((o) => o.consultationId === activeConsultation.id)) return prev;
            const userText = updatedMessages.filter((m) => m.role === 'user').map((m) => m.content).join(' ');
            const items = [
              {
                name: 'Paracetamol (Generic / Jan Aushadhi)',
                genericClass: 'Analgesic / Antipyretic',
                purpose: 'Mild fever or discomfort relief',
                note: 'Confirm safe dose with a registered doctor/pharmacist; avoid if liver disease.',
              },
              {
                name: 'Oral Rehydration Salts (ORS)',
                genericClass: 'Electrolyte Hydration',
                purpose: 'Maintain hydration & recovery',
                note: 'Sip steadily if experiencing fever, fatigue, or stomach upset.',
              },
              ...( /throat|cough|cold|sinus/i.test(userText)
                ? [
                    {
                      name: 'Warm Saline Gargle / Soothing Lozenges',
                      genericClass: 'Supportive Home Care',
                      purpose: 'Sore throat comfort',
                      note: 'Use 2–3 times daily alongside steam inhalation.',
                    },
                  ]
                : []),
            ];
            return [
              {
                id: `ord-${Date.now()}`,
                profileId: activeProfile.id,
                consultationId: activeConsultation.id,
                createdAt: new Date().toISOString(),
                symptomsSummary: newTitle,
                urgency,
                items,
                status: 'ready',
              },
              ...prev,
            ];
          });
        }
        if (ttsEnabled && accumulated) speakText(accumulated);
        else setDoctorState('idle');
      },
      onError: () => {
        setIsStreaming(false);
        setDoctorState('idle');
      },
    });
  };

  const toggleVoiceInput = () => {
    stopSpeech();
    if (voiceListening && recognitionRef.current) {
      (recognitionRef.current as { stop: () => void }).stop();
      setVoiceListening(false);
      setDoctorState('idle');
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      alert('Voice recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognitionCtor() as {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };

    recognition.lang = SPEECH_LOCALES[language];
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        if (ttsEnabled) sendMessage(transcript);
      }
    };
    recognition.onerror = () => {
      setVoiceListening(false);
      setDoctorState('idle');
    };
    recognition.onend = () => {
      setVoiceListening(false);
      if (!isStreaming) setDoctorState('idle');
    };

    recognitionRef.current = recognition;
    setVoiceListening(true);
    setDoctorState('listening');
    recognition.start();
  };

  const handleWorldInteract = (action: InteractiveActionId) => {
    switch (action) {
      case 'enter_pharmacy':
        setSceneMode('pharmacy');
        setActiveDrawer(null);
        break;
      case 'enter_clinic':
        setSceneMode('clinic');
        setActiveDrawer(null);
        break;
      case 'enter_home':
        setActiveDrawer('home');
        break;
      case 'fountain_water':
        setDailyTasks((prev) => prev.map((tk) => (tk.id === 't-water' ? { ...tk, done: true } : tk)));
        break;
      case 'bench_rest':
        setDailyTasks((prev) => prev.map((tk) => (tk.id === 't-pause' ? { ...tk, done: true } : tk)));
        break;
      case 'room_meds':
      case 'room_reports':
        setActiveDrawer('reports');
        break;
      case 'room_nearby':
        setActiveDrawer('nearby');
        break;
      case 'room_chat':
        setActiveDrawer('chat');
        break;
      case 'room_bodymap':
        setActiveDrawer('bodymap');
        break;
      case 'exit_town':
        setSceneMode('town');
        setActiveDrawer(null);
        break;
      default:
        break;
    }
  };

  const handleNewConsultation = () => {
    const fresh = createNewConsultation(activeProfile.id, language);
    setConsultations((prev) => [fresh, ...prev]);
    setActiveConsultId(fresh.id);
    setActiveDrawer('chat');
  };

  const handleRegionSendToChat = (region: BodyRegionInfo) => {
    setSelectedRegionId(region.id);
    setActiveDrawer('chat');
    sendMessage(`I am experiencing discomfort in my ${region.name} region.`, region.name);
  };

  const handleDiscussReport = (report: MedicalReport) => {
    setSceneMode('clinic');
    setActiveDrawer('chat');
    sendMessage(
      `Please help me understand my uploaded report "${report.fileName}" (${report.reportDate}): ${report.summary}`
    );
  };

  const handleLogSymptom = (severity: number, status: 'improved' | 'unchanged' | 'worsened', note: string) => {
    if (!activeConsultation) return;
    setConsultations((prev) =>
      prev.map((c) =>
        c.id === activeConsultation.id
          ? {
              ...c,
              urgency: status === 'worsened' && c.urgency === 'Mild' ? 'Urgent' : c.urgency,
              symptomLogs: [...c.symptomLogs, { date: new Date().toISOString(), severity, status, note }],
            }
          : c
      )
    );
  };

  const handleEnableReminder = () => {
    if (!activeConsultation) return;
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setConsultations((prev) =>
      prev.map((c) =>
        c.id === activeConsultation.id ? { ...c, followUpReminderSet: true, followUpHours: 24 } : c
      )
    );
  };

  const urgencyBadge = (u: UrgencyLevel) => {
    const map: Record<UrgencyLevel, string> = {
      Emergency: 'bg-rose-100 text-rose-800 border-rose-300',
      Urgent: 'bg-amber-100 text-amber-900 border-amber-300',
      Routine: 'bg-sky-100 text-sky-800 border-sky-200',
      Mild: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    };
    return map[u];
  };

  const anyModalOpen = Boolean(activeDrawer || profileModalOpen || emergencyModalOpen);

  return (
    <div className="min-h-screen flex flex-col text-slate-800 bg-gradient-to-br from-[#f8f5ff] via-[#faf8ff] to-[#f2ecff]">
      {/* Clean Minimal Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-violet-100/80 px-4 sm:px-6 py-2.5">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-500 text-white flex items-center justify-center shadow-xs">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <span className="text-base font-extrabold text-violet-950 tracking-tight">careville</span>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-50 text-violet-700 border border-violet-100">
              <ShieldCheck className="w-3 h-3" />
              {aiConfig.liveAiAvailable ? `Live AI` : 'Mock Mode'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <Languages className="w-3.5 h-3.5 text-violet-600 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="pl-7 pr-2 py-1.5 rounded-xl border border-violet-200/80 bg-white text-xs font-semibold text-violet-900 focus:outline-none"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-violet-50 border border-violet-200/80 text-xs font-semibold text-slate-700 transition"
            >
              <User className="w-3.5 h-3.5 text-violet-600" />
              <span>{activeProfile.name}</span>
            </button>

            <button
              type="button"
              onClick={() => setEmergencyModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.emergencyBtn}</span>
              <span className="sm:hidden">112</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean 2-Column CareVille Layout */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 3D World Centerpiece */}
        <section className="xl:col-span-8 space-y-3.5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-violet-600">
                {sceneMode === 'town'
                  ? 'WELCOME TO YOUR WORLD'
                  : sceneMode === 'pharmacy'
                  ? 'INSIDE CAREVILLE PHARMACY'
                  : 'INSIDE CAREVILLE CLINIC'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {sceneMode === 'town'
                  ? 'Take a little stroll.'
                  : sceneMode === 'pharmacy'
                  ? 'Explore the Pharmacy.'
                  : 'Welcome to the Clinic.'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {sceneMode === 'town'
                  ? 'Visit the clinic, explore the pharmacy, drink from the fountain or relax at home.'
                  : 'Walk up to any station and press E (or click it) to use it.'}
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-violet-100 shadow-xs text-xs font-semibold text-slate-700">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              Calm day
            </div>
          </div>

          <CareVille3DWorld
            playerName={activeProfile.name}
            sceneMode={sceneMode}
            modalOpen={anyModalOpen}
            onInteract={handleWorldInteract}
            onExitRoom={() => {
              setSceneMode('town');
              setActiveDrawer(null);
            }}
          />
        </section>

        {/* Right: Clean Companion Sidebar */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="bg-white/95 rounded-3xl border border-violet-100 shadow-sm p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">YOUR COMPANION</span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Ready
              </span>
            </div>

            <VirtualDoctor state={doctorState} language={language} compact />

            <p className="text-xs text-slate-500 leading-relaxed">
              A calm place to ask questions, understand health information and plan your next step.
            </p>

            <button
              type="button"
              onClick={() => {
                setSceneMode('clinic');
                setActiveDrawer('chat');
              }}
              className="w-full inline-flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white text-sm font-semibold shadow-sm transition"
            >
              <span>Start a consultation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-white/95 rounded-3xl border border-violet-100 shadow-sm p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">Today in CareVille</h2>
            <div className="space-y-2">
              {dailyTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() =>
                    setDailyTasks((prev) =>
                      prev.map((tk) => (tk.id === task.id ? { ...tk, done: !tk.done } : tk))
                    )
                  }
                  className={`w-full text-left p-2.5 rounded-2xl border transition flex items-center justify-between gap-2.5 ${
                    task.done
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-violet-50/40 border-violet-100 hover:border-violet-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-white border border-violet-100 flex items-center justify-center">
                      {task.id === 't-water' ? (
                        <Droplets className="w-3.5 h-3.5 text-sky-500" />
                      ) : task.id === 't-vitals' ? (
                        <Activity className="w-3.5 h-3.5 text-violet-500" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                    </div>
                    <div>
                      <div className={`text-xs font-bold ${task.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {task.title}
                      </div>
                      <div className="text-[11px] text-slate-500">{task.subtitle}</div>
                    </div>
                  </div>
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${task.done ? 'text-emerald-600' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
          </div>

          <div className="bg-amber-50/80 rounded-3xl border border-amber-200/80 p-4 space-y-1">
            <div className="text-xs font-bold text-amber-950">Care comes first</div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              DocChat is an AI assistant, not a human doctor. For urgent symptoms, call <strong>112</strong> or visit an ER.
            </p>
          </div>
        </aside>
      </main>

      {/* Clean Slide-Over Station Drawer (keeps 3D room visible behind!) */}
      {activeDrawer && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="CareVille Station"
        >
          <div className="w-full max-w-3xl h-full bg-[#faf8ff] border-l border-violet-200 shadow-2xl flex flex-col">
            <div className="px-5 py-3.5 bg-white border-b border-violet-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">
                  {activeDrawer === 'chat'
                    ? 'Dr. Nova — AI Consultation'
                    : activeDrawer === 'bodymap'
                    ? 'Interactive Body Map'
                    : activeDrawer === 'reports'
                    ? 'Pharmacy — Reports & Med Safety'
                    : activeDrawer === 'nearby'
                    ? 'Nearby Pharmacies & Hospitals'
                    : 'Home — Vitals & Health Timeline'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {activeDrawer === 'chat' && activeConsultation && (
                <div className="flex flex-col bg-white rounded-2xl border border-violet-100 shadow-xs overflow-hidden h-full min-h-[75vh]">
                  <div className="p-3 border-b border-violet-100 bg-violet-50/40 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Select Consultation"
                        value={activeConsultation.id}
                        onChange={(e) => setActiveConsultId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl border border-violet-200 bg-white text-xs font-semibold max-w-[180px]"
                      >
                        {profileConsultations.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.urgency})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleNewConsultation}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-100 text-violet-900 text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        New
                      </button>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${urgencyBadge(activeConsultation.urgency)}`}>
                        {activeConsultation.urgency}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (ttsEnabled) stopSpeech();
                          setTtsEnabled((v) => !v);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border ${
                          ttsEnabled ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-700 border-violet-200'
                        }`}
                      >
                        {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                        Voice
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('bodymap')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-violet-200 text-violet-800 text-xs font-semibold"
                      >
                        <Accessibility className="w-3.5 h-3.5" />
                        Body Map
                      </button>
                      <button
                        type="button"
                        onClick={() => exportConsultationPdf(activeConsultation, activeProfile, profileReports)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-100 text-violet-900 text-xs font-semibold"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {activeConsultation.messages.map((m) => (
                      <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                            m.role === 'user'
                              ? 'bg-violet-600 text-white rounded-br-sm'
                              : 'bg-violet-50/70 border border-violet-100 text-slate-800 rounded-bl-sm'
                          }`}
                        >
                          {m.role === 'user' ? (
                            <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                          ) : (
                            <FormattedMessage content={m.content || (isStreaming ? 'Thinking...' : '')} />
                          )}
                        </div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Selective Quick-Option Chips for User Ease */}
                  {!isStreaming && (
                    <div className="px-4 py-2.5 border-t border-violet-100/80 bg-violet-50/40 flex flex-wrap items-center gap-1.5">
                      {(() => {
                        const lastAi = (activeConsultation.messages[activeConsultation.messages.length - 1]?.content || '').toLowerCase();
                        const hasOrder = pharmacyOrders.some((o) => o.consultationId === activeConsultation.id);
                        if (hasOrder) {
                          return (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSceneMode('pharmacy');
                                  setActiveDrawer('reports');
                                }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                              >
                                <Pill className="w-3.5 h-3.5" />
                                Saved! Share at Pharmacy Counter →
                              </button>
                              <button
                                type="button"
                                onClick={() => exportConsultationPdf(activeConsultation, activeProfile, profileReports)}
                                className="px-3 py-1.5 rounded-full bg-white hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold"
                              >
                                📄 Download PDF
                              </button>
                            </>
                          );
                        }
                        const opts =
                          activeConsultation.messages.length <= 1
                            ? [
                                '🤒 Sore throat & mild fever',
                                '🤕 Headache',
                                '🤢 Stomach discomfort',
                                '😴 Body ache & fatigue',
                              ]
                            : lastAi.includes('how long') || lastAi.includes('कब से') || lastAi.includes('ਕਦੋਂ ਤੋਂ')
                            ? ['⏱️ Started today', '📅 2–3 days', '🗓️ 4–7 days', '📆 Over a week']
                            : lastAi.includes('1–10') || lastAi.includes('1 to 10') || lastAi.includes('तीव्रता')
                            ? ['🟢 Mild (2/10)', '🟡 Moderate (5/10)', '🟠 High (7/10)', '🔴 Severe (9/10)']
                            : lastAi.includes('allerg') || lastAi.includes('fever') || lastAi.includes('एलर्जी')
                            ? [
                                '✅ No fever or allergies',
                                '🌡️ Mild fever, no allergies',
                                '⚠️ I have medicine allergies',
                              ]
                            : ['🏠 Home care tips', '🩺 When to see a doctor?'];
                        return opts.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => sendMessage(opt)}
                            className="px-3 py-1 rounded-full bg-white hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold transition shadow-2xs"
                          >
                            {opt}
                          </button>
                        ));
                      })()}
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('bodymap')}
                        className="px-2.5 py-1 rounded-full bg-violet-100 hover:bg-violet-200 text-violet-900 border border-violet-300 text-[11px] font-semibold transition"
                      >
                        📍 Point on Body Map
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendMessage();
                    }}
                    className="p-3 border-t border-violet-100 bg-white flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveDrawer('reports')}
                      className="p-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700"
                      title="Upload Report"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`p-2.5 rounded-xl ${
                        voiceListening ? 'bg-rose-600 text-white animate-pulse' : 'bg-violet-50 text-violet-700'
                      }`}
                      title="Voice Input"
                    >
                      {voiceListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={t.inputPlaceholder}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-violet-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={() => {
                          abortRef.current?.abort();
                          setIsStreaming(false);
                          setDoctorState('idle');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold inline-flex items-center gap-1"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                        Stop
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={!input.trim()}
                        className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        {t.send}
                      </button>
                    )}
                  </form>
                </div>
              )}

              {activeDrawer === 'bodymap' && (
                <BodyMapPanel
                  selectedRegionId={selectedRegionId}
                  onSelectRegion={(r) => setSelectedRegionId(r.id)}
                  onSendRegionToChat={handleRegionSendToChat}
                />
              )}

              {activeDrawer === 'reports' && (
                <ReportsAndMedsPanel
                  profile={activeProfile}
                  reports={profileReports}
                  pharmacyOrders={pharmacyOrders.filter((o) => o.profileId === activeProfile.id)}
                  onCollectOrder={(orderId) =>
                    setPharmacyOrders((prev) =>
                      prev.map((o) =>
                        o.id === orderId ? { ...o, status: 'collected', collectedAt: new Date().toISOString() } : o
                      )
                    )
                  }
                  onAddReport={(rep) => setReports((prev) => [rep, ...prev])}
                  onDiscussReportInChat={handleDiscussReport}
                />
              )}

              {activeDrawer === 'nearby' && <NearbyHelpPanel />}

              {activeDrawer === 'home' && (
                <VitalsAndTimelinePanel
                  profile={activeProfile}
                  vitals={profileVitals}
                  consultations={profileConsultations}
                  reports={profileReports}
                  activeConsultation={activeConsultation}
                  onAddVitals={(v) => {
                    setVitals((prev) => [v, ...prev]);
                    setDailyTasks((prev) => prev.map((tk) => (tk.id === 't-vitals' ? { ...tk, done: true } : tk)));
                  }}
                  onLogSymptomProgress={handleLogSymptom}
                  onEnableReminder={handleEnableReminder}
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        onSelectProfile={setActiveProfileId}
        onSaveProfile={(p) => setProfiles((prev) => [...prev, p])}
      />
      <EmergencyModal
        isOpen={emergencyModalOpen}
        onClose={() => setEmergencyModalOpen(false)}
        onOpenNearby={() => {
          setSceneMode('pharmacy');
          setActiveDrawer('nearby');
        }}
      />
    </div>
  );
}

export default App;
