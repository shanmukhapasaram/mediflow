// Real hospital data for Sri Lakshmi Srinivasa Doctor's Plaza.

export const hospital = {
  name: "Sri Lakshmi Srinivasa Doctor's Plaza",
  tagline: "Multi-Speciality Care · OPD · Diagnostics",
  address: "Peddapeta Junction, Narasannapeta, Srikakulam, Andhra Pradesh",
  phone: "+91 90000 00000",
  email: "info@srilakshmisrinivasa.in",
  emergency: "108",
  mapsQuery: "Sri Lakshmi Srinivasa Doctor's Plaza, Peddapeta Junction, Narasannapeta, Srikakulam",
};

// Day of week: 0=Sun ... 6=Sat
export type ScheduleBlock = {
  label: string;        // e.g. "Morning", "Evening", "Weekly Visit"
  days: number[];       // weekday indexes the block applies to
  daysLabel: string;    // human label e.g. "Mon – Sat" or "Every Sunday"
  start: string;        // 24h "HH:MM"
  end: string;          // 24h "HH:MM"
  display: string;      // pretty timing e.g. "09:00 AM – 01:00 PM"
};

export type Doctor = {
  id: string;
  name: string;
  dept: string;
  qualification: string;
  exp: string;
  initials: string;
  treatments: string[];
  schedule: ScheduleBlock[];
};

const DAILY_EXCEPT_SUN = [1, 2, 3, 4, 5, 6];

export const doctors: Doctor[] = [
  {
    id: "drvu",
    name: "Dr. Vijayalakshmi Uppada",
    dept: "General Medicine",
    qualification: "MBBS, MD (General Medicine), Gold Medalist",
    exp: "14 yrs",
    initials: "VU",
    treatments: ["Fever", "Diabetes", "Blood Pressure", "Thyroid", "General Health Problems"],
    schedule: [
      { label: "Morning", days: DAILY_EXCEPT_SUN, daysLabel: "Mon – Sat", start: "09:00", end: "13:00", display: "09:00 AM – 01:00 PM" },
      { label: "Evening", days: DAILY_EXCEPT_SUN, daysLabel: "Mon – Sat", start: "18:00", end: "21:00", display: "06:00 PM – 09:00 PM" },
    ],
  },
  {
    id: "drap",
    name: "Dr. Ajith Patnaik",
    dept: "Pediatrics (Child Specialist)",
    qualification: "MBBS, DNB, FCGP, PGCC",
    exp: "11 yrs",
    initials: "AP",
    treatments: ["Child Fever", "Child Growth Issues", "Vaccinations", "Newborn Care", "Pediatric Diseases"],
    schedule: [
      { label: "Morning", days: DAILY_EXCEPT_SUN, daysLabel: "Mon – Sat", start: "09:00", end: "13:00", display: "09:00 AM – 01:00 PM" },
      { label: "Evening", days: DAILY_EXCEPT_SUN, daysLabel: "Mon – Sat", start: "18:00", end: "21:00", display: "06:00 PM – 09:00 PM" },
    ],
  },
  {
    id: "drsrk",
    name: "Dr. Sathya Rao Kethireddy",
    dept: "Orthopedics",
    qualification: "MS (Ortho)",
    exp: "13 yrs",
    initials: "SK",
    treatments: ["Bone Fractures", "Joint Pain", "Back Pain", "Sports Injuries", "Arthritis"],
    schedule: [
      { label: "Weekly Visit", days: [0], daysLabel: "Every Sunday", start: "19:00", end: "21:00", display: "07:00 PM – 09:00 PM" },
    ],
  },
  {
    id: "drkpn",
    name: "Dr. K.P. Naidu",
    dept: "ENT Specialist",
    qualification: "MS (ENT), ORL & PNS",
    exp: "15 yrs",
    initials: "KN",
    treatments: ["Ear Problems", "Nose Problems", "Sinus Issues", "Throat Infections", "Hearing Problems"],
    schedule: [
      { label: "Weekly Visit", days: [3], daysLabel: "Every Wednesday", start: "15:00", end: "17:00", display: "03:00 PM – 05:00 PM" },
    ],
  },
  {
    id: "drdrg",
    name: "Dr. Devandra Reddy Goutham",
    dept: "Neurosurgeon",
    qualification: "DNB, MCh (Neurosurgery)",
    exp: "12 yrs",
    initials: "DG",
    treatments: ["Brain Disorders", "Stroke", "Spine Problems", "Nerve Disorders", "Head Injury Cases"],
    schedule: [
      { label: "Weekly Visit", days: [0], daysLabel: "Every Sunday", start: "21:00", end: "23:00", display: "09:00 PM onwards" },
    ],
  },
];

export const departments = Array.from(new Set(doctors.map((d) => d.dept)));

// ---------- timing helpers ----------

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const fmt12 = (mins: number) => {
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h = ((h24 + 11) % 12) + 1;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
};

/** Generate 30-min slots inside a doctor's schedule blocks for a given date (YYYY-MM-DD). */
export function getSlotsForDoctorOnDate(doctorId: string, dateStr: string): string[] {
  const doc = doctors.find((d) => d.id === doctorId);
  if (!doc) return [];
  const date = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(date.getTime())) return [];
  const dow = date.getDay();
  const blocks = doc.schedule.filter((b) => b.days.includes(dow));
  const out: string[] = [];
  for (const b of blocks) {
    for (let t = toMinutes(b.start); t < toMinutes(b.end); t += 30) out.push(fmt12(t));
  }
  return out;
}

/** Compute next available date (YYYY-MM-DD) + first slot for a doctor. */
export function getNextAvailable(doctorId: string, from: Date = new Date()): { date: string; slot: string } | null {
  const doc = doctors.find((d) => d.id === doctorId);
  if (!doc) return null;
  for (let i = 0; i < 14; i++) {
    const d = new Date(from);
    d.setDate(d.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const slots = getSlotsForDoctorOnDate(doctorId, iso);
    if (slots.length) return { date: iso, slot: slots[0] };
  }
  return null;
}
