export type LanguageCode = 'en' | 'hi' | 'pa';

export type UrgencyLevel = 'Emergency' | 'Urgent' | 'Routine' | 'Mild';

export type DoctorState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface FamilyProfile {
  id: string;
  name: string;
  relation: string;
  age: string;
  sex: 'Female' | 'Male' | 'Other' | 'Prefer not to say';
  conditions: string[];
  allergies: string[];
  medications: string[];
  consentGiven: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: 'live' | 'mock';
  urgency?: UrgencyLevel;
  bodyRegion?: string;
}

export interface SymptomLogPoint {
  date: string;
  severity: number;
  status: 'improved' | 'unchanged' | 'worsened' | 'initial';
  note?: string;
}

export interface Consultation {
  id: string;
  profileId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  urgency: UrgencyLevel;
  messages: ChatMessage[];
  bodyRegion?: string;
  followUpHours?: number;
  followUpReminderSet?: boolean;
  symptomLogs: SymptomLogPoint[];
}

export interface LabMetric {
  id: string;
  name: string;
  value: string;
  numericValue?: number;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'high' | 'low' | 'unknown';
  explanation: string;
}

export interface MedicalReport {
  id: string;
  profileId: string;
  fileName: string;
  fileType: string;
  uploadedAt: string;
  reportDate: string;
  rawText: string;
  summary: string;
  metrics: LabMetric[];
  extractedMedications: string[];
  consultationId?: string;
}

export interface VitalsReading {
  id: string;
  profileId: string;
  timestamp: string;
  source: 'manual' | 'demo' | 'wearable';
  sourceLabel: string;
  heartRate?: number;
  spo2?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  temperatureC?: number;
  sleepHours?: number;
  steps?: number;
}

export interface NearbyPlace {
  id: string;
  name: string;
  type: 'hospital' | 'clinic' | 'pharmacy' | string;
  emergency: boolean;
  phone: string | null;
  openingHours: string | null;
  address: string | null;
  lat: number;
  lon: number;
  distanceKm: number;
}

export type ActiveWorkspaceTab =
  | 'chat'
  | 'bodymap'
  | 'reports'
  | 'vitals'
  | 'nearby';

export interface PharmacyGuidanceItem {
  name: string;
  genericClass: string;
  purpose: string;
  note: string;
}

export interface PharmacyGuidanceOrder {
  id: string;
  profileId: string;
  consultationId: string;
  createdAt: string;
  symptomsSummary: string;
  urgency: UrgencyLevel;
  items: PharmacyGuidanceItem[];
  status: 'ready' | 'collected';
  collectedAt?: string;
}
