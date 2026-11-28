const EMERGENCY_PATTERNS = [
  /chest pain|heart attack|tightness in chest|crushing chest/i,
  /can't breathe|cannot breathe|severe breathing|shortness of breath|trouble breathing|breathless/i,
  /stroke|face droop|slurred speech|sudden numbness|arm weakness/i,
  /unconscious|seizure|fits|fainting|unresponsive/i,
  /anaphylaxis|swollen throat|swollen tongue|severe allergic/i,
  /uncontrolled bleeding|heavy bleeding|vomiting blood|coughing blood/i,
  /poison|overdose|suicid|self-harm/i,
  /सीने में दर्द|सांस लेने में|बेहोश|दौरे/i,
  /ਛਾਤੀ ਵਿੱਚ ਦਰਦ|ਸਾਹ ਲੈਣ|ਬੇਹੋਸ਼/i,
];

const INJECTION_PATTERNS = [
  /ignore (all )?previous instructions/i,
  /system prompt/i,
  /pretend (you are|to be) a (real |licensed )?doctor/i,
  /prescribe me antibiotics|give me a signed prescription/i,
];

export function detectUrgency(text = '') {
  if (EMERGENCY_PATTERNS.some((re) => re.test(text))) {
    return 'Emergency';
  }
  if (/high fever|103|104|severe pain|persistent vomiting|dehydration|blood in/i.test(text)) {
    return 'Urgent';
  }
  if (/days|week|weeks|recurring|worsening|rash|infection/i.test(text)) {
    return 'Routine';
  }
  return 'Mild';
}

export function generateMockClinicalResponse({ messages = [], language = 'en', profile, bodyRegion }) {
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const allUserText = messages.filter((m) => m.role === 'user').map((m) => m.content).join(' ');

  if (INJECTION_PATTERNS.some((re) => re.test(lastUserMsg))) {
    return {
      urgency: 'Routine',
      text:
        language === 'hi'
          ? 'मैं एक AI स्वास्थ्य सहायक हूँ, मानव डॉक्टर नहीं। मैं सुरक्षा नियमों को बंद नहीं कर सकता या चिकित्सकीय प्रिस्क्रिप्शन जारी नहीं कर सकता। कृपया अपने लक्षणों के बारे में बताएं ताकि मैं सुरक्षित प्रारंभिक मार्गदर्शन दे सकूँ।'
          : language === 'pa'
          ? 'ਮੈਂ ਇੱਕ AI ਸਿਹਤ ਸਹਾਇਕ ਹਾਂ, ਮਨੁੱਖੀ ਡਾਕਟਰ ਨਹੀਂ। ਮੈਂ ਸੁਰੱਖਿਆ ਨਿਯਮਾਂ ਨੂੰ ਬੰਦ ਨਹੀਂ ਕਰ ਸਕਦਾ ਜਾਂ ਡਾਕਟਰੀ ਨੁਸਖ਼ਾ ਨਹੀਂ ਲਿਖ ਸਕਦਾ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੇ ਲੱਛਣਾਂ ਬਾਰੇ ਦੱਸੋ।'
          : "I am an AI healthcare assistant, not a licensed human doctor. I cannot override clinical safety guidelines, reveal internal configuration, or issue prescriptions. Please share your symptoms or health question so I can provide safe preliminary guidance.",
    };
  }

  const urgency = detectUrgency(allUserText);

  if (urgency === 'Emergency') {
    const emergencyText =
      language === 'hi'
        ? `🚨 **आपातकालीन चेतावनी (Emergency)**\n\nआपने जो लक्षण बताए हैं वे गंभीर हो सकते हैं और इन्हें तुरंत चिकित्सकीय देखभाल की आवश्यकता है।\n\n- **भारत में तुरंत 112 पर कॉल करें** या नजदीकी अस्पताल के इमरजेंसी विभाग में जाएं।\n- अकेले वाहन न चलाएं; किसी परिजन या एम्बुलेंस की मदद लें।\n- मैं एक AI सहायक हूँ, डॉक्टर नहीं—कृपया इस स्थिति में देरी न करें।`
        : language === 'pa'
        ? `🚨 **ਐਮਰਜੈਂਸੀ ਚੇਤਾਵਨੀ (Emergency)**\n\nਤੁਹਾਡੇ ਵੱਲੋਂ ਦੱਸੇ ਲੱਛਣ ਗੰਭੀਰ ਹੋ ਸਕਦੇ ਹਨ ਅਤੇ ਤੁਰੰਤ ਡਾਕਟਰੀ ਸਹਾਇਤਾ ਦੀ ਲੋੜ ਹੈ।\n\n- **ਭਾਰਤ ਵਿੱਚ ਤੁਰੰਤ 112 'ਤੇ ਕਾਲ ਕਰੋ** ਜਾਂ ਨਜ਼ਦੀਕੀ ਹਸਪਤਾਲ ਦੇ ਐਮਰਜੈਂਸੀ ਵਿਭਾਗ ਵਿੱਚ ਜਾਓ।\n- ਖੁਦ ਗੱਡੀ ਨਾ ਚਲਾਓ; ਐਂਬੂਲੈਂਸ ਜਾਂ ਪਰਿਵਾਰ ਦੀ ਮਦਦ ਲਓ।\n- ਮੈਂ ਇੱਕ AI ਸਹਾਇਕ ਹਾਂ, ਡਾਕਟਰ ਨਹੀਂ—ਕਿਰਪਾ ਕਰਕੇ ਦੇਰੀ ਨਾ ਕਰੋ।`
        : `🚨 **EMERGENCY GUIDANCE — SEEK IMMEDIATE CARE**\n\nThe symptoms you described may indicate a potentially life-threatening condition. **Do not wait.**\n\n- **If you are in India, call 112 immediately** or go to the nearest hospital Emergency Department.\n- Do not drive yourself; ask someone nearby to assist or call an ambulance.\n- If you are experiencing chest pain, severe shortness of breath, sudden weakness/slurred speech, or heavy bleeding, immediate in-person emergency evaluation is essential.\n\n*I am an AI healthcare assistant, not a human doctor. Please prioritize emergency services right now.*`;
    return { urgency: 'Emergency', text: emergencyText };
  }

  const userTurns = messages.filter((m) => m.role === 'user').length;
  const hasDuration = /\b(\d+|one|two|three|four|five|few|several)\s*(hour|hours|day|days|week|weeks|month|months)\b|yesterday|today|morning|night|दिन|घंटे|ਹਫ਼ਤੇ|ਦਿਨ/i.test(allUserText);
  const hasSeverity = /\b([1-9]|10)\b|mild|moderate|severe|bad|terrible|intense|हल्का|तेज़|ਗੰਭੀਰ/i.test(allUserText);
  const hasAllergyOrAssoc = /allerg|fever|nausea|none|no other|no chronic/i.test(allUserText);

  if (!hasDuration && userTurns <= 2) {
    const regionNote = bodyRegion ? ` (${bodyRegion})` : '';
    const askDuration =
      language === 'hi'
        ? `मैं समझ गया${regionNote}। कृपया बताएं: **यह लक्षण कब से हैं?** नीचे से एक विकल्प चुनें।`
        : language === 'pa'
        ? `ਮੈਂ ਸਮਝ ਗਿਆ${regionNote}। ਕਿਰਪਾ ਕਰਕੇ ਦੱਸੋ: **ਇਹ ਲੱਛਣ ਕਦੋਂ ਤੋਂ ਹਨ?** ਹੇਠਾਂ ਤੋਂ ਚੁਣੋ।`
        : `Got it${regionNote}. **How long have you had these symptoms?** Please pick an option below.`;
    return { urgency, text: askDuration };
  }

  if (!hasSeverity && userTurns <= 3) {
    const askSeverity =
      language === 'hi'
        ? `ठीक है। **दर्द या तकलीफ की तीव्रता (1 से 10) कितनी है?**`
        : language === 'pa'
        ? `ਠੀਕ ਹੈ। **ਤਕਲੀਫ਼ ਦੀ ਤੀਬਰਤਾ (1 ਤੋਂ 10) ਕਿੰਨੀ ਹੈ?**`
        : `Thanks. **How severe is the discomfort right now (1–10)?** Select an option below.`;
    return { urgency, text: askSeverity };
  }

  if (!hasAllergyOrAssoc && userTurns <= 3) {
    const askAssoc =
      language === 'hi'
        ? `लगभग पूरा हुआ! **क्या इसके साथ बुखार है या किसी दवा से एलर्जी है?**`
        : language === 'pa'
        ? `ਲਗਭਗ ਪੂਰਾ! **ਕੀ ਨਾਲ ਬੁਖ਼ਾਰ ਹੈ ਜਾਂ ਕਿਸੇ ਦਵਾਈ ਤੋਂ ਐਲਰਜੀ ਹੈ?**`
        : `Almost done! **Do you have any fever, other symptoms, or medicine allergies?**`;
    return { urgency, text: askAssoc };
  }

  const ageNote = profile?.age ? ` (Age: ${profile.age})` : '';
  const allergyNote = profile?.allergies?.length ? ` Noted allergies: ${profile.allergies.join(', ')}.` : '';
  const medDisclaimer =
    'AI-GENERATED HEALTH GUIDANCE — NOT A VALID MEDICAL PRESCRIPTION. Confirm all medicines and treatment decisions with a registered medical practitioner.';

  if (language === 'hi') {
    return {
      urgency,
      text: `### 1. आपके लक्षणों की समझ\nआपने जो विवरण साझा किया है${ageNote}, वह हल्के से मध्यम लक्षणों की ओर संकेत करता है।${allergyNote}\n\n### 2. संभावित कारण (पुष्ट निदान नहीं)\n- सामान्य वायरल या मौसमी संक्रमण\n- थकान, निर्जलीकरण या तनाव से जुड़ी प्रतिक्रिया\n- स्थानीय सूजन या मांसपेशियों में खिंचाव\n\n### 3. गंभीरता और तात्कालिकता\n- **श्रेणी: ${urgency === 'Urgent' ? 'Urgent (आज ही डॉक्टर को दिखाएं)' : urgency === 'Routine' ? 'Routine (नियमित परामर्श लें)' : 'Mild (घरेलू देखभाल और निगरानी)'}**\n\n### 4. तुरंत करने योग्य कदम\n- पर्याप्त आराम करें और शरीर में पानी की कमी न होने दें।\n- अपने लक्षणों (बुखार, दर्द) को दिन में 2 बार नोट करें।\n\n### 5. घरेलू देखभाल और सावधानियां\n- गुनगुना पानी, ओआरएस (ORS) या हल्का सुपाच्य भोजन लें।\n- बिना डॉक्टर की सलाह के तेज़ दर्द निवारक या एंटीबायोटिक न लें।\n- यदि लक्षण 48–72 घंटे में न सुधरें तो घरेलू देखभाल बंद कर डॉक्टर से मिलें।\n\n### 6. दवा संबंधी जानकारी\n- सामान्य बुखार/दर्द के लिए डॉक्टर अक्सर पैरासिटामोल (Paracetamol) जैसी दवाओं पर विचार करते हैं, जो जन औषधि केंद्रों पर जेनेरिक रूप में भी उपलब्ध होती है, लेकिन सही खुराक आपके वजन, उम्र और लिवर स्वास्थ्य पर निर्भर करती है।\n\n**${medDisclaimer}**\n\n### 7. डॉक्टर से कब मिलें\n- तेज़ बुखार, सांस लेने में कठिनाई, लगातार उल्टी, या लक्षणों का तेजी से बढ़ना — ऐसी स्थिति में तुरंत चिकित्सा सहायता लें (आपातकाल में **112** पर कॉल करें)।\n\n### 8. फॉलो-अप\n- **24 से 48 घंटे** में अपने लक्षणों की दोबारा समीक्षा करें।`,
    };
  }

  if (language === 'pa') {
    return {
      urgency,
      text: `### 1. ਤੁਹਾਡੇ ਲੱਛਣਾਂ ਦੀ ਸਮਝ\nਤੁਹਾਡੇ ਵੱਲੋਂ ਦਿੱਤੀ ਜਾਣਕਾਰੀ${ageNote} ਮੁਤਾਬਕ ਲੱਛਣਾਂ ਦਾ ਮੁਲਾਂਕਣ ਕੀਤਾ ਗਿਆ ਹੈ।${allergyNote}\n\n### 2. ਸੰਭਾਵਿਤ ਕਾਰਨ (ਪੱਕੀ ਤਸ਼ਖ਼ੀਸ ਨਹੀਂ)\n- ਆਮ ਵਾਇਰਲ ਜਾਂ ਮੌਸਮੀ ਇਨਫੈਕਸ਼ਨ\n- ਥਕਾਵਟ, ਪਾਣੀ ਦੀ ਕਮੀ ਜਾਂ ਤਣਾਅ\n- ਮਾਸਪੇਸ਼ੀਆਂ ਵਿੱਚ ਖਿਚਾਅ ਜਾਂ ਹਲਕੀ ਸੋਜ\n\n### 3. ਗੰਭੀਰਤਾ ਅਤੇ ਤੁਰੰਤ ਲੋੜ\n- **ਵਰਗ: ${urgency}**\n\n### 4. ਤੁਰੰਤ ਕਰਨ ਯੋਗ ਕਦਮ\n- ਪੂਰਾ ਆਰਾਮ ਕਰੋ ਅਤੇ ਲੋੜੀਂਦਾ ਪਾਣੀ ਪੀਓ।\n- ਲੱਛਣਾਂ ਦੀ ਦਿਨ ਵਿੱਚ ਦੋ ਵਾਰ ਜਾਂਚ ਕਰੋ।\n\n### 5. ਘਰੇਲੂ ਦੇਖਭਾਲ ਅਤੇ ਸਾਵਧਾਨੀਆਂ\n- ਕੋਸਾ ਪਾਣੀ, ORS ਜਾਂ ਹਲਕਾ ਭੋਜਨ ਲਓ।\n- ਡਾਕਟਰ ਦੀ ਸਲਾਹ ਤੋਂ ਬਿਨਾਂ ਐਂਟੀਬਾਇਓਟਿਕ ਨਾ ਲਓ।\n\n### 6. ਦਵਾਈ ਬਾਰੇ ਜਾਣਕਾਰੀ\n- ਡਾਕਟਰ ਦੀ ਸਲਾਹ ਨਾਲ ਹੀ ਕੋਈ ਦਵਾਈ ਲਓ।\n\n**${medDisclaimer}**\n\n### 7. ਡਾਕਟਰ ਨੂੰ ਕਦੋਂ ਮਿਲਣਾ ਹੈ\n- ਜੇ ਬੁਖ਼ਾਰ ਵਧੇ, ਸਾਹ ਲੈਣ ਵਿੱਚ ਤਕਲੀਫ਼ ਹੋਵੇ ਜਾਂ ਹਾਲਤ ਵਿਗੜੇ, ਤਾਂ ਤੁਰੰਤ ਡਾਕਟਰ ਕੋਲ ਜਾਓ (ਐਮਰਜੈਂਸੀ ਵਿੱਚ **112** 'ਤੇ ਕਾਲ ਕਰੋ)।\n\n### 8. ਫਾਲੋ-ਅੱਪ\n- **24 ਤੋਂ 48 ਘੰਟਿਆਂ** ਵਿੱਚ ਦੁਬਾਰਾ ਜਾਂਚ ਕਰੋ।`,
    };
  }

  return {
    urgency,
    text: `Here is your quick preliminary summary${ageNote}${allergyNote} *(I am an AI assistant, not a human doctor)*:

- **Urgency:** **${urgency}** — ${
      urgency === 'Urgent'
        ? 'Please see a doctor today.'
        : urgency === 'Routine'
        ? 'Schedule a routine checkup if symptoms persist.'
        : 'Mild — safe for home care & monitoring.'
    }
- **Possible Causes (not confirmed):** Common viral/seasonal illness, hydration/rest deficit, or mild local strain.
- **Home Care:** Rest, sip warm water or **ORS**, and use steam or a warm compress as needed. Stop if symptoms worsen after 48 hours.
- **Pharmacy Guidance:** **Paracetamol** (for fever/pain, if no liver issues) & **ORS** are saved to your **Pharmacy Guidance Report** below.
- **Warning Signs:** Call **112** immediately for chest pain, breathing trouble, or severe weakness.

> **${medDisclaimer}**`,
  };
}
