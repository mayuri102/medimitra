// Demo patient data. In production this comes from the clinic/ABHA records backend.
const today = new Date()
const d = (offset, h = 0, m = 0) => {
  const x = new Date(today)
  x.setDate(x.getDate() + offset)
  x.setHours(h, m, 0, 0)
  return x.toISOString()
}

export const patient = {
  name: 'Ramesh Kulkarni',
  first: 'Ramesh',
  age: 68,
  gender: 'Male',
  blood: 'B+',
  allergies: ['Penicillin', 'Sulfa drugs'],
  conditions: ['Type 2 Diabetes', 'Hypertension'],
  phone: '+91 98450 12345',
  abha: '91-4421-7783-2210',
  language: 'en-IN',
}

export const specialties = [
  // `q` is what we search on the map for this chip
  { id: 'general', label: 'General', icon: 'Stethoscope', q: 'hospital' },
  { id: 'cardio', label: 'Heart', icon: 'HeartPulse', q: 'heart' },
  { id: 'diabetes', label: 'Diabetes', icon: 'Droplet', q: 'diabetes' },
  { id: 'ortho', label: 'Bones & joints', icon: 'Bone', q: 'ortho' },
  { id: 'eye', label: 'Eye', icon: 'Eye', q: 'eye' }
  ,{ id: 'child', label: 'Children', icon: 'Baby', q: 'child' },
  { id: 'mind', label: 'Mental health', icon: 'Brain', q: 'mind' },
  { id: 'dental', label: 'Dentist', icon: 'Smile', q: 'dental' },
]

export const doctors = [
  { id: 'd1', name: 'Dr. Ananya Rao', spec: 'Endocrinologist', specId: 'diabetes', exp: 14, patients: '18K', rating: 4.9, fee: 600, hospital: 'MediMitra partner clinic (demo)', distance: '2.1 km', langs: ['English', 'Kannada', 'Hindi'], tone: 1, next: 'Today, 5:30 PM', video: true, about: 'Specialist in diabetes and thyroid care. Known for explaining reports patiently and in simple words.' },
  { id: 'd2', name: 'Dr. Vikram Shetty', spec: 'Cardiologist', specId: 'cardio', exp: 21, patients: '30K', rating: 4.8, fee: 900, hospital: 'MediMitra partner clinic (demo)', distance: '4.8 km', langs: ['English', 'Kannada', 'Tulu'], tone: 2, next: 'Tomorrow, 10:00 AM', video: true, about: 'Interventional cardiologist. Focus on blood pressure management and heart health in older adults.' },
  { id: 'd3', name: 'Dr. Meera Iyer', spec: 'General Physician', specId: 'general', exp: 9, patients: '12K', rating: 4.7, fee: 400, hospital: 'MediMitra partner clinic (demo)', distance: '1.2 km', langs: ['English', 'Tamil', 'Hindi'], tone: 4, next: 'Today, 7:00 PM', video: true, about: 'Family physician for everyday illness, fever, check-ups and long-term condition follow-ups.' },
  { id: 'd4', name: 'Dr. Arjun Mehta', spec: 'Orthopaedic', specId: 'ortho', exp: 16, patients: '22K', rating: 4.8, fee: 700, hospital: 'MediMitra partner clinic (demo)', distance: '5.5 km', langs: ['English', 'Hindi', 'Gujarati'], tone: 4, next: 'Fri, 11:30 AM', video: false, about: 'Knee and joint pain specialist. Prefers physiotherapy-first treatment where possible.' },
  { id: 'd5', name: 'Dr. Sana Qureshi', spec: 'Psychiatrist', specId: 'mind', exp: 11, patients: '9K', rating: 4.9, fee: 800, hospital: 'MediMitra partner clinic (demo)', distance: '3.4 km', langs: ['English', 'Hindi', 'Urdu'], tone: 1, next: 'Tomorrow, 4:00 PM', video: true, about: 'Anxiety, sleep and late-life depression. Private video consultations available.' },
  { id: 'd6', name: 'Dr. Kiran Desai', spec: 'Ophthalmologist', specId: 'eye', exp: 13, patients: '15K', rating: 4.6, fee: 500, hospital: 'MediMitra partner clinic (demo)', distance: '6.0 km', langs: ['English', 'Kannada', 'Marathi'], tone: 5, next: 'Sat, 9:30 AM', video: false, about: 'Diabetic eye screening and cataract care.' },
  { id: 'd7', name: 'Dr. Priya Nair', spec: 'Dentist', specId: 'dental', exp: 8, patients: '7K', rating: 4.7, fee: 350, hospital: 'MediMitra partner clinic (demo)', distance: '2.9 km', langs: ['English', 'Malayalam'], tone: 2, next: 'Today, 6:15 PM', video: false, about: 'Gentle dentistry, dentures and gum care for seniors.' },
]

export const appointments = [
  {
    id: 'a1', doctorId: 'd1', when: d(0, 17, 30), status: 'upcoming', type: 'In clinic',
    reason: 'Diabetes follow-up (3 months)',
    queue: { token: 14, current: 9, avgMins: 7, delayMins: 20, room: 'Room 204, 2nd floor, Block B' },
    prep: ['Bring last 2 weeks of sugar readings', 'Fasting not needed', 'Ask about tingling in feet'],
  },
  {
    id: 'a2', doctorId: 'd6', when: d(4, 9, 30), status: 'upcoming', type: 'In clinic',
    reason: 'Yearly diabetic eye check',
    prep: ['Someone should drive you back: eye drops blur vision for about 4 hours', 'Bring current glasses'],
  },
  {
    id: 'a3', doctorId: 'd2', when: d(-24, 10, 0), status: 'done', type: 'In clinic',
    reason: 'Blood pressure review',
    summary: 'BP slightly high (146/92). Amlodipine increased from 2.5 mg to 5 mg. Reduce salt. Review in 2 months.',
    followUp: d(36, 10, 0),
  },
  {
    id: 'a4', doctorId: 'd1', when: d(-92, 11, 0), status: 'done', type: 'Video',
    reason: 'Diabetes review',
    summary: 'HbA1c 8.1%. Metformin increased to 1000 mg twice daily. Walk 30 minutes daily. Repeat HbA1c in 3 months.',
  },
  {
    id: 'a5', doctorId: 'd3', when: d(-140, 18, 0), status: 'done', type: 'In clinic',
    reason: 'Fever and cough',
    summary: 'Viral fever. Paracetamol for 3 days. No antibiotics needed.',
  },
]

export const medications = [
  { id: 'm1', name: 'Metformin', strength: '1000 mg', purpose: 'Controls blood sugar', plain: '1 tablet after breakfast, 1 after dinner', times: ['08:30', '20:30'], food: 'After food', left: 9, perDay: 2, color: 'm1', rxId: 'rx1' },
  { id: 'm2', name: 'Amlodipine', strength: '5 mg', purpose: 'Lowers blood pressure', plain: '1 tablet every morning', times: ['08:30'], food: 'Any time', left: 21, perDay: 1, color: 'm2', rxId: 'rx2' },
  { id: 'm3', name: 'Atorvastatin', strength: '10 mg', purpose: 'Lowers cholesterol', plain: '1 tablet at night', times: ['21:30'], food: 'After dinner', left: 4, perDay: 1, color: 'm3', rxId: 'rx1' },
  { id: 'm4', name: 'Vitamin B12', strength: '1500 mcg', purpose: 'Nerve health (tingling feet)', plain: '1 tablet after lunch', times: ['13:30'], food: 'After food', left: 26, perDay: 1, color: 'm4', rxId: 'rx1' },
]

export const prescriptions = [
  {
    id: 'rx1', doctorId: 'd1', date: d(-92), title: 'Diabetes care plan',
    original: 'Tab. Metformin 1g BD p.c.\nTab. Atorvas 10 HS\nTab. Methylcobalamin 1500 OD',
    items: [
      { med: 'Metformin 1000 mg', how: 'Twice a day, after breakfast and dinner', days: 'Continue' },
      { med: 'Atorvastatin 10 mg', how: 'Once at bedtime', days: 'Continue' },
      { med: 'Vitamin B12 1500 mcg', how: 'Once a day after lunch', days: '90 days' },
    ],
    advice: 'Walk 30 minutes daily. Avoid sweets and white rice at night.',
  },
  {
    id: 'rx2', doctorId: 'd2', date: d(-24), title: 'Blood pressure',
    original: 'Tab. Amlodipine 5 mg OD (↑ from 2.5)\nLow salt diet',
    items: [{ med: 'Amlodipine 5 mg', how: 'Once every morning', days: 'Continue' }],
    advice: 'Less than 1 teaspoon of salt per day. Check BP at home twice a week.',
  },
  {
    id: 'rx3', doctorId: 'd3', date: d(-45), title: 'Fever and acidity',
    original: 'Tab. Dolo 650 SOS\nTab. Pantop 40 OD a.c. x 5d\nORS after loose stools',
    items: [
      { med: 'Paracetamol 650 mg', how: 'Only for fever or pain, at most 3 a day', days: '3 days' },
      { med: 'Pantoprazole 40 mg', how: 'Once a day, 30 minutes before breakfast', days: '5 days' },
      { med: 'ORS', how: 'One glass after each loose stool', days: 'As needed' },
    ],
    advice: 'Drink plenty of water. Eat light food. Come back if fever lasts more than 3 days.',
  },
]

// Each lab test keeps history so we can draw trends
export const labReports = [
  {
    id: 'l1', name: 'HbA1c (3-month sugar)', short: 'HbA1c', unit: '%', date: d(-6), lab: 'Thyrocare',
    range: [4, 5.7], target: 7, history: [[d(-270), 8.9], [d(-180), 8.6], [d(-92), 8.1], [d(-6), 7.4]],
    status: 'improving', plain: 'Your 3-month average sugar dropped from 8.1 to 7.4. Good progress. The goal for you is under 7.',
  },
  {
    id: 'l2', name: 'Fasting Blood Sugar', short: 'Fasting sugar', unit: 'mg/dL', date: d(-6), lab: 'Thyrocare',
    range: [70, 100], target: 130, history: [[d(-270), 168], [d(-180), 160], [d(-92), 152], [d(-6), 138]],
    status: 'improving', plain: 'Morning sugar before eating is 138. Still above normal, but lower than last time.',
  },
  {
    id: 'l3', name: 'LDL Cholesterol', short: 'LDL', unit: 'mg/dL', date: d(-6), lab: 'Thyrocare',
    range: [0, 100], target: 100, history: [[d(-270), 142], [d(-180), 131], [d(-92), 118], [d(-6), 96]],
    status: 'normal', plain: '“Bad” cholesterol is 96, now in the healthy range. The night tablet is working.',
  },
  {
    id: 'l4', name: 'Creatinine (kidney)', short: 'Creatinine', unit: 'mg/dL', date: d(-6), lab: 'Thyrocare',
    range: [0.7, 1.3], target: 1.3, history: [[d(-270), 1.0], [d(-180), 1.1], [d(-92), 1.1], [d(-6), 1.2]],
    status: 'watch', plain: 'Kidney value is normal at 1.2, but has slowly gone up. Your doctor may want to keep an eye on it.',
  },
  {
    id: 'l5', name: 'Vitamin B12', short: 'B12', unit: 'pg/mL', date: d(-92), lab: 'Thyrocare',
    range: [200, 900], target: 200, history: [[d(-270), 260], [d(-92), 178]],
    status: 'low', plain: 'B12 was low at 178. This can cause tingling in the feet. You were started on a B12 tablet.',
  },
  {
    id: 'l6', name: 'Haemoglobin', short: 'Haemoglobin', unit: 'g/dL', date: d(-92), lab: 'Bidar City Diagnostics',
    range: [13, 17], target: 13, history: [[d(-270), 13.1], [d(-180), 12.9], [d(-92), 12.6]],
    status: 'watch', plain: 'Haemoglobin is 12.6, a little below normal. Low B12 can cause this. Recheck with your next blood test.',
  },
  {
    id: 'l7', name: 'TSH (thyroid)', short: 'TSH', unit: 'µIU/mL', date: d(-92), lab: 'Bidar City Diagnostics',
    range: [0.27, 4.2], target: 4.2, history: [[d(-270), 3.6], [d(-92), 3.2]],
    status: 'normal', plain: 'Thyroid is normal at 3.2. No treatment needed.',
  },
]

export const vitals = {
  bp: { value: '138/86', date: d(-1), history: [146, 142, 140, 141, 138] },
  sugar: { value: 132, date: d(0, 7, 15), history: [151, 144, 140, 136, 132] },
  steps: { value: 4210, goal: 6000 },
}

export const careCircle = [
  { id: 'c1', name: 'Neha Kulkarni', relation: 'Daughter, Pune', phone: '+91 98861 22334', perms: ['Medicines', 'Appointments', 'Reports'], primary: true, tone: 0 },
  { id: 'c2', name: 'Suresh Kulkarni', relation: 'Son, Bidar', phone: '+91 99001 55667', perms: ['Appointments', 'Emergency'], tone: 2 },
]

export const doseLogSeed = { 'm1-08:30': true, 'm2-08:30': true }
