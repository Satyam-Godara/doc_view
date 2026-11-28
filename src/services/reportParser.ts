import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { createWorker } from 'tesseract.js';
import { LAB_EXPLANATIONS } from '../data/medicalKnowledge';
import type { LabMetric, MedicalReport } from '../types/health';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

export function validateReportFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const extOk = lower.endsWith('.pdf') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png');
  if (!ALLOWED_TYPES.includes(file.type) && !extOk) {
    return 'Unsupported file format. Please upload a PDF, JPG, or PNG file.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File is too large. Maximum allowed size is 10 MB.';
  }
  return null;
}

async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages: string[] = [];
  const limit = Math.min(pdf.numPages, 15);
  for (let i = 1; i <= limit; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
    pages.push(strings);
  }
  return pages.join('\n').trim();
}

async function extractTextFromImage(file: File, onProgress?: (pct: number) => void): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });
  try {
    const { data } = await worker.recognize(file);
    return (data.text || '').trim();
  } finally {
    await worker.terminate();
  }
}

const KNOWN_MEDS = [
  'paracetamol',
  'acetaminophen',
  'ibuprofen',
  'diclofenac',
  'aspirin',
  'metformin',
  'atorvastatin',
  'simvastatin',
  'amlodipine',
  'telmisartan',
  'losartan',
  'amoxicillin',
  'azithromycin',
  'ciprofloxacin',
  'pantoprazole',
  'omeprazole',
  'ondansetron',
  'cetirizine',
  'montelukast',
  'levothyroxine',
  'warfarin',
  'clopidogrel',
  'insulin',
];

export function parseClinicalMetrics(rawText: string): {
  metrics: LabMetric[];
  extractedMedications: string[];
  reportDate: string;
  summary: string;
} {
  const normalized = rawText.replace(/\s+/g, ' ');
  const metrics: LabMetric[] = [];

  const patterns: { key: keyof typeof LAB_EXPLANATIONS; regex: RegExp }[] = [
    { key: 'hemoglobin', regex: /(?:hemoglobin|haemoglobin|\bhb\b)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'wbc', regex: /(?:wbc|white blood cell|total leucocyte|tlc)\s*[:-]?\s*(\d{3,6}(?:,\d{3})?(?:\.\d+)?)/i },
    { key: 'platelets', regex: /(?:platelet|platelets|plt)\s*[:-]?\s*(\d{4,6}(?:,\d{3})?)/i },
    { key: 'glucose', regex: /(?:fasting blood sugar|fasting glucose|\bfbs\b|blood glucose)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'hba1c', regex: /(?:hba1c|a1c|glycated hemoglobin)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'creatinine', regex: /(?:serum creatinine|creatinine)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'tsh', regex: /(?:\btsh\b|thyroid stimulating hormone)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'cholesterol', regex: /(?:total cholesterol|cholesterol)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
    { key: 'alt', regex: /(?:\balt\b|\bsgpt\b)\s*[:-]?\s*(\d+(?:\.\d+)?)/i },
  ];

  for (const { key, regex } of patterns) {
    const match = normalized.match(regex);
    if (!match) continue;
    const rawVal = match[1].replace(/,/g, '');
    const num = Number(rawVal);
    const ref = LAB_EXPLANATIONS[key];
    let status: LabMetric['status'] = 'unknown';
    if (Number.isFinite(num)) {
      if (ref.lowNum !== undefined && num < ref.lowNum) status = 'low';
      else if (ref.highNum !== undefined && num > ref.highNum) status = 'high';
      else status = 'normal';
    }
    metrics.push({
      id: `${key}-${Date.now()}`,
      name: ref.displayName,
      value: rawVal,
      numericValue: Number.isFinite(num) ? num : undefined,
      unit: ref.unit,
      referenceRange: ref.normalRange,
      status,
      explanation: ref.plainExplanation,
    });
  }

  const lower = normalized.toLowerCase();
  const extractedMedications = KNOWN_MEDS.filter((med) => new RegExp(`\\b${med}\\b`, 'i').test(lower)).map(
    (m) => m.charAt(0).toUpperCase() + m.slice(1)
  );

  const dateMatch = normalized.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b/);
  const reportDate = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10);

  const abnormalCount = metrics.filter((m) => m.status === 'high' || m.status === 'low').length;
  const summary =
    metrics.length > 0
      ? `Extracted ${metrics.length} lab marker(s) (${abnormalCount} outside typical reference range) and ${extractedMedications.length} medication mention(s). Always confirm with your physician.`
      : rawText.length > 20
      ? `Text extracted (${rawText.length} characters). No standard lab markers matched automatically — you can still discuss this report in chat or review the extracted text.`
      : 'Very little readable text was detected. If this is a scanned or handwritten report, please upload a clearer image or summarize the values in chat.';

  return { metrics, extractedMedications, reportDate, summary };
}

export async function processMedicalReportFile(
  file: File,
  profileId: string,
  onProgress?: (pct: number) => void
): Promise<MedicalReport> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const rawText = isPdf ? await extractTextFromPdf(file) : await extractTextFromImage(file, onProgress);
  const parsed = parseClinicalMetrics(rawText);

  return {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    profileId,
    fileName: file.name,
    fileType: isPdf ? 'PDF' : 'Image',
    uploadedAt: new Date().toISOString(),
    reportDate: parsed.reportDate,
    rawText,
    summary: parsed.summary,
    metrics: parsed.metrics,
    extractedMedications: parsed.extractedMedications,
  };
}
