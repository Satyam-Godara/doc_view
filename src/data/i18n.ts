import type { LanguageCode } from '../types/health';

export const SPEECH_LOCALES: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  pa: 'pa-IN',
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  pa: 'ਪੰਜਾਬੀ (Punjabi)',
};

export const UI_TEXT: Record<
  LanguageCode,
  {
    appTagline: string;
    emergencyBtn: string;
    aiDisclaimerShort: string;
    newConsult: string;
    consultHistory: string;
    medicalReports: string;
    navChat: string;
    navBodyMap: string;
    navReports: string;
    navVitals: string;
    navNearby: string;
    inputPlaceholder: string;
    send: string;
    listening: string;
    thinking: string;
    speaking: string;
    idle: string;
    voiceMode: string;
    exportPdf: string;
    showBodyMap: string;
    vitalsSummary: string;
    followUpTitle: string;
    medCheckerTitle: string;
    preventiveTitle: string;
  }
> = {
  en: {
    appTagline: 'AI Clinical Companion',
    emergencyBtn: 'Emergency 112',
    aiDisclaimerShort: 'AI Healthcare Assistant — Not a human doctor or valid prescription.',
    newConsult: 'New Consultation',
    consultHistory: 'Consultations',
    medicalReports: 'Medical Reports',
    navChat: 'Consultation',
    navBodyMap: 'Body Map',
    navReports: 'Reports & Meds',
    navVitals: 'Vitals & Timeline',
    navNearby: 'Nearby Help',
    inputPlaceholder: 'Describe your symptoms, duration, or ask a health question...',
    send: 'Send',
    listening: 'Listening to you...',
    thinking: 'Reviewing clinical context...',
    speaking: 'Speaking response...',
    idle: 'Ready to help 24/7',
    voiceMode: 'Voice Mode',
    exportPdf: 'Download PDF Summary',
    showBodyMap: 'Show Pain on Body Map',
    vitalsSummary: 'Vitals & Wearable',
    followUpTitle: 'Follow-Up & Symptom Tracker',
    medCheckerTitle: 'Medication Safety Checker',
    preventiveTitle: 'Preventive Companion',
  },
  hi: {
    appTagline: 'AI स्वास्थ्य साथी',
    emergencyBtn: 'आपातकाल 112',
    aiDisclaimerShort: 'AI स्वास्थ्य सहायक — मानव डॉक्टर या वैध प्रिस्क्रिप्शन नहीं।',
    newConsult: 'नया परामर्श',
    consultHistory: 'परामर्श इतिहास',
    medicalReports: 'मेडिकल रिपोर्ट',
    navChat: 'परामर्श',
    navBodyMap: 'बॉडी मैप',
    navReports: 'रिपोर्ट और दवाएं',
    navVitals: 'वाइटल्स और टाइमलाइन',
    navNearby: 'नजदीकी सहायता',
    inputPlaceholder: 'अपने लक्षण, अवधि या स्वास्थ्य प्रश्न लिखें...',
    send: 'भेजें',
    listening: 'सुन रहा हूँ...',
    thinking: 'चिकित्सीय जानकारी की समीक्षा...',
    speaking: 'उत्तर बोल रहा हूँ...',
    idle: '24/7 सहायता के लिए तैयार',
    voiceMode: 'वॉइस मोड',
    exportPdf: 'PDF सारांश डाउनलोड करें',
    showBodyMap: 'बॉडी मैप पर दर्द दिखाएं',
    vitalsSummary: 'वाइटल्स और वियरेबल',
    followUpTitle: 'फॉलो-अप और लक्षण ट्रैकर',
    medCheckerTitle: 'दवा सुरक्षा जांच',
    preventiveTitle: 'निवारक स्वास्थ्य सुझाव',
  },
  pa: {
    appTagline: 'AI ਸਿਹਤ ਸਾਥੀ',
    emergencyBtn: 'ਐਮਰਜੈਂਸੀ 112',
    aiDisclaimerShort: 'AI ਸਿਹਤ ਸਹਾਇਕ — ਮਨੁੱਖੀ ਡਾਕਟਰ ਜਾਂ ਨੁਸਖ਼ਾ ਨਹੀਂ।',
    newConsult: 'ਨਵਾਂ ਸਲਾਹ-ਮਸ਼ਵਰਾ',
    consultHistory: 'ਪਿਛਲੇ ਸਲਾਹ-ਮਸ਼ਵਰੇ',
    medicalReports: 'ਮੈਡੀਕਲ ਰਿਪੋਰਟਾਂ',
    navChat: 'ਸਲਾਹ-ਮਸ਼ਵਰਾ',
    navBodyMap: 'ਬਾਡੀ ਮੈਪ',
    navReports: 'ਰਿਪੋਰਟਾਂ ਅਤੇ ਦਵਾਈਆਂ',
    navVitals: 'ਵਾਈਟਲਜ਼ ਅਤੇ ਟਾਈਮਲਾਈਨ',
    navNearby: 'ਨਜ਼ਦੀਕੀ ਮਦਦ',
    inputPlaceholder: 'ਆਪਣੇ ਲੱਛਣ, ਸਮਾਂ ਜਾਂ ਸਿਹਤ ਸਵਾਲ ਲਿਖੋ...',
    send: 'ਭੇਜੋ',
    listening: 'ਸੁਣ ਰਿਹਾ ਹਾਂ...',
    thinking: 'ਸਿਹਤ ਜਾਣਕਾਰੀ ਦੀ ਜਾਂਚ...',
    speaking: 'ਜਵਾਬ ਬੋਲ ਰਿਹਾ ਹਾਂ...',
    idle: '24/7 ਮਦਦ ਲਈ ਤਿਆਰ',
    voiceMode: 'ਵੌਇਸ ਮੋਡ',
    exportPdf: 'PDF ਸਾਰ ਡਾਊਨਲੋਡ ਕਰੋ',
    showBodyMap: 'ਬਾਡੀ ਮੈਪ ਤੇ ਦਰਦ ਦਿਖਾਓ',
    vitalsSummary: 'ਵਾਈਟਲਜ਼ ਅਤੇ ਵੇਅਰੇਬਲ',
    followUpTitle: 'ਫਾਲੋ-ਅੱਪ ਅਤੇ ਲੱਛਣ ਟਰੈਕਰ',
    medCheckerTitle: 'ਦਵਾਈ ਸੁਰੱਖਿਆ ਜਾਂਚ',
    preventiveTitle: 'ਸਿਹਤ ਬਚਾਅ ਸੁਝਾਅ',
  },
};
