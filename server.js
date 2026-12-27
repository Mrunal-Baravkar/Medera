// server.ts
import path2 from "node:path";
import { fileURLToPath } from "node:url";
import express2 from "express";
import { createServer as createViteServer } from "vite";

// server/app.ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import express from "express";
import { GoogleGenAI } from "@google/genai";
dotenv.config();
var DATA_FILE = process.env.VERCEL ? path.resolve("/tmp", ".medera-data.json") : path.resolve(process.cwd(), ".medera-data.json");
var SESSION_SECRET = process.env.SESSION_SECRET || "medera-demo-session-secret-v1";
function todayISO(offsetDays = 0) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function normalizePhone(input) {
  const digits = input.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits;
}
function generateScheduleForPrescription(rx) {
  const doses = [];
  const start = rx.date || todayISO(0);
  const [yr, mo, dy] = start.split("-").map(Number);
  for (const med of rx.medicines) {
    const days = Math.max(1, Math.min(30, Number(med.durationDays) || 1));
    const timings = med.timings && med.timings.length > 0 ? med.timings : ["08:00 AM"];
    for (let dayIdx = 0; dayIdx < days; dayIdx++) {
      const dateObj = new Date(yr, mo - 1, dy + dayIdx);
      const scheduledDate = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(
        dateObj.getDate()
      ).padStart(2, "0")}`;
      for (const time of timings) {
        doses.push({
          id: `DOSE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
          prescriptionId: rx.id,
          patientId: rx.patientId,
          medicineId: med.id,
          medicineName: med.name,
          dosage: med.dosage,
          instructions: med.instructions || "With water",
          scheduledDate,
          scheduledTime: time,
          dayNumber: dayIdx + 1,
          totalDays: days,
          status: "upcoming"
        });
      }
    }
  }
  return doses;
}
function parseTimeToMinutes(timeStr) {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === "PM" && hours !== 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}
function createSeedData() {
  const today = todayISO(0);
  const yesterday = todayISO(-1);
  const twoDaysAgo = todayISO(-2);
  const inThreeDays = todayISO(3);
  const inSevenDays = todayISO(7);
  const inTenDays = todayISO(10);
  const hospitals = [
    {
      id: "HOSP-101",
      name: "Sahyadri Wellness Clinic",
      location: "Pune, Maharashtra",
      address: "42 Prabhat Road, Deccan Gymkhana, Pune 411004",
      phone: "+91 20 2567 4410",
      departments: ["General Medicine", "Family Care", "Geriatrics"]
    },
    {
      id: "HOSP-102",
      name: "Greenleaf Community Hospital",
      location: "Indiranagar, Bengaluru",
      address: "118 12th Main Road, Indiranagar, Bengaluru 560038",
      phone: "+91 80 4123 8890",
      departments: ["Internal Medicine", "Cardiology", "Preventive Health"]
    }
  ];
  const doctors = [
    {
      id: "DOC-001",
      role: "doctor",
      name: "Dr. Priya Sharma",
      email: "dr.priya@medera.demo",
      password: "password123",
      specialty: "General Physician & Family Medicine",
      registrationNo: "MMC-2016-44821",
      hospitalIds: ["HOSP-101", "HOSP-102"]
    },
    {
      id: "DOC-002",
      role: "doctor",
      name: "Dr. Rohan Kulkarni",
      email: "dr.rohan@medera.demo",
      password: "password123",
      specialty: "Internal Medicine",
      registrationNo: "KMC-2014-31904",
      hospitalIds: ["HOSP-101"]
    }
  ];
  const pharmacists = [
    {
      id: "PHARM-001",
      role: "pharmacist",
      name: "Vikram Nair",
      email: "pharmacist@medera.demo",
      password: "password123",
      pharmacyName: "Greenleaf Care Pharmacy",
      licenseNo: "DL-MH-2019-99412"
    }
  ];
  const patients = [
    {
      id: "PAT-1001",
      role: "patient",
      fullName: "Asha Deshmukh",
      phone: "9820112233",
      age: 64,
      gender: "Female",
      diagnosis: "Essential Hypertension & Mild Joint Pain",
      medicalNotes: "Blood pressure improving steadily on morning regimen. Advised warm salt-water compress for knee stiffness and low-sodium diet.",
      existingConditions: "Mild osteoarthritis (left knee)",
      hospitalId: "HOSP-101",
      createdByDoctorId: "DOC-001",
      createdAt: `${twoDaysAgo}T09:15:00.000Z`
    },
    {
      id: "PAT-1002",
      role: "patient",
      fullName: "Rajesh Patel",
      phone: "9820445566",
      age: 48,
      gender: "Male",
      diagnosis: "Seasonal Viral Fever & Upper Respiratory Irritation",
      medicalNotes: "Mild fever for 2 days with dry cough. Advised hydration, steam inhalation, and rest.",
      existingConditions: "Type 2 Diabetes (diet-controlled)",
      hospitalId: "HOSP-101",
      createdByDoctorId: "DOC-001",
      createdAt: `${yesterday}T11:30:00.000Z`
    },
    {
      id: "PAT-1003",
      role: "patient",
      fullName: "Meenakshi Rao",
      phone: "9820778899",
      age: 35,
      gender: "Female",
      diagnosis: "Vitamin D Deficiency & Post-Viral Fatigue",
      medicalNotes: "Energy levels returning slowly. Recommend sunlight exposure and balanced protein intake.",
      existingConditions: "None reported",
      hospitalId: "HOSP-102",
      createdByDoctorId: "DOC-001",
      createdAt: `${twoDaysAgo}T14:10:00.000Z`
    }
  ];
  const prescriptions = [
    {
      id: "RX-2026-101",
      patientId: "PAT-1001",
      patientName: "Asha Deshmukh",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      diagnosis: "Essential Hypertension & Mild Joint Pain",
      additionalNotes: "Take morning medicines consistently after a light breakfast. Monitor BP twice weekly.",
      medicines: [
        {
          id: "MED-1",
          name: "Amlodipine",
          dosage: "5 mg",
          frequency: "once_daily",
          timings: ["08:00 AM"],
          durationDays: 10,
          quantity: "10 tablets",
          instructions: "After food"
        },
        {
          id: "MED-2",
          name: "Paracetamol",
          dosage: "500 mg",
          frequency: "twice_daily",
          timings: ["09:00 AM", "08:00 PM"],
          durationDays: 5,
          quantity: "10 tablets",
          instructions: "After food with warm water"
        },
        {
          id: "MED-3",
          name: "Calcium Carbonate + D3",
          dosage: "500 mg",
          frequency: "once_daily",
          timings: ["02:00 PM"],
          durationDays: 14,
          quantity: "14 tablets",
          instructions: "After lunch"
        }
      ],
      status: "sent",
      sharedWithPharmacy: true,
      dispensingStatus: "pending",
      createdAt: `${today}T07:30:00.000Z`,
      date: today
    },
    {
      id: "RX-2026-102",
      patientId: "PAT-1002",
      patientName: "Rajesh Patel",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      diagnosis: "Seasonal Viral Fever & Upper Respiratory Irritation",
      additionalNotes: "Drink plenty of warm fluids. Return if temperature stays above 101\xB0F beyond 48 hours.",
      medicines: [
        {
          id: "MED-4",
          name: "Paracetamol",
          dosage: "650 mg",
          frequency: "three_times_daily",
          timings: ["08:00 AM", "02:00 PM", "09:00 PM"],
          durationDays: 5,
          quantity: "15 tablets",
          instructions: "After food"
        },
        {
          id: "MED-5",
          name: "Cetirizine",
          dosage: "10 mg",
          frequency: "once_daily",
          timings: ["09:00 PM"],
          durationDays: 5,
          quantity: "5 tablets",
          instructions: "Before sleep"
        }
      ],
      status: "sent",
      sharedWithPharmacy: true,
      dispensingStatus: "dispensed",
      dispensedAt: `${yesterday}T16:40:00.000Z`,
      dispensedBy: "Vikram Nair",
      createdAt: `${yesterday}T12:00:00.000Z`,
      date: yesterday
    },
    {
      id: "RX-2026-103",
      patientId: "PAT-1003",
      patientName: "Meenakshi Rao",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-102",
      hospitalName: "Greenleaf Community Hospital",
      diagnosis: "Vitamin D Deficiency & Post-Viral Fatigue",
      additionalNotes: "Continue balanced meals and light morning walks.",
      medicines: [
        {
          id: "MED-6",
          name: "Cholecalciferol (Vitamin D3)",
          dosage: "1000 IU",
          frequency: "once_daily",
          timings: ["09:00 AM"],
          durationDays: 7,
          quantity: "7 capsules",
          instructions: "After breakfast"
        },
        {
          id: "MED-7",
          name: "B-Complex Multivitamin",
          dosage: "1 capsule",
          frequency: "once_daily",
          timings: ["01:30 PM"],
          durationDays: 7,
          quantity: "7 capsules",
          instructions: "After lunch with water"
        }
      ],
      status: "sent",
      sharedWithPharmacy: true,
      dispensingStatus: "pending",
      createdAt: `${today}T08:15:00.000Z`,
      date: today
    }
  ];
  let doses = [];
  for (const rx of prescriptions) {
    doses = doses.concat(generateScheduleForPrescription(rx));
  }
  const ashaMorningDose = doses.find(
    (d) => d.patientId === "PAT-1001" && d.scheduledDate === today && d.medicineName === "Amlodipine"
  );
  if (ashaMorningDose) {
    ashaMorningDose.status = "taken";
    ashaMorningDose.updatedAt = `${today}T08:05:00.000Z`;
  }
  const appointments = [
    {
      id: "APT-201",
      patientId: "PAT-1001",
      patientName: "Asha Deshmukh",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      date: today,
      time: "10:30 AM",
      reason: "Blood pressure & knee pain follow-up",
      status: "upcoming"
    },
    {
      id: "APT-202",
      patientId: "PAT-1002",
      patientName: "Rajesh Patel",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      date: inThreeDays,
      time: "04:00 PM",
      reason: "Fever recovery check-up",
      status: "upcoming"
    },
    {
      id: "APT-203",
      patientId: "PAT-1003",
      patientName: "Meenakshi Rao",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-102",
      hospitalName: "Greenleaf Community Hospital",
      date: inSevenDays,
      time: "11:15 AM",
      reason: "Vitamin D progress review",
      status: "upcoming"
    },
    {
      id: "APT-204",
      patientId: "PAT-1001",
      patientName: "Asha Deshmukh",
      doctorId: "DOC-002",
      doctorName: "Dr. Rohan Kulkarni",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      date: inTenDays,
      time: "09:45 AM",
      reason: "Routine cardiac wellness check",
      status: "upcoming"
    },
    {
      id: "APT-205",
      patientId: "PAT-1001",
      patientName: "Asha Deshmukh",
      doctorId: "DOC-001",
      doctorName: "Dr. Priya Sharma",
      hospitalId: "HOSP-101",
      hospitalName: "Sahyadri Wellness Clinic",
      date: twoDaysAgo,
      time: "10:00 AM",
      reason: "Initial consultation & vitals review",
      status: "completed",
      notes: "BP recorded at 138/86 mmHg. Prescribed daily morning Amlodipine."
    }
  ];
  const reports = [
    {
      id: "REP-301",
      patientId: "PAT-1001",
      title: "Blood Pressure & Lipid Panel Summary",
      category: "Lab Report",
      date: twoDaysAgo,
      labName: "Sahyadri Diagnostics, Pune",
      summary: "Total cholesterol within desirable range (182 mg/dL). Fasting glucose normal (96 mg/dL). Mild elevation in systolic BP observed."
    },
    {
      id: "REP-302",
      patientId: "PAT-1001",
      title: "Left Knee X-Ray Impression",
      category: "Imaging",
      date: todayISO(-14),
      labName: "Deccan Imaging Centre",
      summary: "Mild age-related joint space narrowing consistent with early osteoarthritis. No acute fracture or swelling."
    },
    {
      id: "REP-303",
      patientId: "PAT-1002",
      title: "Complete Blood Count (CBC)",
      category: "Lab Report",
      date: yesterday,
      labName: "Sahyadri Diagnostics, Pune",
      summary: "Hb 14.2 g/dL, WBC mildly elevated consistent with viral recovery. Platelets normal."
    },
    {
      id: "REP-304",
      patientId: "PAT-1003",
      title: "25-Hydroxy Vitamin D Assay",
      category: "Lab Report",
      date: twoDaysAgo,
      labName: "Greenleaf Pathology Lab",
      summary: "Serum Vitamin D level at 18 ng/mL (insufficient). Supplementation recommended."
    }
  ];
  const notifications = [
    {
      id: "NOT-1",
      patientId: "PAT-1001",
      type: "prescription",
      titleKey: "notifNewPrescription",
      titleFallback: "New digital prescription received",
      body: "Dr. Priya Sharma sent prescription RX-2026-101 with 3 medicines.",
      createdAt: `${today}T07:31:00.000Z`,
      read: false,
      isDemo: true
    },
    {
      id: "NOT-2",
      patientId: "PAT-1001",
      type: "reminder",
      titleKey: "notifUpcomingDose",
      titleFallback: "Upcoming medicine reminder",
      body: "Paracetamol 500 mg scheduled at 09:00 AM (After food with warm water).",
      createdAt: `${today}T08:40:00.000Z`,
      read: false,
      isDemo: true
    },
    {
      id: "NOT-3",
      patientId: "PAT-1001",
      type: "appointment",
      titleKey: "notifAppointment",
      titleFallback: "Upcoming check-up reminder",
      body: `Follow-up with Dr. Priya Sharma at Sahyadri Wellness Clinic (${today} at 10:30 AM).`,
      createdAt: `${today}T08:00:00.000Z`,
      read: false,
      isDemo: true
    },
    {
      id: "NOT-4",
      patientId: "PAT-1002",
      type: "update",
      titleKey: "notifDispensed",
      titleFallback: "Prescription dispensed",
      body: "Your prescription RX-2026-102 has been dispensed by Greenleaf Care Pharmacy.",
      createdAt: `${yesterday}T16:42:00.000Z`,
      read: false,
      isDemo: true
    },
    {
      id: "NOT-5",
      patientId: "PAT-1003",
      type: "prescription",
      titleKey: "notifNewPrescription",
      titleFallback: "New digital prescription received",
      body: "Dr. Priya Sharma sent prescription RX-2026-103 with 2 medicines.",
      createdAt: `${today}T08:16:00.000Z`,
      read: false,
      isDemo: true
    }
  ];
  return {
    hospitals,
    doctors,
    pharmacists,
    patients,
    prescriptions,
    doses,
    appointments,
    reports,
    notifications,
    sessions: {}
  };
}
var db;
function loadDB() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.prescriptions)) {
        return {
          ...parsed,
          sessions: parsed.sessions || {}
        };
      }
    }
  } catch (err) {
    console.warn("Could not read existing data file, creating fresh demo store.", err);
  }
  const seeded = createSeedData();
  saveDB(seeded);
  return seeded;
}
function saveDB(state = db) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.warn("Failed to persist Medera data file:", err);
  }
}
db = loadDB();
function sanitizeDoctor(doc) {
  return {
    id: doc.id,
    role: "doctor",
    name: doc.name,
    email: doc.email,
    specialty: doc.specialty,
    registrationNo: doc.registrationNo,
    hospitalIds: doc.hospitalIds
  };
}
function sanitizePharmacist(p) {
  return {
    id: p.id,
    role: "pharmacist",
    name: p.name,
    email: p.email,
    pharmacyName: p.pharmacyName,
    licenseNo: p.licenseNo
  };
}
function sanitizePatientPublic(p) {
  return {
    id: p.id,
    role: "patient",
    fullName: p.fullName,
    phone: p.phone,
    age: p.age,
    gender: p.gender,
    hospitalId: p.hospitalId
  };
}
function toPharmacistPrescriptionView(rx) {
  return {
    id: rx.id,
    patientName: rx.patientName,
    date: rx.date,
    hospitalName: rx.hospitalName,
    doctorName: rx.doctorName,
    dispensingStatus: rx.dispensingStatus === "dispensed" ? "dispensed" : "pending",
    dispensedAt: rx.dispensedAt,
    medicines: rx.medicines.map((m) => ({
      name: m.name,
      dosage: m.dosage,
      quantity: m.quantity
    }))
  };
}
function signSessionToken(role, userId) {
  const payload = Buffer.from(
    JSON.stringify({ role, userId, iat: Date.now() }),
    "utf-8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifySessionToken(token) {
  if (!token) return null;
  if (db.sessions[token]) return db.sessions[token];
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!parsed.role || !parsed.userId || !["doctor", "patient", "pharmacist"].includes(parsed.role)) {
      return null;
    }
    return {
      token,
      role: parsed.role,
      userId: parsed.userId,
      createdAt: new Date(parsed.iat || Date.now()).toISOString()
    };
  } catch {
    return null;
  }
}
function getSessionFromRequest(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return verifySessionToken(token);
}
function requireRole(role) {
  return (req, res, next) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: "Authentication required. Please sign in." });
      return;
    }
    if (session.role !== role) {
      res.status(403).json({ error: `Access denied. This action requires ${role} permissions.` });
      return;
    }
    req.session = session;
    next();
  };
}
function createSimulatedAssistantReply(message, role, language) {
  const lower = message.toLowerCase();
  const isMr = language === "mr";
  const isHi = language === "hi";
  const isKn = language === "kn";
  const medicalRisk = /diagnos|prescrib|dose change|double dose|stop taking|chest pain|emergency|symptom|fever medicine|should i take/.test(
    lower
  );
  if (medicalRisk) {
    if (isMr) {
      return "\u092E\u0940 \u0906\u091C\u093E\u0930\u093E\u091A\u0947 \u0928\u093F\u0926\u093E\u0928 \u0915\u0930\u0942 \u0936\u0915\u0924 \u0928\u093E\u0939\u0940 \u0915\u093F\u0902\u0935\u093E \u0914\u0937\u0927\u0947 \u0935 \u0921\u094B\u0938 \u092C\u0926\u0932\u0923\u094D\u092F\u093E\u091A\u0940 \u0936\u093F\u092B\u093E\u0930\u0938 \u0915\u0930\u0942 \u0936\u0915\u0924 \u0928\u093E\u0939\u0940. \u0915\u0943\u092A\u092F\u093E \u0935\u0948\u0926\u094D\u092F\u0915\u0940\u092F \u0938\u0932\u094D\u0932\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0925\u0947\u091F \u0924\u0941\u092E\u091A\u094D\u092F\u093E \u0921\u0949\u0915\u094D\u091F\u0930\u093E\u0902\u0936\u0940 \u0938\u0902\u092A\u0930\u094D\u0915 \u0938\u093E\u0927\u093E.";
    }
    if (isHi) {
      return "\u092E\u0948\u0902 \u0915\u093F\u0938\u0940 \u092C\u0940\u092E\u093E\u0930\u0940 \u0915\u093E \u0928\u093F\u0926\u093E\u0928 \u0928\u0939\u0940\u0902 \u0915\u0930 \u0938\u0915\u0924\u093E \u0914\u0930 \u0928 \u0939\u0940 \u0926\u0935\u093E \u092F\u093E \u0916\u0941\u0930\u093E\u0915 \u092C\u0926\u0932\u0928\u0947 \u0915\u0940 \u0938\u0932\u093E\u0939 \u0926\u0947 \u0938\u0915\u0924\u093E \u0939\u0942\u0901\u0964 \u0915\u0943\u092A\u092F\u093E \u0938\u0939\u0940 \u091A\u093F\u0915\u093F\u0924\u094D\u0938\u0940\u092F \u0938\u0932\u093E\u0939 \u0915\u0947 \u0932\u093F\u090F \u0905\u092A\u0928\u0947 \u0921\u0949\u0915\u094D\u091F\u0930 \u0938\u0947 \u0938\u0902\u092A\u0930\u094D\u0915 \u0915\u0930\u0947\u0902\u0964";
    }
    if (isKn) {
      return "\u0CA8\u0CBE\u0CA8\u0CC1 \u0CB0\u0CCB\u0C97\u0CA8\u0CBF\u0CB0\u0CCD\u0CA3\u0CAF \u0CAE\u0CBE\u0CA1\u0CB2\u0CC1 \u0C85\u0CA5\u0CB5\u0CBE \u0C94\u0CB7\u0CA7/\u0CA1\u0CCB\u0CB8\u0CCD \u0CAC\u0CA6\u0CB2\u0CBE\u0CB5\u0CA3\u0CC6\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CC2\u0C9A\u0CBF\u0CB8\u0CB2\u0CC1 \u0CB8\u0CBE\u0CA7\u0CCD\u0CAF\u0CB5\u0CBF\u0CB2\u0CCD\u0CB2. \u0CA6\u0CAF\u0CB5\u0CBF\u0C9F\u0CCD\u0C9F\u0CC1 \u0CB5\u0CC8\u0CA6\u0CCD\u0CAF\u0C95\u0CC0\u0CAF \u0CB8\u0CB2\u0CB9\u0CC6\u0C97\u0CBE\u0C97\u0CBF \u0CA8\u0CBF\u0CAE\u0CCD\u0CAE \u0CB5\u0CC8\u0CA6\u0CCD\u0CAF\u0CB0\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0C82\u0CAA\u0CB0\u0CCD\u0C95\u0CBF\u0CB8\u0CBF.";
    }
    return "I cannot diagnose conditions, prescribe medicines, or recommend dosage changes. Please consult your doctor directly for medical advice.";
  }
  if (role === "doctor") {
    if (lower.includes("patient") || lower.includes("add")) {
      if (isMr)
        return '\u0928\u0935\u0940\u0928 \u0930\u0941\u0917\u094D\u0923 \u091C\u094B\u0921\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 \u0921\u093E\u0935\u094D\u092F\u093E \u092E\u0947\u0928\u094D\u092F\u0942\u092E\u0927\u0940\u0932 "\u0930\u0941\u0917\u094D\u0923 \u091C\u094B\u0921\u093E" \u0935\u0930 \u0915\u094D\u0932\u093F\u0915 \u0915\u0930\u093E. \u0930\u0941\u0917\u094D\u0923\u093E\u091A\u093E \u092E\u094B\u092C\u093E\u0908\u0932 \u0928\u0902\u092C\u0930 \u0935\u093E\u092A\u0930\u0942\u0928 \u0924\u094D\u092F\u093E\u0902\u091A\u0947 \u0916\u093E\u0924\u0947 \u0906\u092A\u094B\u0906\u092A \u0932\u093F\u0902\u0915 \u0939\u094B\u0924\u0947.';
      if (isHi)
        return '\u0928\u092F\u093E \u092E\u0930\u0940\u091C\u093C \u091C\u094B\u0921\u093C\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u092C\u093E\u090F\u0901 \u092E\u0947\u0928\u0942 \u092E\u0947\u0902 "\u092E\u0930\u0940\u091C\u093C \u091C\u094B\u0921\u093C\u0947\u0902" \u091A\u0941\u0928\u0947\u0902\u0964 \u092E\u0930\u0940\u091C\u093C \u0915\u093E \u092B\u093C\u094B\u0928 \u0928\u0902\u092C\u0930 \u0909\u0928\u0915\u0947 \u0916\u093E\u0924\u0947 \u0915\u094B \u0938\u094D\u0935\u091A\u093E\u0932\u093F\u0924 \u0930\u0942\u092A \u0938\u0947 \u091C\u094B\u0921\u093C \u0926\u0947\u0917\u093E\u0964';
      if (isKn)
        return '\u0CB9\u0CCA\u0CB8 \u0CB0\u0CCB\u0C97\u0CBF\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CC7\u0CB0\u0CBF\u0CB8\u0CB2\u0CC1 \u0C8E\u0CA1 \u0CAE\u0CC6\u0CA8\u0CC1\u0CB5\u0CBF\u0CA8\u0CB2\u0CCD\u0CB2\u0CBF "\u0CB0\u0CCB\u0C97\u0CBF\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CC7\u0CB0\u0CBF\u0CB8\u0CBF" \u0C95\u0CCD\u0CB2\u0CBF\u0C95\u0CCD \u0CAE\u0CBE\u0CA1\u0CBF. \u0C85\u0CB5\u0CB0 \u0CAB\u0CCB\u0CA8\u0CCD \u0CB8\u0C82\u0C96\u0CCD\u0CAF\u0CC6\u0CAF\u0CBF\u0C82\u0CA6 \u0C96\u0CBE\u0CA4\u0CC6 \u0CB8\u0CCD\u0CB5\u0CAF\u0C82\u0C9A\u0CBE\u0CB2\u0CBF\u0CA4\u0CB5\u0CBE\u0C97\u0CBF \u0CB8\u0C82\u0CAA\u0CB0\u0CCD\u0C95\u0C97\u0CCA\u0CB3\u0CCD\u0CB3\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6.';
      return 'To add a patient, open "Add Patient" in the sidebar and enter their details. Their registered phone number connects directly to their patient login.';
    }
    if (lower.includes("prescription") || lower.includes("reminder") || lower.includes("schedule")) {
      if (isMr)
        return '\u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u093E\u0928\u093E \u0914\u0937\u0927\u093E\u091A\u093E \u0935\u0947\u0933 \u0906\u0923\u093F \u0915\u093E\u0932\u093E\u0935\u0927\u0940 \u092D\u0930\u093E, \u0928\u0902\u0924\u0930 "\u0938\u0947\u0935\u094D\u0939 \u0915\u0930\u0942\u0928 \u0930\u0941\u0917\u094D\u0923\u093E\u0932\u093E \u092A\u093E\u0920\u0935\u093E" \u0928\u093F\u0935\u0921\u093E. \u092E\u0947\u0921\u090F\u0930\u093E \u0906\u092A\u094B\u0906\u092A \u0930\u0941\u0917\u094D\u0923\u093E\u0938\u093E\u0920\u0940 \u0926\u0948\u0928\u0902\u0926\u093F\u0928 \u0935\u0947\u0933\u093E\u092A\u0924\u094D\u0930\u0915 \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u0947.';
      if (isHi)
        return '\u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u092C\u0928\u093E\u0924\u0947 \u0938\u092E\u092F \u0926\u0935\u093E \u0915\u093E \u0938\u092E\u092F \u0914\u0930 \u0926\u093F\u0928 \u091A\u0941\u0928\u0947\u0902, \u092B\u093F\u0930 "\u0938\u0947\u0935 \u0915\u0930\u0947\u0902 \u0914\u0930 \u092E\u0930\u0940\u091C\u093C \u0915\u094B \u092D\u0947\u091C\u0947\u0902" \u0926\u092C\u093E\u090F\u0901\u0964 \u092E\u0947\u0921\u090F\u0930\u093E \u0938\u094D\u0935\u091A\u093E\u0932\u093F\u0924 \u0930\u0942\u092A \u0938\u0947 \u0930\u093F\u092E\u093E\u0907\u0902\u0921\u0930 \u0936\u0947\u0921\u094D\u092F\u0942\u0932 \u092C\u0928\u093E \u0926\u0947\u0924\u093E \u0939\u0948\u0964';
      if (isKn)
        return '\u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD \u0CB0\u0C9A\u0CBF\u0CB8\u0CC1\u0CB5\u0CBE\u0C97 \u0C94\u0CB7\u0CA7\u0CA6 \u0CB8\u0CAE\u0CAF \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CA6\u0CBF\u0CA8\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA8\u0CAE\u0CC2\u0CA6\u0CBF\u0CB8\u0CBF, \u0CA8\u0C82\u0CA4\u0CB0 "\u0C89\u0CB3\u0CBF\u0CB8\u0CBF \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB0\u0CCB\u0C97\u0CBF\u0C97\u0CC6 \u0C95\u0CB3\u0CC1\u0CB9\u0CBF\u0CB8\u0CBF" \u0C95\u0CCD\u0CB2\u0CBF\u0C95\u0CCD \u0CAE\u0CBE\u0CA1\u0CBF. \u0CAE\u0CC6\u0CA1\u0CC6\u0CB0\u0CBE \u0CB8\u0CCD\u0CB5\u0CAF\u0C82\u0C9A\u0CBE\u0CB2\u0CBF\u0CA4\u0CB5\u0CBE\u0C97\u0CBF \u0CB5\u0CC7\u0CB3\u0CBE\u0CAA\u0C9F\u0CCD\u0C9F\u0CBF\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB0\u0C9A\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6.';
      return "In Prescriptions, choose a patient, add medicines with exact timings and duration, then click Save & Send to Patient. Medera automatically builds their multi-day reminder schedule.";
    }
    if (isMr)
      return "\u0928\u092E\u0938\u094D\u0915\u093E\u0930 \u0921\u0949\u0915\u094D\u091F\u0930! \u092E\u0940 \u0924\u0941\u092E\u094D\u0939\u093E\u0932\u093E \u0930\u0941\u0917\u094D\u0923 \u0928\u094B\u0902\u0926\u0923\u0940, \u0921\u093F\u091C\u093F\u091F\u0932 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0924\u092F\u093E\u0930 \u0915\u0930\u0923\u0947, \u092B\u0949\u0932\u094B-\u0905\u092A \u092D\u0947\u091F\u0940 \u0906\u0923\u093F \u0930\u0941\u0917\u094D\u0923 \u0930\u0947\u0915\u0949\u0930\u094D\u0921 \u0935\u094D\u092F\u0935\u0938\u094D\u0925\u093E\u092A\u093F\u0924 \u0915\u0930\u0923\u094D\u092F\u093E\u0924 \u092E\u0926\u0924 \u0915\u0930\u0942 \u0936\u0915\u0924\u094B.";
    if (isHi)
      return "\u0928\u092E\u0938\u094D\u0924\u0947 \u0921\u0949\u0915\u094D\u091F\u0930! \u092E\u0948\u0902 \u092E\u0930\u0940\u091C\u093C \u091C\u094B\u0921\u093C\u0928\u0947, \u0921\u093F\u091C\u093F\u091F\u0932 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u092C\u0928\u093E\u0928\u0947, \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F \u0936\u0947\u0921\u094D\u092F\u0942\u0932 \u0915\u0930\u0928\u0947 \u0914\u0930 \u0930\u093F\u0915\u0949\u0930\u094D\u0921 \u0926\u0947\u0916\u0928\u0947 \u092E\u0947\u0902 \u0906\u092A\u0915\u0940 \u0938\u0939\u093E\u092F\u0924\u093E \u0915\u0930 \u0938\u0915\u0924\u093E \u0939\u0942\u0901\u0964";
    if (isKn)
      return "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0 \u0CB5\u0CC8\u0CA6\u0CCD\u0CAF\u0CB0\u0CC7! \u0CB0\u0CCB\u0C97\u0CBF\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB8\u0CC7\u0CB0\u0CBF\u0CB8\u0CB2\u0CC1, \u0CA1\u0CBF\u0C9C\u0CBF\u0C9F\u0CB2\u0CCD \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD \u0CB0\u0C9A\u0CBF\u0CB8\u0CB2\u0CC1 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0C85\u0CAA\u0CBE\u0CAF\u0CBF\u0C82\u0C9F\u0CCD\u200C\u0CAE\u0CC6\u0C82\u0C9F\u0CCD \u0CA8\u0CBF\u0CB0\u0CCD\u0CB5\u0CB9\u0CBF\u0CB8\u0CB2\u0CC1 \u0CA8\u0CBE\u0CA8\u0CC1 \u0CB8\u0CB9\u0CBE\u0CAF \u0CAE\u0CBE\u0CA1\u0CAC\u0CB2\u0CCD\u0CB2\u0CC6.";
    return "Hello Doctor! I can guide you through adding patients, creating digital prescriptions with automatic reminders, switching hospitals, and managing follow-ups.";
  }
  if (role === "pharmacist") {
    if (lower.includes("privacy") || lower.includes("diagnosis") || lower.includes("phone") || lower.includes("history")) {
      if (isMr)
        return "\u0917\u094B\u092A\u0928\u0940\u092F\u0924\u093E \u0928\u093F\u092F\u092E\u093E\u0902\u0928\u0941\u0938\u093E\u0930 \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F\u0928\u093E \u092B\u0915\u094D\u0924 \u0930\u0941\u0917\u094D\u0923\u093E\u091A\u0947 \u0928\u093E\u0935, \u0914\u0937\u0927\u093E\u0902\u091A\u0940 \u0928\u093E\u0935\u0947, \u0921\u094B\u0938 \u0906\u0923\u093F \u092A\u094D\u0930\u092E\u093E\u0923 \u0926\u093F\u0938\u0924\u0947. \u0928\u093F\u0926\u093E\u0928, \u0928\u094B\u091F\u094D\u0938 \u0915\u093F\u0902\u0935\u093E \u092B\u094B\u0928 \u0928\u0902\u092C\u0930 \u0932\u092A\u0935\u0932\u0947\u0932\u0947 \u0906\u0939\u0947\u0924.";
      if (isHi)
        return "\u0917\u094B\u092A\u0928\u0940\u092F\u0924\u093E \u0928\u0940\u0924\u093F \u0915\u0947 \u0924\u0939\u0924 \u092B\u093C\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u0915\u094B \u0915\u0947\u0935\u0932 \u092E\u0930\u0940\u091C\u093C \u0915\u093E \u0928\u093E\u092E, \u0926\u0935\u093E \u0915\u093E \u0928\u093E\u092E, \u0916\u0941\u0930\u093E\u0915 \u0914\u0930 \u092E\u093E\u0924\u094D\u0930\u093E \u0926\u093F\u0916\u093E\u0908 \u091C\u093E\u0924\u0940 \u0939\u0948\u0964 \u092C\u0940\u092E\u093E\u0930\u0940, \u0928\u094B\u091F\u094D\u0938 \u0914\u0930 \u092B\u093C\u094B\u0928 \u0928\u0902\u092C\u0930 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u0930\u0916\u0947 \u091C\u093E\u0924\u0947 \u0939\u0948\u0902\u0964";
      if (isKn)
        return "\u0C97\u0CCC\u0CAA\u0CCD\u0CAF\u0CA4\u0CBE \u0CA8\u0CBF\u0CAF\u0CAE\u0C97\u0CB3 \u0CAA\u0CCD\u0CB0\u0C95\u0CBE\u0CB0 \u0C94\u0CB7\u0CA7\u0CBF \u0CB5\u0CCD\u0CAF\u0CBE\u0CAA\u0CBE\u0CB0\u0CBF\u0C97\u0CB3\u0CBF\u0C97\u0CC6 \u0CB0\u0CCB\u0C97\u0CBF\u0CAF \u0CB9\u0CC6\u0CB8\u0CB0\u0CC1, \u0C94\u0CB7\u0CA7\u0CA6 \u0CB9\u0CC6\u0CB8\u0CB0\u0CC1, \u0CA1\u0CCB\u0CB8\u0CCD \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CAA\u0CCD\u0CB0\u0CAE\u0CBE\u0CA3 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0 \u0C95\u0CBE\u0CA3\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6.";
      return "To protect patient privacy, pharmacists can only view the patient name, medicine names, dosage, and quantity. Diagnosis, notes, history, reports, and phone numbers are restricted by the server.";
    }
    if (lower.includes("dispens") || lower.includes("mark")) {
      if (isMr)
        return '\u0915\u094B\u0923\u0924\u094D\u092F\u093E\u0939\u0940 \u092A\u094D\u0930\u0932\u0902\u092C\u093F\u0924 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928\u0935\u0930 "\u0935\u093F\u0924\u0930\u093F\u0924 \u092E\u094D\u0939\u0923\u0942\u0928 \u091A\u093F\u0928\u094D\u0939\u093E\u0902\u0915\u093F\u0924 \u0915\u0930\u093E" \u092C\u091F\u0923 \u0926\u093E\u092C\u093E. \u0924\u094D\u092F\u093E\u091A\u0940 \u0938\u094D\u0925\u093F\u0924\u0940 \u0924\u093E\u092C\u0921\u0924\u094B\u092C \u0905\u092A\u0921\u0947\u091F \u0939\u094B\u0908\u0932.';
      if (isHi)
        return '\u0915\u093F\u0938\u0940 \u092D\u0940 \u0932\u0902\u092C\u093F\u0924 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0915\u094B \u0916\u094B\u0932\u0947\u0902 \u0914\u0930 "\u0935\u093F\u0924\u0930\u093F\u0924 \u0915\u0947 \u0930\u0942\u092A \u092E\u0947\u0902 \u091A\u093F\u0939\u094D\u0928\u093F\u0924 \u0915\u0930\u0947\u0902" \u092A\u0930 \u0915\u094D\u0932\u093F\u0915 \u0915\u0930\u0947\u0902\u0964 \u0907\u0938\u0915\u0940 \u0938\u094D\u0925\u093F\u0924\u093F \u0924\u0941\u0930\u0902\u0924 \u0905\u092A\u0921\u0947\u091F \u0939\u094B \u091C\u093E\u090F\u0917\u0940\u0964';
      if (isKn)
        return '\u0CAC\u0CBE\u0C95\u0CBF \u0C87\u0CB0\u0CC1\u0CB5 \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD \u0CA4\u0CC6\u0CB0\u0CC6\u0CA6\u0CC1 "\u0CB5\u0CBF\u0CA4\u0CB0\u0CBF\u0CB8\u0CB2\u0CBE\u0C97\u0CBF\u0CA6\u0CC6 \u0C8E\u0C82\u0CA6\u0CC1 \u0C97\u0CC1\u0CB0\u0CC1\u0CA4\u0CBF\u0CB8\u0CBF" \u0CAC\u0C9F\u0CA8\u0CCD \u0C92\u0CA4\u0CCD\u0CA4\u0CBF\u0CB0\u0CBF. \u0CB8\u0CCD\u0CA5\u0CBF\u0CA4\u0CBF\u0CAF\u0CC1 \u0CA4\u0C95\u0CCD\u0CB7\u0CA3 \u0CA8\u0CB5\u0CC0\u0C95\u0CB0\u0CA3\u0C97\u0CCA\u0CB3\u0CCD\u0CB3\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6.';
      return 'Open any pending prescription and click "Mark as Dispensed". The status updates immediately across shared records. Pharmacists cannot edit doctors\u2019 prescriptions.';
    }
    if (isMr)
      return "\u0928\u092E\u0938\u094D\u0915\u093E\u0930! \u092E\u0940 \u0924\u0941\u092E\u094D\u0939\u093E\u0932\u093E \u092A\u094D\u0930\u0932\u0902\u092C\u093F\u0924 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u092A\u093E\u0939\u0923\u094D\u092F\u093E\u0924 \u0906\u0923\u093F \u0935\u093F\u0924\u0930\u0923\u093E\u091A\u0940 \u0938\u094D\u0925\u093F\u0924\u0940 \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0923\u094D\u092F\u093E\u0924 \u092E\u0926\u0924 \u0915\u0930\u0942 \u0936\u0915\u0924\u094B.";
    if (isHi)
      return "\u0928\u092E\u0938\u094D\u0924\u0947! \u092E\u0948\u0902 \u0906\u092A\u0915\u094B \u0932\u0902\u092C\u093F\u0924 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0926\u0947\u0916\u0928\u0947 \u0914\u0930 \u0926\u0935\u093E \u0935\u093F\u0924\u0930\u0923 \u0938\u094D\u0925\u093F\u0924\u093F \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0928\u0947 \u092E\u0947\u0902 \u092E\u0926\u0926 \u0915\u0930 \u0938\u0915\u0924\u093E \u0939\u0942\u0901\u0964";
    if (isKn)
      return "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0! \u0CAC\u0CBE\u0C95\u0CBF \u0C87\u0CB0\u0CC1\u0CB5 \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD\u200C\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA8\u0CCB\u0CA1\u0CB2\u0CC1 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB5\u0CBF\u0CA4\u0CB0\u0CA3\u0CBE \u0CB8\u0CCD\u0CA5\u0CBF\u0CA4\u0CBF\u0CAF\u0CA8\u0CCD\u0CA8\u0CC1 \u0CA8\u0CB5\u0CC0\u0C95\u0CB0\u0CBF\u0CB8\u0CB2\u0CC1 \u0CA8\u0CBE\u0CA8\u0CC1 \u0CB8\u0CB9\u0CBE\u0CAF \u0CAE\u0CBE\u0CA1\u0CAC\u0CB2\u0CCD\u0CB2\u0CC6.";
    return "Hello! I can help you review pending prescriptions, view dispensing history, and understand how patient privacy protections work.";
  }
  if (role === "patient") {
    if (lower.includes("taken") || lower.includes("skip") || lower.includes("miss") || lower.includes("mark")) {
      if (isMr)
        return '"\u0906\u091C\u091A\u0947 \u0914\u0937\u0927\u093E\u0902\u091A\u0947 \u0935\u0947\u0933\u093E\u092A\u0924\u094D\u0930\u0915" \u092E\u0927\u094D\u092F\u0947 \u092A\u094D\u0930\u0924\u094D\u092F\u0947\u0915 \u0914\u0937\u0927\u093E\u0938\u092E\u094B\u0930 "\u0918\u0947\u0924\u0932\u0947", "\u0935\u0917\u0933\u093E" \u0915\u093F\u0902\u0935\u093E "\u091A\u0941\u0915\u0932\u0947" \u0905\u0936\u0940 \u0924\u0940\u0928 \u092C\u091F\u0923\u0947 \u0906\u0939\u0947\u0924. \u0924\u094D\u092F\u093E\u0935\u0930 \u091F\u0945\u092A \u0915\u0930\u0942\u0928 \u0938\u094D\u0925\u093F\u0924\u0940 \u0928\u094B\u0902\u0926\u0935\u093E.';
      if (isHi)
        return '"\u0906\u091C \u0915\u0940 \u0926\u0935\u093E\u0907\u092F\u094B\u0902 \u0915\u0940 \u0938\u0942\u091A\u0940" \u092E\u0947\u0902 \u092A\u094D\u0930\u0924\u094D\u092F\u0947\u0915 \u0926\u0935\u093E \u0915\u0947 \u092A\u093E\u0938 "\u0932\u0940 \u0917\u0908", "\u091B\u094B\u0921\u093C\u0947\u0902" \u0914\u0930 "\u091A\u0942\u0915 \u0917\u0908" \u092C\u091F\u0928 \u0939\u0948\u0902\u0964 \u0909\u0928 \u092A\u0930 \u0915\u094D\u0932\u093F\u0915 \u0915\u0930\u0915\u0947 \u0905\u092A\u0928\u0940 \u092A\u094D\u0930\u0917\u0924\u093F \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0947\u0902\u0964';
      if (isKn)
        return '"\u0C87\u0C82\u0CA6\u0CBF\u0CA8 \u0C94\u0CB7\u0CA7 \u0CB5\u0CC7\u0CB3\u0CBE\u0CAA\u0C9F\u0CCD\u0C9F\u0CBF"\u0CAF\u0CB2\u0CCD\u0CB2\u0CBF \u0CAA\u0CCD\u0CB0\u0CA4\u0CBF \u0C94\u0CB7\u0CA7\u0CA6 \u0C95\u0CC6\u0CB3\u0C97\u0CC6 "\u0CA4\u0CC6\u0C97\u0CC6\u0CA6\u0CC1\u0C95\u0CCA\u0C82\u0CA1\u0CC6", "\u0CAC\u0CBF\u0CA1\u0CBF" \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 "\u0CA4\u0CAA\u0CCD\u0CAA\u0CBF\u0CA4\u0CC1" \u0CAC\u0C9F\u0CA8\u0CCD\u200C\u0C97\u0CB3\u0CBF\u0CB5\u0CC6.';
      return 'In Today\u2019s Medicine Schedule, tap "Mark as Taken", "Skip", or "Mark as Missed" directly on any medicine card to update your daily progress.';
    }
    if (lower.includes("record") || lower.includes("report") || lower.includes("prescription")) {
      if (isMr)
        return '\u0924\u0941\u092E\u091A\u0940 \u0938\u0930\u094D\u0935 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 "\u092E\u093E\u091D\u0940 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928" \u091F\u0945\u092C\u092E\u0927\u094D\u092F\u0947 \u0906\u0923\u093F \u0930\u093F\u092A\u094B\u0930\u094D\u091F\u094D\u0938 \u0935 \u091C\u0941\u0928\u094D\u092F\u093E \u092D\u0947\u091F\u0940 "\u0906\u0930\u094B\u0917\u094D\u092F \u0928\u094B\u0902\u0926\u0940" \u091F\u0945\u092C\u092E\u0927\u094D\u092F\u0947 \u0909\u092A\u0932\u092C\u094D\u0927 \u0906\u0939\u0947\u0924.';
      if (isHi)
        return '\u0906\u092A\u0915\u0947 \u0938\u092D\u0940 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 "\u092E\u0947\u0930\u0947 \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928" \u091F\u0948\u092C \u092E\u0947\u0902 \u0914\u0930 \u0930\u093F\u092A\u094B\u0930\u094D\u091F \u0935 \u0935\u093F\u091C\u093C\u093F\u091F \u0907\u0924\u093F\u0939\u093E\u0938 "\u0938\u094D\u0935\u093E\u0938\u094D\u0925\u094D\u092F \u0930\u093F\u0915\u0949\u0930\u094D\u0921" \u091F\u0948\u092C \u092E\u0947\u0902 \u0909\u092A\u0932\u092C\u094D\u0927 \u0939\u0948\u0902\u0964';
      if (isKn)
        return '\u0CA8\u0CBF\u0CAE\u0CCD\u0CAE \u0C8E\u0CB2\u0CCD\u0CB2\u0CBE \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD\u200C\u0C97\u0CB3\u0CC1 "\u0CA8\u0CA8\u0CCD\u0CA8 \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD\u200C\u0C97\u0CB3\u0CC1" \u0CB5\u0CBF\u0CAD\u0CBE\u0C97\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0CB5\u0CB0\u0CA6\u0CBF\u0C97\u0CB3\u0CC1 "\u0C86\u0CB0\u0CCB\u0C97\u0CCD\u0CAF \u0CA6\u0CBE\u0C96\u0CB2\u0CC6\u0C97\u0CB3\u0CC1" \u0CB5\u0CBF\u0CAD\u0CBE\u0C97\u0CA6\u0CB2\u0CCD\u0CB2\u0CBF \u0CB2\u0CAD\u0CCD\u0CAF\u0CB5\u0CBF\u0CB5\u0CC6.';
      return 'You can open your full prescriptions under "My Prescriptions", and browse diagnoses, lab reports, and past visits under "My Health Records".';
    }
    if (isMr)
      return "\u0928\u092E\u0938\u094D\u0915\u093E\u0930! \u092E\u0940 \u0924\u0941\u092E\u091A\u093E \u092E\u0947\u0921\u090F\u0930\u093E \u0905\u0938\u093F\u0938\u094D\u091F\u0902\u091F \u0906\u0939\u0947. \u092E\u0940 \u0924\u0941\u092E\u094D\u0939\u093E\u0932\u093E \u0914\u0937\u0927\u093E\u0902\u091A\u0947 \u0935\u0947\u0933\u093E\u092A\u0924\u094D\u0930\u0915, \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0906\u0923\u093F \u092D\u0947\u091F\u0940 \u0936\u094B\u0927\u0923\u094D\u092F\u093E\u0924 \u092E\u0926\u0924 \u0915\u0930\u0942 \u0936\u0915\u0924\u094B.";
    if (isHi)
      return "\u0928\u092E\u0938\u094D\u0924\u0947! \u092E\u0948\u0902 \u0906\u092A\u0915\u093E \u092E\u0947\u0921\u090F\u0930\u093E \u0905\u0938\u093F\u0938\u094D\u091F\u0902\u091F \u0939\u0942\u0901\u0964 \u092E\u0948\u0902 \u0906\u092A\u0915\u094B \u0926\u0935\u093E\u0907\u092F\u094B\u0902 \u0915\u093E \u0938\u092E\u092F, \u092A\u094D\u0930\u093F\u0938\u094D\u0915\u094D\u0930\u093F\u092A\u094D\u0936\u0928 \u0914\u0930 \u0905\u092A\u0949\u0907\u0902\u091F\u092E\u0947\u0902\u091F \u0926\u0947\u0916\u0928\u0947 \u092E\u0947\u0902 \u092E\u0926\u0926 \u0915\u0930 \u0938\u0915\u0924\u093E \u0939\u0942\u0901\u0964";
    if (isKn)
      return "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0! \u0CA8\u0CBE\u0CA8\u0CC1 \u0CA8\u0CBF\u0CAE\u0CCD\u0CAE \u0CAE\u0CC6\u0CA1\u0CC6\u0CB0\u0CBE \u0CB8\u0CB9\u0CBE\u0CAF\u0C95. \u0C94\u0CB7\u0CA7 \u0CB5\u0CC7\u0CB3\u0CBE\u0CAA\u0C9F\u0CCD\u0C9F\u0CBF, \u0CAA\u0CCD\u0CB0\u0CBF\u0CB8\u0CCD\u0C95\u0CCD\u0CB0\u0CBF\u0CAA\u0CCD\u0CB7\u0CA8\u0CCD\u200C\u0C97\u0CB3\u0CC1 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0C85\u0CAA\u0CBE\u0CAF\u0CBF\u0C82\u0C9F\u0CCD\u200C\u0CAE\u0CC6\u0C82\u0C9F\u0CCD\u200C\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0CB9\u0CC1\u0CA1\u0CC1\u0C95\u0CB2\u0CC1 \u0CA8\u0CBE\u0CA8\u0CC1 \u0CB8\u0CB9\u0CBE\u0CAF \u0CAE\u0CBE\u0CA1\u0CAC\u0CB2\u0CCD\u0CB2\u0CC6.";
    return "Hello! I\u2019m your Medera Assistant. I can help you check today\u2019s medicine schedule, mark doses, find your prescriptions, or view upcoming appointments.";
  }
  if (isMr)
    return '\u0928\u092E\u0938\u094D\u0915\u093E\u0930! \u092E\u0947\u0921\u090F\u0930\u093E \u0921\u0949\u0915\u094D\u091F\u0930, \u0930\u0941\u0917\u094D\u0923 \u0906\u0923\u093F \u092B\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F \u092F\u093E\u0902\u0928\u093E \u090F\u0915\u093E\u091A \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u092E\u0902\u091A\u093E\u0935\u0930 \u091C\u094B\u0921\u0924\u0947. \u0938\u0941\u0930\u0942 \u0915\u0930\u0923\u094D\u092F\u093E\u0938\u093E\u0920\u0940 "\u0938\u0941\u0930\u0942 \u0915\u0930\u093E" \u0935\u0930 \u0915\u094D\u0932\u093F\u0915 \u0915\u0930\u093E.';
  if (isHi)
    return '\u0928\u092E\u0938\u094D\u0924\u0947! \u092E\u0947\u0921\u090F\u0930\u093E \u0921\u0949\u0915\u094D\u091F\u0930\u094B\u0902, \u092E\u0930\u0940\u091C\u093C\u094B\u0902 \u0914\u0930 \u092B\u093C\u093E\u0930\u094D\u092E\u093E\u0938\u093F\u0938\u094D\u091F\u094B\u0902 \u0915\u094B \u090F\u0915 \u0938\u0941\u0930\u0915\u094D\u0937\u093F\u0924 \u092A\u094D\u0932\u0947\u091F\u092B\u093C\u0949\u0930\u094D\u092E \u092A\u0930 \u091C\u094B\u0921\u093C\u0924\u093E \u0939\u0948\u0964 \u0936\u0941\u0930\u0942 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F "\u0936\u0941\u0930\u0942 \u0915\u0930\u0947\u0902" \u092A\u0930 \u0915\u094D\u0932\u093F\u0915 \u0915\u0930\u0947\u0902\u0964';
  if (isKn)
    return "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0! \u0CAE\u0CC6\u0CA1\u0CC6\u0CB0\u0CBE \u0CB5\u0CC8\u0CA6\u0CCD\u0CAF\u0CB0\u0CC1, \u0CB0\u0CCB\u0C97\u0CBF\u0C97\u0CB3\u0CC1 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC1 \u0C94\u0CB7\u0CA7\u0CBF \u0CB5\u0CCD\u0CAF\u0CBE\u0CAA\u0CBE\u0CB0\u0CBF\u0C97\u0CB3\u0CA8\u0CCD\u0CA8\u0CC1 \u0C92\u0C82\u0CA6\u0CC7 \u0CB8\u0CC1\u0CB0\u0C95\u0CCD\u0CB7\u0CBF\u0CA4 \u0CB5\u0CC7\u0CA6\u0CBF\u0C95\u0CC6\u0CAF\u0CB2\u0CCD\u0CB2\u0CBF \u0CB8\u0C82\u0CAA\u0CB0\u0CCD\u0C95\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CA6\u0CC6.";
  return "Hello! Medera connects doctors, patients, and pharmacists in one calm, privacy-first platform. Click Get Started to explore any role dashboard with demo credentials.";
}
function createMederaApp() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.post("/api/auth/login/doctor", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const doctor = db.doctors.find((d) => d.email.toLowerCase() === email && d.password === password);
    if (!doctor) {
      res.status(401).json({ error: "Invalid doctor email or password." });
      return;
    }
    const token = signSessionToken("doctor", doctor.id);
    db.sessions[token] = {
      token,
      role: "doctor",
      userId: doctor.id,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveDB();
    res.json({ token, user: sanitizeDoctor(doctor) });
  });
  app.post("/api/auth/login/pharmacist", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const pharmacist = db.pharmacists.find((p) => p.email.toLowerCase() === email && p.password === password);
    if (!pharmacist) {
      res.status(401).json({ error: "Invalid pharmacist email or password." });
      return;
    }
    const token = signSessionToken("pharmacist", pharmacist.id);
    db.sessions[token] = {
      token,
      role: "pharmacist",
      userId: pharmacist.id,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveDB();
    res.json({ token, user: sanitizePharmacist(pharmacist) });
  });
  app.post("/api/auth/login/patient", (req, res) => {
    const phone = normalizePhone(String(req.body?.phone || ""));
    const otp = String(req.body?.otp || "").trim();
    if (phone.length < 10) {
      res.status(400).json({ error: "Please enter a valid 10-digit phone number." });
      return;
    }
    if (otp !== "1234") {
      res.status(401).json({ error: "Invalid OTP. Please try again." });
      return;
    }
    const patient = db.patients.find((p) => normalizePhone(p.phone) === phone);
    if (!patient) {
      res.status(404).json({
        error: "This phone number is not registered. Please contact your doctor to register your account."
      });
      return;
    }
    const token = signSessionToken("patient", patient.id);
    db.sessions[token] = {
      token,
      role: "patient",
      userId: patient.id,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    saveDB();
    res.json({ token, user: sanitizePatientPublic(patient) });
  });
  app.post("/api/auth/logout", (req, res) => {
    const session = getSessionFromRequest(req);
    if (session) {
      delete db.sessions[session.token];
      saveDB();
    }
    res.json({ ok: true });
  });
  app.get("/api/auth/me", (req, res) => {
    const session = getSessionFromRequest(req);
    if (!session) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    if (session.role === "doctor") {
      const doctor = db.doctors.find((d) => d.id === session.userId);
      if (!doctor) {
        res.status(401).json({ error: "Session invalid" });
        return;
      }
      res.json({ user: sanitizeDoctor(doctor) });
      return;
    }
    if (session.role === "pharmacist") {
      const pharmacist = db.pharmacists.find((p) => p.id === session.userId);
      if (!pharmacist) {
        res.status(401).json({ error: "Session invalid" });
        return;
      }
      res.json({ user: sanitizePharmacist(pharmacist) });
      return;
    }
    const patient = db.patients.find((p) => p.id === session.userId);
    if (!patient) {
      res.status(401).json({ error: "Session invalid" });
      return;
    }
    res.json({ user: sanitizePatientPublic(patient) });
  });
  app.get("/api/demo/patient-hints", (_req, res) => {
    res.json({
      patients: db.patients.map((p) => ({
        fullName: p.fullName,
        phone: p.phone
      }))
    });
  });
  app.get("/api/doctor/hospitals", requireRole("doctor"), (req, res) => {
    const doctor = db.doctors.find((d) => d.id === req.session.userId);
    const list = db.hospitals.filter((h) => !doctor || doctor.hospitalIds.includes(h.id));
    res.json({ hospitals: list });
  });
  app.post("/api/doctor/hospitals", requireRole("doctor"), (req, res) => {
    const name = String(req.body?.name || "").trim();
    const location = String(req.body?.location || "").trim();
    const address = String(req.body?.address || location).trim();
    const phone = String(req.body?.phone || "+91 20 0000 0000").trim();
    if (!name || !location) {
      res.status(400).json({ error: "Hospital name and location are required." });
      return;
    }
    const hospital = {
      id: `HOSP-${crypto.randomInt(200, 999)}`,
      name,
      location,
      address,
      phone,
      departments: ["General Medicine", "Family Care"]
    };
    db.hospitals.push(hospital);
    const doctor = db.doctors.find((d) => d.id === req.session.userId);
    if (doctor && !doctor.hospitalIds.includes(hospital.id)) {
      doctor.hospitalIds.push(hospital.id);
    }
    saveDB();
    res.status(201).json({ hospital });
  });
  app.get("/api/doctor/overview", requireRole("doctor"), (req, res) => {
    const hospitalId = String(req.query.hospitalId || "");
    const today = todayISO(0);
    const patients = hospitalId ? db.patients.filter((p) => p.hospitalId === hospitalId) : db.patients;
    const prescriptions = hospitalId ? db.prescriptions.filter((rx) => rx.hospitalId === hospitalId) : db.prescriptions;
    const appointments = hospitalId ? db.appointments.filter((a) => a.hospitalId === hospitalId) : db.appointments;
    const todayAppointments = appointments.filter((a) => a.date === today && a.status === "upcoming").sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    const upcomingFollowUps = appointments.filter((a) => a.date >= today && a.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date) || parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    res.json({
      stats: {
        totalPatients: patients.length,
        activePrescriptions: prescriptions.length,
        todayAppointments: todayAppointments.length,
        upcomingFollowUps: upcomingFollowUps.length
      },
      todayAppointments,
      recentPrescriptions: [...prescriptions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
      patients
    });
  });
  app.get("/api/doctor/patients", requireRole("doctor"), (req, res) => {
    const hospitalId = String(req.query.hospitalId || "");
    const q = String(req.query.q || "").trim().toLowerCase();
    let list = [...db.patients];
    if (hospitalId && req.query.allHospitals !== "true") {
      list = list.filter((p) => p.hospitalId === hospitalId);
    }
    if (q) {
      list = list.filter(
        (p) => p.fullName.toLowerCase().includes(q) || p.phone.includes(q) || p.diagnosis.toLowerCase().includes(q)
      );
    }
    res.json({
      patients: list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    });
  });
  app.get("/api/doctor/patients/:id", requireRole("doctor"), (req, res) => {
    const patient = db.patients.find((p) => p.id === req.params.id);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    const prescriptions = db.prescriptions.filter((rx) => rx.patientId === patient.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const appointments = db.appointments.filter((a) => a.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date));
    const reports = db.reports.filter((r) => r.patientId === patient.id);
    res.json({ patient, prescriptions, appointments, reports });
  });
  app.post("/api/doctor/patients", requireRole("doctor"), (req, res) => {
    const fullName = String(req.body?.fullName || "").trim();
    const phone = normalizePhone(String(req.body?.phone || ""));
    const age = Number(req.body?.age || 0);
    const genderRaw = String(req.body?.gender || "Female");
    const gender = ["Female", "Male", "Other"].includes(genderRaw) ? genderRaw : "Other";
    const diagnosis = String(req.body?.diagnosis || "").trim();
    const medicalNotes = String(req.body?.medicalNotes || "").trim();
    const existingConditions = String(req.body?.existingConditions || "").trim();
    const hospitalId = String(req.body?.hospitalId || db.hospitals[0]?.id || "HOSP-101");
    if (!fullName || phone.length < 10 || !age || age < 0 || age > 125 || !diagnosis) {
      res.status(400).json({ error: "Please fill full name, valid 10-digit phone number, age, and diagnosis." });
      return;
    }
    if (db.patients.some((p) => normalizePhone(p.phone) === phone)) {
      res.status(409).json({ error: "A patient with this phone number is already registered." });
      return;
    }
    const patient = {
      id: `PAT-${crypto.randomInt(1004, 9999)}`,
      role: "patient",
      fullName,
      phone,
      age,
      gender,
      diagnosis,
      medicalNotes,
      existingConditions: existingConditions || "None reported",
      hospitalId,
      createdByDoctorId: req.session.userId,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    db.patients.push(patient);
    saveDB();
    res.status(201).json({ patient });
  });
  app.patch("/api/doctor/patients/:id", requireRole("doctor"), (req, res) => {
    const patient = db.patients.find((p) => p.id === req.params.id);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    if (req.body?.fullName) patient.fullName = String(req.body.fullName).trim();
    if (req.body?.phone) {
      const nextPhone = normalizePhone(String(req.body.phone));
      if (nextPhone.length >= 10) patient.phone = nextPhone;
    }
    if (req.body?.age !== void 0) patient.age = Number(req.body.age);
    if (req.body?.gender && ["Female", "Male", "Other"].includes(req.body.gender)) {
      patient.gender = req.body.gender;
    }
    if (req.body?.diagnosis !== void 0) patient.diagnosis = String(req.body.diagnosis).trim();
    if (req.body?.medicalNotes !== void 0) patient.medicalNotes = String(req.body.medicalNotes).trim();
    if (req.body?.existingConditions !== void 0) {
      patient.existingConditions = String(req.body.existingConditions).trim();
    }
    saveDB();
    res.json({ patient });
  });
  app.get("/api/doctor/prescriptions", requireRole("doctor"), (req, res) => {
    const hospitalId = String(req.query.hospitalId || "");
    const list = hospitalId && req.query.allHospitals !== "true" ? db.prescriptions.filter((rx) => rx.hospitalId === hospitalId) : db.prescriptions;
    res.json({ prescriptions: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
  });
  app.post("/api/doctor/prescriptions", requireRole("doctor"), (req, res) => {
    const patientId = String(req.body?.patientId || "");
    const patient = db.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Please select a valid patient." });
      return;
    }
    const doctor = db.doctors.find((d) => d.id === req.session.userId);
    const hospitalId = String(req.body?.hospitalId || patient.hospitalId || "HOSP-101");
    const hospital = db.hospitals.find((h) => h.id === hospitalId) || db.hospitals[0];
    const diagnosis = String(req.body?.diagnosis || patient.diagnosis).trim();
    const additionalNotes = String(req.body?.additionalNotes || "").trim();
    const sendToPatient = Boolean(req.body?.sendToPatient);
    const shareWithPharmacy = Boolean(req.body?.shareWithPharmacy);
    const rawMeds = Array.isArray(req.body?.medicines) ? req.body.medicines : [];
    if (!diagnosis || rawMeds.length === 0) {
      res.status(400).json({ error: "Diagnosis and at least one medicine are required." });
      return;
    }
    const medicines = rawMeds.map((m, idx) => {
      const timings = Array.isArray(m.timings) ? m.timings.map((t) => String(t).trim()).filter(Boolean) : [];
      return {
        id: `MED-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${idx}`,
        name: String(m.name || "").trim(),
        dosage: String(m.dosage || "").trim(),
        frequency: ["once_daily", "twice_daily", "three_times_daily", "custom"].includes(String(m.frequency)) ? String(m.frequency) : "once_daily",
        timings: timings.length > 0 ? timings : ["08:00 AM"],
        durationDays: Math.max(1, Math.min(30, Number(m.durationDays) || 5)),
        quantity: String(m.quantity || "").trim() || `${(timings.length || 1) * (Number(m.durationDays) || 5)} units`,
        instructions: String(m.instructions || "After food").trim()
      };
    });
    if (medicines.some((m) => !m.name || !m.dosage)) {
      res.status(400).json({ error: "Each medicine must include a name and dosage." });
      return;
    }
    const rxId = `RX-2026-${crypto.randomInt(200, 999)}`;
    const today = todayISO(0);
    const prescription = {
      id: rxId,
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: doctor?.id || req.session.userId,
      doctorName: doctor?.name || "Dr. Priya Sharma",
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      diagnosis,
      additionalNotes,
      medicines,
      status: sendToPatient ? "sent" : "saved",
      sharedWithPharmacy: shareWithPharmacy,
      dispensingStatus: shareWithPharmacy ? "pending" : "not_shared",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      date: today
    };
    db.prescriptions.unshift(prescription);
    const generatedDoses = sendToPatient ? generateScheduleForPrescription(prescription) : [];
    if (generatedDoses.length > 0) {
      db.doses.push(...generatedDoses);
      db.notifications.unshift({
        id: `NOT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        patientId: patient.id,
        type: "prescription",
        titleKey: "notifNewPrescription",
        titleFallback: "New digital prescription received",
        body: `${prescription.doctorName} sent prescription ${prescription.id} with ${medicines.length} medicine(s).`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        read: false,
        isDemo: true
      });
    }
    saveDB();
    res.status(201).json({
      prescription,
      generatedDoseCount: generatedDoses.length
    });
  });
  app.patch("/api/doctor/prescriptions/:id/share", requireRole("doctor"), (req, res) => {
    const rx = db.prescriptions.find((p) => p.id === req.params.id);
    if (!rx) {
      res.status(404).json({ error: "Prescription not found." });
      return;
    }
    const sendToPatient = Boolean(req.body?.sendToPatient);
    const shareWithPharmacy = Boolean(req.body?.shareWithPharmacy);
    let generatedDoseCount = 0;
    if (sendToPatient && rx.status !== "sent") {
      rx.status = "sent";
      const newDoses = generateScheduleForPrescription(rx);
      db.doses.push(...newDoses);
      generatedDoseCount = newDoses.length;
      db.notifications.unshift({
        id: `NOT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        patientId: rx.patientId,
        type: "prescription",
        titleKey: "notifNewPrescription",
        titleFallback: "New digital prescription received",
        body: `${rx.doctorName} sent prescription ${rx.id} with ${rx.medicines.length} medicine(s).`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        read: false,
        isDemo: true
      });
    }
    if (shareWithPharmacy && !rx.sharedWithPharmacy) {
      rx.sharedWithPharmacy = true;
      if (rx.dispensingStatus === "not_shared") rx.dispensingStatus = "pending";
    }
    saveDB();
    res.json({ prescription: rx, generatedDoseCount });
  });
  app.get("/api/doctor/appointments", requireRole("doctor"), (req, res) => {
    const hospitalId = String(req.query.hospitalId || "");
    const list = hospitalId && req.query.allHospitals !== "true" ? db.appointments.filter((a) => a.hospitalId === hospitalId) : db.appointments;
    res.json({
      appointments: [...list].sort(
        (a, b) => a.date.localeCompare(b.date) || parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time)
      )
    });
  });
  app.post("/api/doctor/appointments", requireRole("doctor"), (req, res) => {
    const patient = db.patients.find((p) => p.id === req.body?.patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient not found." });
      return;
    }
    const doctor = db.doctors.find((d) => d.id === req.session.userId);
    const hospitalId = String(req.body?.hospitalId || patient.hospitalId || "HOSP-101");
    const hospital = db.hospitals.find((h) => h.id === hospitalId) || db.hospitals[0];
    const date = String(req.body?.date || todayISO(3)).trim();
    const time = String(req.body?.time || "10:00 AM").trim();
    const reason = String(req.body?.reason || "Follow-up consultation").trim();
    const notes = String(req.body?.notes || "").trim();
    const appointment = {
      id: `APT-${crypto.randomInt(300, 999)}`,
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: doctor?.id || req.session.userId,
      doctorName: doctor?.name || "Dr. Priya Sharma",
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      date,
      time,
      reason,
      status: "upcoming",
      notes
    };
    db.appointments.unshift(appointment);
    db.notifications.unshift({
      id: `NOT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      patientId: patient.id,
      type: "appointment",
      titleKey: "notifAppointment",
      titleFallback: "Upcoming check-up reminder",
      body: `Follow-up scheduled with ${appointment.doctorName} on ${date} at ${time}.`,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      read: false,
      isDemo: true
    });
    saveDB();
    res.status(201).json({ appointment });
  });
  app.get("/api/doctor/records", requireRole("doctor"), (_req, res) => {
    res.json({
      reports: db.reports,
      patients: db.patients,
      prescriptions: db.prescriptions
    });
  });
  app.get("/api/patient/dashboard", requireRole("patient"), (req, res) => {
    const patientId = req.session.userId;
    const patient = db.patients.find((p) => p.id === patientId);
    if (!patient) {
      res.status(404).json({ error: "Patient record not found." });
      return;
    }
    const today = todayISO(0);
    const allDoses = db.doses.filter((d) => d.patientId === patientId).sort(
      (a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || parseTimeToMinutes(a.scheduledTime) - parseTimeToMinutes(b.scheduledTime)
    );
    const todayDoses = allDoses.filter((d) => d.scheduledDate === today);
    const prescriptions = db.prescriptions.filter((rx) => rx.patientId === patientId && rx.status === "sent").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const appointments = db.appointments.filter((a) => a.patientId === patientId).sort((a, b) => a.date.localeCompare(b.date) || parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    const reports = db.reports.filter((r) => r.patientId === patientId);
    const notifications = db.notifications.filter((n) => n.patientId === patientId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({
      patient,
      today,
      todayDoses,
      allDoses,
      prescriptions,
      appointments,
      reports,
      notifications
    });
  });
  app.patch("/api/patient/doses/:id", requireRole("patient"), (req, res) => {
    const patientId = req.session.userId;
    const dose = db.doses.find((d) => d.id === req.params.id && d.patientId === patientId);
    if (!dose) {
      res.status(404).json({ error: "Scheduled dose not found for your account." });
      return;
    }
    const status = String(req.body?.status || "");
    if (!["taken", "skipped", "missed", "upcoming"].includes(status)) {
      res.status(400).json({ error: "Invalid dose status." });
      return;
    }
    dose.status = status;
    dose.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (status === "missed") {
      db.notifications.unshift({
        id: `NOT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        patientId,
        type: "missed",
        titleKey: "notifMissedDose",
        titleFallback: "Missed medicine alert",
        body: `You marked ${dose.medicineName} (${dose.dosage}) at ${dose.scheduledTime} as missed.`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        read: false,
        isDemo: true
      });
    }
    saveDB();
    res.json({ dose });
  });
  app.post("/api/patient/notifications/read-all", requireRole("patient"), (req, res) => {
    const patientId = req.session.userId;
    for (const n of db.notifications) {
      if (n.patientId === patientId) n.read = true;
    }
    saveDB();
    res.json({ ok: true });
  });
  app.get("/api/pharmacist/prescriptions", requireRole("pharmacist"), (_req, res) => {
    const shared = db.prescriptions.filter((rx) => rx.sharedWithPharmacy).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = shared.length;
    const dispensed = shared.filter((rx) => rx.dispensingStatus === "dispensed").length;
    const pending = total - dispensed;
    res.json({
      summary: { total, pending, dispensed },
      prescriptions: shared.map(toPharmacistPrescriptionView)
    });
  });
  app.get("/api/pharmacist/prescriptions/:id", requireRole("pharmacist"), (req, res) => {
    const rx = db.prescriptions.find((p) => p.id === req.params.id && p.sharedWithPharmacy);
    if (!rx) {
      res.status(404).json({ error: "Shared prescription not found." });
      return;
    }
    res.json({ prescription: toPharmacistPrescriptionView(rx) });
  });
  app.post(
    "/api/pharmacist/prescriptions/:id/dispense",
    requireRole("pharmacist"),
    (req, res) => {
      const rx = db.prescriptions.find((p) => p.id === req.params.id && p.sharedWithPharmacy);
      if (!rx) {
        res.status(404).json({ error: "Shared prescription not found." });
        return;
      }
      const pharmacist = db.pharmacists.find((p) => p.id === req.session.userId);
      rx.dispensingStatus = "dispensed";
      rx.dispensedAt = (/* @__PURE__ */ new Date()).toISOString();
      rx.dispensedBy = pharmacist?.name || "Vikram Nair";
      db.notifications.unshift({
        id: `NOT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        patientId: rx.patientId,
        type: "update",
        titleKey: "notifDispensed",
        titleFallback: "Prescription dispensed",
        body: `Your prescription ${rx.id} has been dispensed by ${pharmacist?.pharmacyName || "Greenleaf Care Pharmacy"}.`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        read: false,
        isDemo: true
      });
      saveDB();
      res.json({ prescription: toPharmacistPrescriptionView(rx) });
    }
  );
  app.put("/api/pharmacist/prescriptions/:id", requireRole("pharmacist"), (_req, res) => {
    res.status(403).json({ error: "Pharmacists are not permitted to edit or modify doctor prescriptions." });
  });
  app.patch("/api/pharmacist/prescriptions/:id", requireRole("pharmacist"), (_req, res) => {
    res.status(403).json({ error: "Pharmacists are not permitted to edit or modify doctor prescriptions." });
  });
  app.post("/api/chat", async (req, res) => {
    const message = String(req.body?.message || "").trim();
    const languageRaw = String(req.body?.language || "en");
    const language = ["en", "mr", "hi", "kn"].includes(languageRaw) ? languageRaw : "en";
    if (!message) {
      res.status(400).json({ error: "Message is required." });
      return;
    }
    const session = getSessionFromRequest(req);
    const activeRole = session?.role || "guest";
    let safeContext = "User role: Visitor on the Medera landing page.";
    if (session?.role === "doctor") {
      const doctor = db.doctors.find((d) => d.id === session.userId);
      safeContext = `User role: Doctor (${doctor?.name || "Doctor"}). Registered patients in clinic network: ${db.patients.length}. Total prescriptions: ${db.prescriptions.length}.`;
    } else if (session?.role === "patient") {
      const patient = db.patients.find((p) => p.id === session.userId);
      const today = todayISO(0);
      const myTodayDoses = db.doses.filter((d) => d.patientId === session.userId && d.scheduledDate === today);
      const takenCount = myTodayDoses.filter((d) => d.status === "taken").length;
      const upcomingList = myTodayDoses.filter((d) => d.status === "upcoming").map((d) => `${d.medicineName} (${d.dosage}) at ${d.scheduledTime}`).slice(0, 5).join(", ");
      safeContext = `User role: Patient (${patient?.fullName || "Patient"}). Today's schedule has ${myTodayDoses.length} doses (${takenCount} taken). Next upcoming doses: ${upcomingList || "none remaining today"}.`;
    } else if (session?.role === "pharmacist") {
      const shared = db.prescriptions.filter((rx) => rx.sharedWithPharmacy);
      const pending = shared.filter((rx) => rx.dispensingStatus !== "dispensed").length;
      safeContext = `User role: Pharmacist. Shared prescriptions: ${shared.length}, Pending dispensing: ${pending}. Strict privacy rule: Never mention diagnoses, medical notes, history, or phone numbers.`;
    }
    const languageName = {
      en: "English",
      mr: "Marathi (\u092E\u0930\u093E\u0920\u0940)",
      hi: "Hindi (\u0939\u093F\u0902\u0926\u0940)",
      kn: "Kannada (\u0C95\u0CA8\u0CCD\u0CA8\u0CA1)"
    };
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      res.json({
        reply: createSimulatedAssistantReply(message, activeRole, language),
        mode: "simulated"
      });
      return;
    }
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } }
      });
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: message,
        system_instruction: `You are Medera Assistant, a warm, concise, accessible guide inside the MEDERA digital healthcare platform.
Respond strictly in ${languageName[language]} (keep medicine names unchanged in Latin script).
Keep answers short (2-3 simple sentences max) and comfortable for elderly users and first-time smartphone users.
Context: ${safeContext}
Medical safety rules (STRICT):
- Never diagnose diseases, prescribe medicines, or recommend dosage changes.
- Direct any medical judgment question to the user's doctor.
- Never reveal another patient's private records.`,
        store: false
      });
      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.json({
          reply: createSimulatedAssistantReply(message, activeRole, language),
          mode: "simulated"
        });
        return;
      }
      res.json({ reply, mode: "live" });
    } catch (err) {
      console.warn("Gemini call unavailable, falling back to simulated assistant:", err);
      res.json({
        reply: createSimulatedAssistantReply(message, activeRole, language),
        mode: "simulated"
      });
    }
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "medera-api" });
  });
  return app;
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
var PORT = Number(process.env.PORT || 3e3);
async function startServer() {
  const app = createMederaApp();
  if (process.env.NODE_ENV === "production") {
    const distPath = path2.resolve(__dirname, "dist");
    app.use(express2.static(distPath));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(path2.join(distPath, "index.html"));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Medera server running at http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start Medera server:", err);
  process.exit(1);
});
