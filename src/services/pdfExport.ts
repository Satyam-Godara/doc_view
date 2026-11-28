import { jsPDF } from 'jspdf';
import type { Consultation, FamilyProfile, MedicalReport } from '../types/health';

const MANDATORY_BANNER =
  'AI-GENERATED HEALTH SUMMARY — NOT A MEDICAL PRESCRIPTION OR DOCTOR-SIGNED REPORT.';

export function exportConsultationPdf(
  consultation: Consultation,
  profile: FamilyProfile,
  reports: MedicalReport[]
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const maxWidth = pageWidth - margin * 2;
  let y = 44;

  const addWrapped = (text: string, fontSize = 10, bold = false, color: [number, number, number] = [30, 41, 59]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      if (y > 760) {
        doc.addPage();
        y = 44;
      }
      doc.text(line, margin, y);
      y += fontSize * 1.4;
    }
    y += 4;
  };

  // Top mandatory banner
  doc.setFillColor(245, 243, 255);
  doc.rect(margin - 6, y - 14, maxWidth + 12, 30, 'F');
  addWrapped(MANDATORY_BANNER, 9, true, [109, 40, 217]);
  y += 6;

  addWrapped('DocChat — Preliminary Consultation Summary', 16, true, [76, 29, 149]);
  addWrapped(`Generated: ${new Date().toLocaleString()}`, 9, false, [100, 116, 139]);
  y += 4;

  addWrapped('Patient-Provided Details', 12, true, [91, 33, 182]);
  addWrapped(
    `Profile: ${profile.name} (${profile.relation}) | Age: ${profile.age || 'Not specified'} | Sex: ${profile.sex}`,
    10
  );
  addWrapped(`Known Conditions: ${profile.conditions.join(', ') || 'None reported'}`, 10);
  addWrapped(`Allergies: ${profile.allergies.join(', ') || 'None reported'}`, 10);
  addWrapped(`Existing Medications Considered: ${profile.medications.join(', ') || 'None reported'}`, 10);
  if (consultation.bodyRegion) {
    addWrapped(`Highlighted Body Region: ${consultation.bodyRegion}`, 10);
  }
  addWrapped(`Urgency Classification: ${consultation.urgency}`, 10, true);
  y += 4;

  const userMessages = consultation.messages.filter((m) => m.role === 'user');
  const assistantMessages = consultation.messages.filter((m) => m.role === 'assistant');

  addWrapped('Reported Symptoms & Patient Notes', 12, true, [91, 33, 182]);
  if (userMessages.length === 0) {
    addWrapped('No symptoms recorded.', 10);
  } else {
    userMessages.forEach((m, idx) => {
      addWrapped(`${idx + 1}. ${m.content}`, 10);
    });
  }
  y += 4;

  addWrapped('AI Preliminary Assessment, Home Care & Guidance', 12, true, [91, 33, 182]);
  const lastAssessment = assistantMessages[assistantMessages.length - 1]?.content || 'No assessment generated yet.';
  addWrapped(lastAssessment.replace(/[#*>]/g, ''), 9.5);
  y += 4;

  if (reports.length > 0) {
    addWrapped('Linked Medical Reports Considered', 12, true, [91, 33, 182]);
    reports.slice(0, 5).forEach((r) => {
      addWrapped(`• ${r.fileName} (${r.reportDate}): ${r.summary}`, 9.5);
    });
    y += 4;
  }

  addWrapped('Follow-Up & Warning Signs', 12, true, [91, 33, 182]);
  addWrapped(
    `Recommended Follow-Up: ${consultation.followUpHours ? `Within ${consultation.followUpHours} hours` : '24–48 hours or sooner if symptoms worsen'}.`,
    10
  );
  addWrapped(
    'Seek immediate emergency care (call 112 in India) for chest pain, severe breathing difficulty, sudden weakness/slurred speech, fainting, or uncontrolled bleeding.',
    10
  );
  y += 8;

  addWrapped(MANDATORY_BANNER, 9, true, [109, 40, 217]);

  const safeTitle = consultation.title.replace(/[^a-z0-9]/gi, '_').slice(0, 30) || 'consultation';
  doc.save(`DocChat_${safeTitle}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
