import type { ChatMessage, FamilyProfile, LanguageCode, UrgencyLevel, VitalsReading } from '../types/health';

export interface AiConfigStatus {
  liveAiAvailable: boolean;
  provider: string;
  model: string;
}

export async function fetchAiConfig(): Promise<AiConfigStatus> {
  try {
    const res = await fetch('/api/config');
    if (!res.ok) throw new Error('Config endpoint unavailable');
    return await res.json();
  } catch {
    return {
      liveAiAvailable: false,
      provider: 'client-fallback',
      model: 'clinical-mock-v1',
    };
  }
}

export interface StreamChatParams {
  messages: ChatMessage[];
  language: LanguageCode;
  profile?: FamilyProfile;
  vitals?: VitalsReading;
  reportsSummary?: string;
  bodyRegion?: string;
  forceMock?: boolean;
  signal?: AbortSignal;
  onToken: (token: string) => void;
  onComplete: (meta: { mode: 'live' | 'mock'; urgency: UrgencyLevel }) => void;
  onError: (err: Error) => void;
}

function clientSideFallbackResponse(messages: ChatMessage[], language: LanguageCode): {
  text: string;
  urgency: UrgencyLevel;
} {
  const allText = messages.filter((m) => m.role === 'user').map((m) => m.content).join(' ');
  const isEmergency =
    /chest pain|heart attack|can't breathe|shortness of breath|stroke|unconscious|seizure|bleeding|poison|overdose/i.test(
      allText
    );
  if (isEmergency) {
    return {
      urgency: 'Emergency',
      text:
        language === 'hi'
          ? '🚨 **आपातकाल:** कृपया तुरंत **112** पर कॉल करें या नजदीकी इमरजेंसी अस्पताल जाएं। (मैं एक AI सहायक हूँ, डॉक्टर नहीं।)'
          : '🚨 **EMERGENCY:** Please **call 112 (India)** or go to the nearest hospital Emergency Department immediately. *(I am an AI assistant, not a human doctor.)*',
    };
  }
  return {
    urgency: 'Mild',
    text: `Thank you for sharing your symptoms *(Offline Clinical Fallback Mode — backend proxy not connected)*. I am an AI healthcare assistant, not a human doctor.\n\n### 1. Understanding Your Symptoms\n- Please share how long this has lasted, severity (1–10), and any fever or allergies.\n\n### 2. General Guidance\n- Stay hydrated, rest well, and monitor symptoms closely. If symptoms worsen or do not improve in 48 hours, consult a registered medical practitioner.\n\n> **AI-GENERATED HEALTH GUIDANCE — NOT A VALID MEDICAL PRESCRIPTION. Confirm all medicines and treatment decisions with a registered medical practitioner.**`,
  };
}

export async function streamClinicalChat(params: StreamChatParams): Promise<void> {
  const {
    messages,
    language,
    profile,
    vitals,
    reportsSummary,
    bodyRegion,
    forceMock,
    signal,
    onToken,
    onComplete,
    onError,
  } = params;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        language,
        profile,
        vitals,
        reportsSummary,
        bodyRegion,
        forceMock,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Chat API error (${response.status})`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        try {
          const payload = JSON.parse(trimmed.slice(5).trim());
          if (payload.token) {
            onToken(payload.token);
          }
          if (payload.done) {
            onComplete({
              mode: payload.mode === 'live' ? 'live' : 'mock',
              urgency: payload.urgency || 'Mild',
            });
            return;
          }
        } catch {
          // Ignore incomplete chunk
        }
      }
    }
    onComplete({ mode: 'mock', urgency: 'Mild' });
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    // Graceful client-side fallback if Express proxy isn't running
    const fallback = clientSideFallbackResponse(messages, language);
    onToken(fallback.text);
    onComplete({ mode: 'mock', urgency: fallback.urgency });
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      onError(err);
    }
  }
}
