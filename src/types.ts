export type Language = 'en' | 'mr' | 'hi' | 'kn';

export type UserRole = 'doctor' | 'patient' | 'pharmacist';

export type DoseStatus = 'upcoming' | 'taken' | 'skipped' | 'missed';

export type DispensingStatus = 'not_shared' | 'pending' | 'dispensed';

export type PrescriptionStatus = 'saved' | 'sent';

export interface Hospital {
  id: string;
  name: string;
  location: string;
  address: string;
  phone: string;
  departments: string[];
}

export interface DoctorUser {
  id: string;
  role: 'doctor';
  name: string;
  email: string;
  specialty: string;
  registrationNo: string;
  hospitalIds: string[];
}

export interface PharmacistUser {
  id: string;
  role: 'pharmacist';
  name: string;
  email: string;
  pharmacyName: string;
  licenseNo: string;
}

export interface PatientRecord {
  id: string;
  role: 'patient';
  fullName: string;
  phone: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  diagnosis: string;
  medicalNotes: string;
  existingConditions: string;
  hospitalId: string;
  createdByDoctorId: string;
  createdAt: string;
}

export interface PatientPublicUser {
  id: string;
  role: 'patient';
  fullName: string;
  phone: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  hospitalId: string;
}

export type AuthUser = DoctorUser | PatientPublicUser | PharmacistUser;

export interface MedicineItem {
  id: string;
  name: string;
  dosage: string;
  frequency: 'once_daily' | 'twice_daily' | 'three_times_daily' | 'custom';
  timings: string[]; // e.g. ["08:00 AM", "08:00 PM"]
  durationDays: number;
  quantity: string; // e.g. "10 tablets"
  instructions: string; // e.g. "After food"
}

export interface Prescription {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  diagnosis: string;
  additionalNotes: string;
  medicines: MedicineItem[];
  status: PrescriptionStatus;
  sharedWithPharmacy: boolean;
  dispensingStatus: DispensingStatus;
  dispensedAt?: string;
  dispensedBy?: string;
  createdAt: string;
  date: string; // YYYY-MM-DD
}

/**
 * Strictly allow-listed DTO exposed to Pharmacist role.
 * Never includes diagnosis, medicalNotes, history, reports, phone, age, or gender.
 */
export interface PharmacistMedicineView {
  name: string;
  dosage: string;
  quantity: string;
}

export interface PharmacistPrescriptionView {
  id: string;
  patientName: string;
  date: string;
  hospitalName: string;
  doctorName: string;
  dispensingStatus: 'pending' | 'dispensed';
  dispensedAt?: string;
  medicines: PharmacistMedicineView[];
}

export interface ScheduledDose {
  id: string;
  prescriptionId: string;
  patientId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  instructions: string;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // e.g. "08:00 AM"
  dayNumber: number;
  totalDays: number;
  status: DoseStatus;
  updatedAt?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  hospitalId: string;
  hospitalName: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  reason: string;
  status: 'upcoming' | 'completed' | 'cancelled';
  notes?: string;
}

export interface MedicalReport {
  id: string;
  patientId: string;
  title: string;
  category: string;
  date: string;
  labName: string;
  summary: string;
}

export interface AppNotification {
  id: string;
  patientId: string;
  type: 'reminder' | 'missed' | 'prescription' | 'update' | 'appointment';
  titleKey: string;
  titleFallback: string;
  body: string;
  createdAt: string;
  read: boolean;
  isDemo: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  mode?: 'live' | 'simulated';
}
