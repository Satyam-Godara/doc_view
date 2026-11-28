export interface BodyRegionInfo {
  id: string;
  name: string;
  view: 'front' | 'back' | 'both';
  structures: string[];
  possibleCauses: string[];
  redFlags: string[];
}

export const BODY_REGIONS: Record<string, BodyRegionInfo> = {
  head_neck: {
    id: 'head_neck',
    name: 'Head & Neck',
    view: 'both',
    structures: ['Cranial nerves & meninges', 'Sinuses', 'Cervical spine & muscles', 'Pharynx & thyroid'],
    possibleCauses: [
      'Tension headache or migraine',
      'Sinus congestion or viral upper respiratory infection',
      'Cervical muscle strain from posture',
    ],
    redFlags: ['Sudden worst-ever headache', 'Stiff neck with high fever', 'Vision loss, slurred speech, or facial droop'],
  },
  chest: {
    id: 'chest',
    name: 'Chest',
    view: 'front',
    structures: ['Heart & pericardium', 'Lungs & pleura', 'Esophagus', 'Ribs & intercostal muscles'],
    possibleCauses: [
      'Acid reflux (GERD) or esophageal spasm',
      'Costochondritis (rib cartilage inflammation) or muscle strain',
      'Respiratory infection or bronchitis',
    ],
    redFlags: ['Crushing chest pressure or tightness', 'Pain radiating to jaw, left arm, or back', 'Shortness of breath, cold sweats, or dizziness (Call 112 immediately)'],
  },
  upper_abdomen: {
    id: 'upper_abdomen',
    name: 'Upper Abdomen',
    view: 'front',
    structures: ['Stomach & duodenum', 'Liver & gallbladder', 'Pancreas', 'Diaphragm'],
    possibleCauses: [
      'Gastritis, acid reflux, or peptic irritation',
      'Biliary colic / gallbladder irritation (especially right upper side)',
      'Indigestion or dietary intolerance',
    ],
    redFlags: ['Severe unrelenting pain', 'Yellowing of eyes/skin (jaundice)', 'Vomiting blood or black tarry stools'],
  },
  lower_abdomen: {
    id: 'lower_abdomen',
    name: 'Lower Abdomen & Pelvis',
    view: 'front',
    structures: ['Small & large intestines', 'Appendix (right lower)', 'Bladder & urinary tract', 'Reproductive organs'],
    possibleCauses: [
      'Gastroenteritis, gas, or irritable bowel cramps',
      'Urinary tract infection (if accompanied by burning urination)',
      'Menstrual cramps or pelvic inflammation',
    ],
    redFlags: ['Sharp right-lower pain with fever (possible appendicitis)', 'Rigid/board-like abdomen', 'Severe pain during pregnancy or fainting'],
  },
  left_arm: {
    id: 'left_arm',
    name: 'Left Arm & Shoulder',
    view: 'both',
    structures: ['Rotator cuff & shoulder joint', 'Brachial plexus nerves', 'Biceps/triceps & forearm tendons'],
    possibleCauses: [
      'Rotator cuff tendinitis or muscle strain',
      'Nerve compression from the neck',
      'Overuse or repetitive joint strain',
    ],
    redFlags: ['Sudden left arm pain/numbness with chest tightness or sweating (Call 112)', 'Sudden inability to lift arm'],
  },
  right_arm: {
    id: 'right_arm',
    name: 'Right Arm & Shoulder',
    view: 'both',
    structures: ['Rotator cuff & shoulder joint', 'Brachial plexus nerves', 'Forearm muscles & wrist'],
    possibleCauses: [
      'Muscular overuse or tendonitis',
      'Cervical radiculopathy (pinched nerve)',
      'Joint inflammation',
    ],
    redFlags: ['Sudden weakness or numbness on one side', 'Cold, pale, or pulseless limb'],
  },
  upper_back: {
    id: 'upper_back',
    name: 'Upper Back & Scapula',
    view: 'back',
    structures: ['Thoracic spine', 'Trapezius & rhomboid muscles', 'Posterior ribs & pleura'],
    possibleCauses: [
      'Postural muscle strain (desk work)',
      'Myofascial trigger points',
      'Referred discomfort from acid reflux or respiratory cough',
    ],
    redFlags: ['Tearing upper-back pain with chest pain', 'Fever with localized spine tenderness'],
  },
  lower_back: {
    id: 'lower_back',
    name: 'Lower Back & Flanks',
    view: 'back',
    structures: ['Lumbar spine & discs', 'Paraspinal muscles', 'Kidneys (flank area)', 'Sciatic nerve roots'],
    possibleCauses: [
      'Lumbar muscle sprain or disc irritation',
      'Kidney stone or urinary infection (if flank pain with urinary symptoms)',
      'Prolonged sitting or lifting strain',
    ],
    redFlags: ['Loss of bladder/bowel control', 'Numbness in groin/saddle area', 'High fever with flank pain'],
  },
  legs: {
    id: 'legs',
    name: 'Legs, Knees & Ankles',
    view: 'both',
    structures: ['Femur, tibia & knee/ankle joints', 'Quadriceps, hamstrings & calves', 'Deep & superficial veins'],
    possibleCauses: [
      'Muscle cramp, dehydration, or exertion soreness',
      'Knee/ankle sprain or joint wear',
      'Sciatica radiating down the leg',
    ],
    redFlags: ['One-sided warm, swollen, painful calf (possible DVT)', 'Sudden cold/pale foot', 'Inability to bear weight after injury'],
  },
};

export interface MedicationInteraction {
  pair: [string, string];
  severity: 'High' | 'Moderate';
  summary: string;
  action: string;
}

export const MEDICATION_INTERACTIONS: MedicationInteraction[] = [
  {
    pair: ['ibuprofen', 'warfarin'],
    severity: 'High',
    summary: 'NSAIDs like Ibuprofen significantly increase gastrointestinal bleeding risk when combined with blood thinners like Warfarin.',
    action: 'Verify immediately with your prescribing doctor or pharmacist before taking together.',
  },
  {
    pair: ['diclofenac', 'warfarin'],
    severity: 'High',
    summary: 'Combining Diclofenac with anticoagulants increases risk of serious bleeding.',
    action: 'Consult your doctor for safer pain alternatives.',
  },
  {
    pair: ['aspirin', 'ibuprofen'],
    severity: 'Moderate',
    summary: 'Concurrent NSAIDs increase stomach irritation/ulcer risk and Ibuprofen can blunt low-dose Aspirin cardioprotection.',
    action: 'Ask a pharmacist or physician about timing or alternatives.',
  },
  {
    pair: ['metformin', 'alcohol'],
    severity: 'High',
    summary: 'Heavy alcohol intake with Metformin increases the risk of lactic acidosis and low blood sugar.',
    action: 'Avoid alcohol and discuss safe limits with your doctor.',
  },
  {
    pair: ['paracetamol', 'alcohol'],
    severity: 'Moderate',
    summary: 'Regular alcohol use with Paracetamol increases stress on the liver.',
    action: 'Avoid alcohol while taking Paracetamol and check total daily dose.',
  },
  {
    pair: ['azithromycin', 'ondansetron'],
    severity: 'Moderate',
    summary: 'Both medicines can prolong the heart QT interval in susceptible individuals.',
    action: 'Confirm with a physician or pharmacist, especially if you have heart rhythm history.',
  },
  {
    pair: ['ciprofloxacin', 'calcium'],
    severity: 'Moderate',
    summary: 'Calcium, iron, or antacids can bind Ciprofloxacin in the gut and reduce antibiotic absorption.',
    action: 'Ask your pharmacist about spacing doses by at least 2–4 hours.',
  },
  {
    pair: ['amlodipine', 'simvastatin'],
    severity: 'Moderate',
    summary: 'Amlodipine can increase Simvastatin blood levels, raising muscle ache risk at higher doses.',
    action: 'Check your prescribed dose with your physician.',
  },
];

export const LAB_EXPLANATIONS: Record<
  string,
  { displayName: string; unit: string; normalRange: string; lowNum?: number; highNum?: number; plainExplanation: string }
> = {
  hemoglobin: {
    displayName: 'Hemoglobin (Hb)',
    unit: 'g/dL',
    normalRange: '12.0 – 17.5 g/dL (varies by age/sex)',
    lowNum: 12.0,
    highNum: 17.5,
    plainExplanation: 'Carries oxygen from your lungs to your body. Low levels may suggest anemia or iron/vitamin deficiency; high levels can occur with dehydration.',
  },
  wbc: {
    displayName: 'White Blood Cell Count (WBC)',
    unit: 'cells/µL',
    normalRange: '4,000 – 11,000 /µL',
    lowNum: 4000,
    highNum: 11000,
    plainExplanation: 'Part of your immune defense. Elevated WBC often points to infection or inflammation; low WBC can occur with certain viral illnesses or medications.',
  },
  platelets: {
    displayName: 'Platelet Count',
    unit: '/µL',
    normalRange: '150,000 – 450,000 /µL',
    lowNum: 150000,
    highNum: 450000,
    plainExplanation: 'Helps blood clot to stop bleeding. Low platelets (e.g., during dengue or viral fever) require close medical monitoring.',
  },
  glucose: {
    displayName: 'Fasting Blood Glucose',
    unit: 'mg/dL',
    normalRange: '70 – 99 mg/dL',
    lowNum: 70,
    highNum: 99,
    plainExplanation: 'Measures blood sugar after fasting. 100–125 mg/dL is considered impaired fasting glucose; ≥126 mg/dL warrants clinical diabetes evaluation.',
  },
  hba1c: {
    displayName: 'HbA1c (3-Month Avg Sugar)',
    unit: '%',
    normalRange: '< 5.7%',
    lowNum: 4.0,
    highNum: 5.6,
    plainExplanation: 'Reflects your average blood sugar over the past 2–3 months. 5.7%–6.4% indicates prediabetes range; ≥6.5% is in the diabetes range.',
  },
  creatinine: {
    displayName: 'Serum Creatinine',
    unit: 'mg/dL',
    normalRange: '0.6 – 1.3 mg/dL',
    lowNum: 0.6,
    highNum: 1.3,
    plainExplanation: 'A waste marker filtered by the kidneys. Elevated creatinine can indicate kidney strain or dehydration and should be reviewed with a doctor.',
  },
  tsh: {
    displayName: 'Thyroid Stimulating Hormone (TSH)',
    unit: 'mIU/L',
    normalRange: '0.4 – 4.5 mIU/L',
    lowNum: 0.4,
    highNum: 4.5,
    plainExplanation: 'Regulates thyroid metabolism. High TSH typically suggests an underactive thyroid (hypothyroidism); low TSH suggests an overactive thyroid.',
  },
  cholesterol: {
    displayName: 'Total Cholesterol',
    unit: 'mg/dL',
    normalRange: '< 200 mg/dL',
    lowNum: 100,
    highNum: 200,
    plainExplanation: 'Measures combined blood fats. Elevated levels over time can affect cardiovascular health and are managed via diet, exercise, and medical guidance.',
  },
  alt: {
    displayName: 'ALT / SGPT (Liver Enzyme)',
    unit: 'U/L',
    normalRange: '7 – 56 U/L',
    lowNum: 7,
    highNum: 56,
    plainExplanation: 'An enzyme found mainly in liver cells. Mild elevations can occur with fatty liver, viral hepatitis, alcohol, or certain medications.',
  },
};
