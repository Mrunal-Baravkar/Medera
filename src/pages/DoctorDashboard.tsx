import {
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';
import {apiRequest, ApiError} from '../lib/api';
import type {
  Appointment,
  DoctorUser,
  Hospital,
  MedicalReport,
  MedicineItem,
  PatientRecord,
  Prescription,
} from '../types';

type DoctorSection =
  | 'overview'
  | 'patients'
  | 'add_patient'
  | 'prescriptions'
  | 'appointments'
  | 'records'
  | 'settings';

interface DoctorDashboardProps {
  user: DoctorUser;
  onLogout: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_TIMINGS: Record<MedicineItem['frequency'], string[]> = {
  once_daily: ['08:00 AM'],
  twice_daily: ['09:00 AM', '08:00 PM'],
  three_times_daily: ['08:00 AM', '02:00 PM', '09:00 PM'],
  custom: ['08:00 AM'],
};

function makeEmptyMedicine(): {
  name: string;
  dosage: string;
  frequency: MedicineItem['frequency'];
  timingsText: string;
  durationDays: number;
  quantity: string;
  instructions: string;
} {
  return {
    name: '',
    dosage: '',
    frequency: 'twice_daily',
    timingsText: '09:00 AM, 08:00 PM',
    durationDays: 5,
    quantity: '10 tablets',
    instructions: 'After food',
  };
}

export function DoctorDashboard({user, onLogout, onToast}: DoctorDashboardProps) {
  const {t} = useI18n();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [showAddHospital, setShowAddHospital] = useState(false);
  const [newHospital, setNewHospital] = useState({name: '', location: '', address: '', phone: ''});

  const [section, setSection] = useState<DoctorSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalPatients: 0,
    activePrescriptions: 0,
    todayAppointments: 0,
    upcomingFollowUps: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [allPatients, setAllPatients] = useState<PatientRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<MedicalReport[]>([]);

  // Patient search & profile drawer
  const [patientQuery, setPatientQuery] = useState('');
  const [activeProfile, setActiveProfile] = useState<{
    patient: PatientRecord;
    prescriptions: Prescription[];
    appointments: Appointment[];
    reports: MedicalReport[];
  } | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editPatientForm, setEditPatientForm] = useState({
    fullName: '',
    phone: '',
    age: 30,
    gender: 'Female' as 'Female' | 'Male' | 'Other',
    diagnosis: '',
    medicalNotes: '',
    existingConditions: '',
  });

  // Add patient form
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    phone: '',
    age: '',
    gender: 'Female' as 'Female' | 'Male' | 'Other',
    diagnosis: '',
    medicalNotes: '',
    existingConditions: '',
  });

  // Prescription builder state
  const [rxPatientId, setRxPatientId] = useState('');
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxMeds, setRxMeds] = useState([makeEmptyMedicine()]);
  const [showRxBuilder, setShowRxBuilder] = useState(false);

  // Follow-up appointment form
  const [apptForm, setApptForm] = useState({
    patientId: '',
    date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    time: '10:30 AM',
    reason: 'Follow-up consultation',
  });

  const loadHospitals = useCallback(async () => {
    try {
      const res = await apiRequest<{hospitals: Hospital[]}>('/api/doctor/hospitals');
      setHospitals(res.hospitals);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not load hospitals');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  const loadWorkspace = useCallback(
    async (hospitalId: string) => {
      setLoading(true);
      try {
        const [ov, pat, allPat, rx, appts, recs] = await Promise.all([
          apiRequest<{
            stats: typeof stats;
            todayAppointments: Appointment[];
            recentPrescriptions: Prescription[];
          }>(`/api/doctor/overview?hospitalId=${encodeURIComponent(hospitalId)}`),
          apiRequest<{patients: PatientRecord[]}>(
            `/api/doctor/patients?hospitalId=${encodeURIComponent(hospitalId)}`,
          ),
          apiRequest<{patients: PatientRecord[]}>('/api/doctor/patients?allHospitals=true'),
          apiRequest<{prescriptions: Prescription[]}>(
            `/api/doctor/prescriptions?hospitalId=${encodeURIComponent(hospitalId)}`,
          ),
          apiRequest<{appointments: Appointment[]}>(
            `/api/doctor/appointments?hospitalId=${encodeURIComponent(hospitalId)}`,
          ),
          apiRequest<{reports: MedicalReport[]}>('/api/doctor/records'),
        ]);
        setStats(ov.stats);
        setTodayAppointments(ov.todayAppointments);
        setPatients(pat.patients);
        setAllPatients(allPat.patients);
        setPrescriptions(rx.prescriptions);
        setAppointments(appts.appointments);
        setReports(recs.reports);
      } catch (err) {
        onToast('error', err instanceof ApiError ? err.message : 'Could not load dashboard data');
      } finally {
        setLoading(false);
      }
    },
    [onToast],
  );

  useEffect(() => {
    loadHospitals();
  }, [loadHospitals]);

  useEffect(() => {
    if (selectedHospital) {
      loadWorkspace(selectedHospital.id);
    }
  }, [selectedHospital, loadWorkspace]);

  const handleAddHospital = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{hospital: Hospital}>('/api/doctor/hospitals', {
        method: 'POST',
        body: JSON.stringify(newHospital),
      });
      setHospitals((prev) => [...prev, res.hospital]);
      setNewHospital({name: '', location: '', address: '', phone: ''});
      setShowAddHospital(false);
      setSelectedHospital(res.hospital);
      onToast('success', `${res.hospital.name} added.`);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not add hospital');
    }
  };

  const handleSavePatient = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedHospital) return;
    try {
      const res = await apiRequest<{patient: PatientRecord}>('/api/doctor/patients', {
        method: 'POST',
        body: JSON.stringify({
          ...patientForm,
          age: Number(patientForm.age),
          hospitalId: selectedHospital.id,
        }),
      });
      onToast('success', t('docPatientSavedMsg'));
      setPatientForm({
        fullName: '',
        phone: '',
        age: '',
        gender: 'Female',
        diagnosis: '',
        medicalNotes: '',
        existingConditions: '',
      });
      await loadWorkspace(selectedHospital.id);
      setRxPatientId(res.patient.id);
      setRxDiagnosis(res.patient.diagnosis);
      setSection('patients');
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not save patient');
    }
  };

  const openPatientProfile = async (patientId: string) => {
    try {
      const res = await apiRequest<{
        patient: PatientRecord;
        prescriptions: Prescription[];
        appointments: Appointment[];
        reports: MedicalReport[];
      }>(`/api/doctor/patients/${encodeURIComponent(patientId)}`);
      setActiveProfile(res);
      setEditingProfile(false);
      setEditPatientForm({
        fullName: res.patient.fullName,
        phone: res.patient.phone,
        age: res.patient.age,
        gender: res.patient.gender,
        diagnosis: res.patient.diagnosis,
        medicalNotes: res.patient.medicalNotes,
        existingConditions: res.patient.existingConditions,
      });
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not open patient profile');
    }
  };

  const handleUpdatePatient = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !selectedHospital) return;
    try {
      const res = await apiRequest<{patient: PatientRecord}>(
        `/api/doctor/patients/${encodeURIComponent(activeProfile.patient.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(editPatientForm),
        },
      );
      setActiveProfile((prev) => (prev ? {...prev, patient: res.patient} : null));
      setEditingProfile(false);
      onToast('success', t('docPatientUpdatedMsg'));
      await loadWorkspace(selectedHospital.id);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not update patient');
    }
  };

  const handleCreatePrescription = async (opts: {sendToPatient: boolean; shareWithPharmacy: boolean}) => {
    if (!selectedHospital) return;
    if (!rxPatientId) {
      onToast('error', t('docSelectPatient'));
      return;
    }
    const formattedMeds = rxMeds.map((m) => ({
      name: m.name.trim(),
      dosage: m.dosage.trim(),
      frequency: m.frequency,
      timings: m.timingsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      durationDays: Number(m.durationDays) || 5,
      quantity: m.quantity.trim(),
      instructions: m.instructions.trim(),
    }));
    try {
      await apiRequest('/api/doctor/prescriptions', {
        method: 'POST',
        body: JSON.stringify({
          patientId: rxPatientId,
          hospitalId: selectedHospital.id,
          diagnosis: rxDiagnosis,
          additionalNotes: rxNotes,
          medicines: formattedMeds,
          sendToPatient: opts.sendToPatient,
          shareWithPharmacy: opts.shareWithPharmacy,
        }),
      });
      onToast('success', opts.sendToPatient ? t('docRxSentMsg') : t('docRxCreatedMsg'));
      setRxNotes('');
      setRxMeds([makeEmptyMedicine()]);
      setShowRxBuilder(false);
      await loadWorkspace(selectedHospital.id);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not create prescription');
    }
  };

  const handleShareExistingRx = async (
    rxId: string,
    opts: {sendToPatient?: boolean; shareWithPharmacy?: boolean},
  ) => {
    if (!selectedHospital) return;
    try {
      await apiRequest(`/api/doctor/prescriptions/${encodeURIComponent(rxId)}/share`, {
        method: 'PATCH',
        body: JSON.stringify(opts),
      });
      onToast('success', opts.sendToPatient ? t('docRxSentMsg') : 'Shared with pharmacy.');
      await loadWorkspace(selectedHospital.id);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not update prescription');
    }
  };

  const handleScheduleAppointment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedHospital || !apptForm.patientId) return;
    try {
      await apiRequest('/api/doctor/appointments', {
        method: 'POST',
        body: JSON.stringify({
          ...apptForm,
          hospitalId: selectedHospital.id,
        }),
      });
      onToast('success', t('docApptScheduledMsg'));
      setApptForm((prev) => ({...prev, reason: 'Follow-up consultation'}));
      await loadWorkspace(selectedHospital.id);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not schedule appointment');
    }
  };

  // ---------- HOSPITAL SELECTION GATE ----------
  if (!selectedHospital) {
    const filteredHospitals = hospitals.filter(
      (h) =>
        h.name.toLowerCase().includes(hospitalSearch.toLowerCase()) ||
        h.location.toLowerCase().includes(hospitalSearch.toLowerCase()),
    );

    return (
      <div className="min-h-screen bg-[#F8FAF6] flex flex-col">
        <header className="max-w-6xl w-full mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-4 border-b border-[#E5ECE2]">
          <MederaLogo />
          <div className="flex items-center gap-3">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-lg border border-[#DDE6DA] bg-white text-sm font-medium text-[#243B2B] hover:bg-[#E6F0E5]/60 inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-5 sm:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#4F7148]">{user.name}</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-[#1A2B1F] tracking-tight">
                {t('selectHospitalTitle')}
              </h1>
              <p className="mt-2 text-[#5B6B60]">{t('selectHospitalSub')}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddHospital(true)}
              className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addHospitalBtn')}</span>
            </button>
          </div>

          <div className="mt-8 relative max-w-md">
            <Search className="w-4 h-4 text-[#5B6B60] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={hospitalSearch}
              onChange={(e) => setHospitalSearch(e.target.value)}
              placeholder={t('searchHospitalPlaceholder')}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#DDE6DA] bg-white text-sm focus:outline-none focus:border-[#6B8F63]"
            />
          </div>

          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredHospitals.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setSelectedHospital(h)}
                className="text-left rounded-2xl bg-white border border-[#DDE6DA] p-6 hover:border-[#6B8F63] hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-start gap-4">
                  <span className="w-12 h-12 rounded-2xl bg-[#E6F0E5] inline-flex items-center justify-center text-[#243B2B] shrink-0">
                    <Building2 className="w-6 h-6" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#1A2B1F]">{h.name}</h2>
                    <p className="mt-1 text-sm text-[#4F7148] inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{h.location}</span>
                    </p>
                    <p className="mt-2 text-xs text-[#5B6B60] leading-relaxed">{h.address}</p>
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-[#EDF2EC] flex items-center justify-between text-sm font-semibold text-[#243B2B]">
                  <span>{t('enterDashboardBtn')}</span>
                  <span>→</span>
                </div>
              </button>
            ))}
          </div>

          {!loading && filteredHospitals.length === 0 && (
            <p className="mt-8 text-sm text-[#5B6B60]">{t('noResults')}</p>
          )}
        </main>

        {/* Add Hospital Modal */}
        {showAddHospital && (
          <div className="fixed inset-0 z-50 bg-[#1A2B1F]/40 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-[#DDE6DA] p-6 shadow-xl animate-scale-in">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-[#1A2B1F]">{t('addHospitalBtn')}</h2>
                <button
                  type="button"
                  onClick={() => setShowAddHospital(false)}
                  className="p-1.5 rounded-lg hover:bg-[#F8FAF6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleAddHospital} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t('hospitalNameLabel')}</label>
                  <input
                    required
                    type="text"
                    value={newHospital.name}
                    onChange={(e) => setNewHospital((s) => ({...s, name: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] px-3.5 py-2.5 text-sm bg-[#F8FAF6]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('hospitalLocationLabel')}</label>
                  <input
                    required
                    type="text"
                    value={newHospital.location}
                    onChange={(e) => setNewHospital((s) => ({...s, location: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] px-3.5 py-2.5 text-sm bg-[#F8FAF6]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('hospitalAddressLabel')}</label>
                  <input
                    type="text"
                    value={newHospital.address}
                    onChange={(e) => setNewHospital((s) => ({...s, address: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] px-3.5 py-2.5 text-sm bg-[#F8FAF6]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('hospitalPhoneLabel')}</label>
                  <input
                    type="text"
                    value={newHospital.phone}
                    onChange={(e) => setNewHospital((s) => ({...s, phone: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] px-3.5 py-2.5 text-sm bg-[#F8FAF6]"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddHospital(false)}
                    className="px-4 py-2 rounded-lg border border-[#DDE6DA] text-sm cursor-pointer"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#243B2B] text-white text-sm font-medium cursor-pointer"
                  >
                    {t('save')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const navItems: Array<{id: DoctorSection; label: string; icon: typeof LayoutDashboard}> = [
    {id: 'overview', label: t('docNavOverview'), icon: LayoutDashboard},
    {id: 'patients', label: t('docNavPatients'), icon: Users},
    {id: 'add_patient', label: t('docNavAddPatient'), icon: UserPlus},
    {id: 'prescriptions', label: t('docNavPrescriptions'), icon: ClipboardList},
    {id: 'appointments', label: t('docNavAppointments'), icon: CalendarClock},
    {id: 'records', label: t('docNavRecords'), icon: FileText},
    {id: 'settings', label: t('docNavSettings'), icon: Settings},
  ];

  const filteredPatients = patients.filter(
    (p) =>
      p.fullName.toLowerCase().includes(patientQuery.toLowerCase()) ||
      p.phone.includes(patientQuery) ||
      p.diagnosis.toLowerCase().includes(patientQuery.toLowerCase()),
  );

  const dispensingLabel = (status: Prescription['dispensingStatus']) => {
    if (status === 'dispensed') return {text: t('dispensed'), cls: 'bg-[#E6F0E5] text-[#2C6E49]'};
    if (status === 'pending') return {text: t('pending'), cls: 'bg-[#FBF3DF] text-[#7B5B17]'};
    return {text: t('notShared'), cls: 'bg-[#EEF1EE] text-[#4F5B54]'};
  };

  return (
    <div className="min-h-screen bg-[#F8FAF6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#DCE8DA] border-r border-[#CEDCC9] p-5 shrink-0 sticky top-0 h-screen">
        <div className="px-2 pb-6">
          <MederaLogo />
        </div>

        <nav className="flex-1 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#1A2B1F] shadow-sm font-semibold'
                    : 'text-[#314A38] hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#C5D5C1] space-y-2">
          <button
            type="button"
            onClick={() => setSelectedHospital(null)}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-[#314A38] hover:bg-white/60 cursor-pointer"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{t('switchHospital')}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-[#314A38] hover:bg-white/60 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1A2B1F]/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-68 max-w-[82%] bg-[#DCE8DA] p-5 flex flex-col h-full">
            <div className="flex items-center justify-between pb-5">
              <MederaLogo />
              <button type="button" onClick={() => setMobileNavOpen(false)} className="p-1.5 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium ${
                      active ? 'bg-white text-[#1A2B1F] shadow-sm' : 'text-[#314A38]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-[#C5D5C1] space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setSelectedHospital(null);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-[#314A38]"
              >
                <Building2 className="w-4 h-4" />
                <span>{t('switchHospital')}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-[#314A38]"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('logout')}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E5ECE2] px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#DDE6DA] text-[#243B2B]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="font-display font-semibold text-sm sm:text-base text-[#1A2B1F] truncate">
                {selectedHospital.name}
              </p>
              <p className="text-xs text-[#5B6B60] truncate hidden sm:block">
                {selectedHospital.location} · {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedHospital(null)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DDE6DA] text-xs font-medium text-[#243B2B] hover:bg-[#E6F0E5]/60 cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{t('switchHospital')}</span>
            </button>
            <LanguageSelector compact />
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-7 pb-24">
          {/* OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-8 animate-fade-up">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B1F]">
                    {t('docNavOverview')}
                  </h1>
                  <p className="text-sm text-[#5B6B60] mt-1">{selectedHospital.name}</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSection('add_patient')}
                    className="px-4 py-2.5 rounded-full border border-[#DDE6DA] bg-white text-sm font-medium text-[#243B2B] hover:bg-[#E6F0E5]/60 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t('docAddPatientBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowRxBuilder(true);
                      setSection('prescriptions');
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t('docCreateRxBtn')}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {label: t('docStatPatients'), value: stats.totalPatients},
                  {label: t('docStatPrescriptions'), value: stats.activePrescriptions},
                  {label: t('docStatTodayAppts'), value: stats.todayAppointments},
                  {label: t('docStatFollowUps'), value: stats.upcomingFollowUps},
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
                    <p className="text-xs font-medium text-[#5B6B60]">{stat.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold text-[#1A2B1F] tabular-nums">
                      {loading ? '—' : stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E2EAE0] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-semibold text-[#1A2B1F]">{t('docTodaySchedule')}</h2>
                    <button
                      type="button"
                      onClick={() => setSection('appointments')}
                      className="text-xs font-semibold text-[#4F7148] hover:text-[#243B2B] cursor-pointer"
                    >
                      {t('view')} →
                    </button>
                  </div>
                  {todayAppointments.length === 0 ? (
                    <p className="text-sm text-[#5B6B60] py-6">{t('noResults')}</p>
                  ) : (
                    <div className="divide-y divide-[#EDF2EC]">
                      {todayAppointments.map((a) => (
                        <div key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-[#1A2B1F] truncate">{a.patientName}</p>
                            <p className="text-xs text-[#5B6B60] truncate mt-0.5">{a.reason}</p>
                          </div>
                          <span className="text-xs font-medium text-[#243B2B] bg-[#E6F0E5] px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                            {a.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-6 rounded-2xl bg-white border border-[#E2EAE0] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-semibold text-[#1A2B1F]">{t('docRecentRx')}</h2>
                    <button
                      type="button"
                      onClick={() => setSection('prescriptions')}
                      className="text-xs font-semibold text-[#4F7148] hover:text-[#243B2B] cursor-pointer"
                    >
                      {t('view')} →
                    </button>
                  </div>
                  {prescriptions.length === 0 ? (
                    <p className="text-sm text-[#5B6B60] py-6">{t('noResults')}</p>
                  ) : (
                    <div className="divide-y divide-[#EDF2EC]">
                      {prescriptions.slice(0, 4).map((rx) => {
                        const ds = dispensingLabel(rx.dispensingStatus);
                        return (
                          <div key={rx.id} className="py-3.5 flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-[#1A2B1F] truncate">{rx.patientName}</p>
                              <p className="text-xs text-[#5B6B60] truncate mt-0.5 font-mono">
                                {rx.id} · {rx.medicines.length} meds
                              </p>
                            </div>
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-lg shrink-0 ${ds.cls}`}>
                              {ds.text}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PATIENTS LIST */}
          {section === 'patients' && (
            <div className="space-y-6 animate-fade-up">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavPatients')}</h1>
                <button
                  type="button"
                  onClick={() => setSection('add_patient')}
                  className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] inline-flex items-center gap-2 cursor-pointer self-start"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t('docAddPatientBtn')}</span>
                </button>
              </div>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#5B6B60] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={patientQuery}
                  onChange={(e) => setPatientQuery(e.target.value)}
                  placeholder={t('docSearchPatients')}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-[#DDE6DA] bg-white text-sm focus:outline-none focus:border-[#6B8F63]"
                />
              </div>

              {filteredPatients.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2EAE0] p-10 text-center">
                  <p className="text-sm text-[#5B6B60]">{t('docNoPatients')}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPatients.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white border border-[#E2EAE0] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display font-semibold text-base text-[#1A2B1F]">{p.fullName}</h3>
                          <span className="text-xs font-mono text-[#5B6B60]">{p.id}</span>
                        </div>
                        <p className="text-xs text-[#5B6B60] mt-1 tabular-nums">
                          {p.phone} · {p.age} yrs · {p.gender}
                        </p>
                        <p className="text-sm text-[#38453C] mt-3">{p.diagnosis}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-[#EDF2EC]">
                        <button
                          type="button"
                          onClick={() => openPatientProfile(p.id)}
                          className="px-3.5 py-2 rounded-lg bg-[#E6F0E5] text-[#243B2B] text-xs font-semibold hover:bg-[#D2E2CE] cursor-pointer"
                        >
                          {t('docPatientProfile')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRxPatientId(p.id);
                            setRxDiagnosis(p.diagnosis);
                            setShowRxBuilder(true);
                            setSection('prescriptions');
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#243B2B] text-white text-xs font-semibold hover:bg-[#35543E] cursor-pointer"
                        >
                          {t('docCreateRxBtn')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADD PATIENT */}
          {section === 'add_patient' && (
            <div className="max-w-2xl animate-fade-up">
              <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavAddPatient')}</h1>
              <p className="text-sm text-[#5B6B60] mt-1">{selectedHospital.name}</p>

              <form
                onSubmit={handleSavePatient}
                className="mt-6 rounded-2xl bg-white border border-[#E2EAE0] p-6 sm:p-7 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pat-name" className="block text-sm font-medium mb-1.5">
                      {t('docFullName')} *
                    </label>
                    <input
                      id="pat-name"
                      required
                      type="text"
                      value={patientForm.fullName}
                      onChange={(e) => setPatientForm((f) => ({...f, fullName: e.target.value}))}
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="pat-phone" className="block text-sm font-medium mb-1.5">
                      {t('phoneLabel')} *
                    </label>
                    <input
                      id="pat-phone"
                      required
                      type="tel"
                      placeholder="9820123456"
                      value={patientForm.phone}
                      onChange={(e) => setPatientForm((f) => ({...f, phone: e.target.value}))}
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pat-age" className="block text-sm font-medium mb-1.5">
                      {t('docAge')} *
                    </label>
                    <input
                      id="pat-age"
                      required
                      min={0}
                      max={125}
                      type="number"
                      value={patientForm.age}
                      onChange={(e) => setPatientForm((f) => ({...f, age: e.target.value}))}
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="pat-gender" className="block text-sm font-medium mb-1.5">
                      {t('docGender')}
                    </label>
                    <select
                      id="pat-gender"
                      value={patientForm.gender}
                      onChange={(e) =>
                        setPatientForm((f) => ({...f, gender: e.target.value as 'Female' | 'Male' | 'Other'}))
                      }
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                    >
                      <option value="Female">{t('docFemale')}</option>
                      <option value="Male">{t('docMale')}</option>
                      <option value="Other">{t('docOther')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="pat-dx" className="block text-sm font-medium mb-1.5">
                    {t('docDiagnosis')} *
                  </label>
                  <input
                    id="pat-dx"
                    required
                    type="text"
                    value={patientForm.diagnosis}
                    onChange={(e) => setPatientForm((f) => ({...f, diagnosis: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="pat-notes" className="block text-sm font-medium mb-1.5">
                    {t('docMedicalNotes')}
                  </label>
                  <textarea
                    id="pat-notes"
                    rows={3}
                    value={patientForm.medicalNotes}
                    onChange={(e) => setPatientForm((f) => ({...f, medicalNotes: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white resize-none"
                  />
                </div>

                <div>
                  <label htmlFor="pat-cond" className="block text-sm font-medium mb-1.5">
                    {t('docExistingConditions')}
                  </label>
                  <input
                    id="pat-cond"
                    type="text"
                    value={patientForm.existingConditions}
                    onChange={(e) => setPatientForm((f) => ({...f, existingConditions: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full bg-[#243B2B] text-white text-sm font-semibold hover:bg-[#35543E] cursor-pointer"
                  >
                    {t('docSavePatient')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* PRESCRIPTIONS */}
          {section === 'prescriptions' && (
            <div className="space-y-6 animate-fade-up">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavPrescriptions')}</h1>
                <button
                  type="button"
                  onClick={() => setShowRxBuilder((v) => !v)}
                  className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] inline-flex items-center gap-2 cursor-pointer self-start"
                >
                  {showRxBuilder ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showRxBuilder ? t('close') : t('docCreateRxBtn')}</span>
                </button>
              </div>

              {showRxBuilder && (
                <div className="rounded-2xl bg-white border border-[#A8C3A0] p-6 sm:p-7 space-y-5">
                  <h2 className="font-display text-lg font-semibold text-[#1A2B1F]">{t('docCreateRxBtn')}</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="rx-patient" className="block text-sm font-medium mb-1.5">
                        {t('docSelectPatient')} *
                      </label>
                      <select
                        id="rx-patient"
                        value={rxPatientId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setRxPatientId(id);
                          const pat = allPatients.find((p) => p.id === id);
                          if (pat && !rxDiagnosis) setRxDiagnosis(pat.diagnosis);
                        }}
                        className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm"
                      >
                        <option value="">{t('docSelectPatient')}</option>
                        {allPatients.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.fullName} ({p.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="rx-dx" className="block text-sm font-medium mb-1.5">
                        {t('docDiagnosis')} *
                      </label>
                      <input
                        id="rx-dx"
                        type="text"
                        value={rxDiagnosis}
                        onChange={(e) => setRxDiagnosis(e.target.value)}
                        className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    {rxMeds.map((med, idx) => (
                      <div key={idx} className="rounded-xl bg-[#F8FAF6] border border-[#E2EAE0] p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#4F7148]">
                            Medicine {idx + 1}
                          </span>
                          {rxMeds.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setRxMeds((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-xs text-[#9C3A36] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{t('docRemoveMed')}</span>
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-medium mb-1">{t('docMedicineName')} *</label>
                            <input
                              type="text"
                              placeholder="Paracetamol"
                              value={med.name}
                              onChange={(e) =>
                                setRxMeds((prev) =>
                                  prev.map((m, i) => (i === idx ? {...m, name: e.target.value} : m)),
                                )
                              }
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">{t('docDosage')} *</label>
                            <input
                              type="text"
                              placeholder="500 mg"
                              value={med.dosage}
                              onChange={(e) =>
                                setRxMeds((prev) =>
                                  prev.map((m, i) => (i === idx ? {...m, dosage: e.target.value} : m)),
                                )
                              }
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">{t('docFrequency')}</label>
                            <select
                              value={med.frequency}
                              onChange={(e) => {
                                const freq = e.target.value as MedicineItem['frequency'];
                                setRxMeds((prev) =>
                                  prev.map((m, i) =>
                                    i === idx
                                      ? {...m, frequency: freq, timingsText: DEFAULT_TIMINGS[freq].join(', ')}
                                      : m,
                                  ),
                                );
                              }}
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm"
                            >
                              <option value="once_daily">{t('docFreqOnce')}</option>
                              <option value="twice_daily">{t('docFreqTwice')}</option>
                              <option value="three_times_daily">{t('docFreqThree')}</option>
                              <option value="custom">{t('docFreqCustom')}</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium mb-1">{t('docTimings')}</label>
                            <input
                              type="text"
                              placeholder="08:00 AM, 08:00 PM"
                              value={med.timingsText}
                              onChange={(e) =>
                                setRxMeds((prev) =>
                                  prev.map((m, i) => (i === idx ? {...m, timingsText: e.target.value} : m)),
                                )
                              }
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">{t('docDuration')}</label>
                            <input
                              type="number"
                              min={1}
                              max={30}
                              value={med.durationDays}
                              onChange={(e) =>
                                setRxMeds((prev) =>
                                  prev.map((m, i) => (i === idx ? {...m, durationDays: Number(e.target.value)} : m)),
                                )
                              }
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">{t('docQuantity')}</label>
                            <input
                              type="text"
                              placeholder="10 tablets"
                              value={med.quantity}
                              onChange={(e) =>
                                setRxMeds((prev) =>
                                  prev.map((m, i) => (i === idx ? {...m, quantity: e.target.value} : m)),
                                )
                              }
                              className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium mb-1">{t('docInstructions')}</label>
                          <input
                            type="text"
                            placeholder="After food with water"
                            value={med.instructions}
                            onChange={(e) =>
                              setRxMeds((prev) =>
                                prev.map((m, i) => (i === idx ? {...m, instructions: e.target.value} : m)),
                              )
                            }
                            className="w-full rounded-lg border border-[#DDE6DA] bg-white px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => setRxMeds((prev) => [...prev, makeEmptyMedicine()])}
                      className="px-4 py-2 rounded-lg border border-dashed border-[#8BAE82] text-sm font-medium text-[#243B2B] hover:bg-[#E6F0E5]/50 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t('docAddAnotherMed')}</span>
                    </button>
                  </div>

                  <div>
                    <label htmlFor="rx-notes" className="block text-sm font-medium mb-1.5">
                      {t('docAdditionalNotes')}
                    </label>
                    <textarea
                      id="rx-notes"
                      rows={2}
                      value={rxNotes}
                      onChange={(e) => setRxNotes(e.target.value)}
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E5ECE2]">
                    <button
                      type="button"
                      onClick={() => handleCreatePrescription({sendToPatient: false, shareWithPharmacy: false})}
                      className="px-4 py-2.5 rounded-full border border-[#DDE6DA] bg-white text-sm font-medium text-[#243B2B] hover:bg-[#F8FAF6] cursor-pointer"
                    >
                      {t('docSaveOnly')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreatePrescription({sendToPatient: true, shareWithPharmacy: false})}
                      className="px-5 py-2.5 rounded-full bg-[#E6F0E5] text-[#243B2B] text-sm font-semibold hover:bg-[#D2E2CE] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{t('docSaveAndSend')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreatePrescription({sendToPatient: true, shareWithPharmacy: true})}
                      className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-semibold hover:bg-[#35543E] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{t('docSendToBoth')}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {prescriptions.map((rx) => {
                  const ds = dispensingLabel(rx.dispensingStatus);
                  return (
                    <div key={rx.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-6">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-semibold text-base text-[#1A2B1F]">{rx.patientName}</h3>
                            <span className="text-xs font-mono text-[#5B6B60]">{rx.id}</span>
                          </div>
                          <p className="text-sm text-[#4A5A4E] mt-1">
                            {rx.diagnosis} · {rx.date}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${rx.status === 'sent' ? 'bg-[#E6F0E5] text-[#2C6E49]' : 'bg-[#EEF1EE] text-[#4F5B54]'}`}>
                            {rx.status === 'sent' ? t('sent') : t('saved')}
                          </span>
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${ds.cls}`}>
                            {t('patPharmacyStatus')}: {ds.text}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 divide-y divide-[#EDF2EC] border-t border-[#EDF2EC]">
                        {rx.medicines.map((m) => (
                          <div key={m.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm">
                            <div>
                              <span className="font-semibold text-[#1A2B1F]">{m.name}</span>{' '}
                              <span className="text-[#4F7148]">{m.dosage}</span>
                              <span className="text-[#5B6B60] text-xs ml-2">
                                {m.quantity} · {m.instructions}
                              </span>
                            </div>
                            <span className="text-xs text-[#38453C] tabular-nums">
                              {m.timings.join(', ')} ({m.durationDays}d)
                            </span>
                          </div>
                        ))}
                      </div>

                      {(rx.status !== 'sent' || !rx.sharedWithPharmacy) && (
                        <div className="mt-4 pt-3 border-t border-[#EDF2EC] flex flex-wrap gap-2">
                          {rx.status !== 'sent' && (
                            <button
                              type="button"
                              onClick={() => handleShareExistingRx(rx.id, {sendToPatient: true})}
                              className="px-3.5 py-1.5 rounded-lg bg-[#E6F0E5] text-[#243B2B] text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{t('docSaveAndSend')}</span>
                            </button>
                          )}
                          {!rx.sharedWithPharmacy && (
                            <button
                              type="button"
                              onClick={() => handleShareExistingRx(rx.id, {shareWithPharmacy: true})}
                              className="px-3.5 py-1.5 rounded-lg bg-[#243B2B] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>{t('docSharePharmacy')}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* APPOINTMENTS */}
          {section === 'appointments' && (
            <div className="space-y-6 animate-fade-up">
              <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavAppointments')}</h1>

              <form
                onSubmit={handleScheduleAppointment}
                className="rounded-2xl bg-white border border-[#E2EAE0] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docSelectPatient')}</label>
                  <select
                    required
                    value={apptForm.patientId}
                    onChange={(e) => setApptForm((a) => ({...a, patientId: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-3 py-2.5 text-sm"
                  >
                    <option value="">{t('docSelectPatient')}</option>
                    {allPatients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docApptDate')}</label>
                  <input
                    required
                    type="date"
                    value={apptForm.date}
                    onChange={(e) => setApptForm((a) => ({...a, date: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-3 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docApptTime')}</label>
                  <input
                    required
                    type="text"
                    value={apptForm.time}
                    onChange={(e) => setApptForm((a) => ({...a, time: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-3 py-2.5 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docApptReason')}</label>
                  <input
                    required
                    type="text"
                    value={apptForm.reason}
                    onChange={(e) => setApptForm((a) => ({...a, reason: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-3 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] cursor-pointer"
                >
                  {t('docScheduleFollowUp')}
                </button>
              </form>

              <div className="rounded-2xl bg-white border border-[#E2EAE0] divide-y divide-[#EDF2EC]">
                {appointments.map((a) => (
                  <div key={a.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-[#1A2B1F]">{a.patientName}</p>
                      <p className="text-xs text-[#5B6B60] mt-0.5">{a.reason}</p>
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <span className="tabular-nums text-[#38453C]">
                        {a.date} · {a.time}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-lg font-medium ${
                          a.status === 'completed'
                            ? 'bg-[#E6F0E5] text-[#2C6E49]'
                            : 'bg-[#FBF3DF] text-[#7B5B17]'
                        }`}
                      >
                        {a.status === 'completed' ? t('completed') : t('upcoming')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MEDICAL RECORDS */}
          {section === 'records' && (
            <div className="space-y-6 animate-fade-up">
              <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavRecords')}</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reports.map((r) => {
                  const pat = allPatients.find((p) => p.id === r.patientId);
                  return (
                    <div key={r.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-semibold text-base text-[#1A2B1F]">{r.title}</h3>
                        <span className="text-xs font-mono text-[#5B6B60]">{r.date}</span>
                      </div>
                      <p className="text-xs text-[#4F7148] mt-1">
                        {pat?.fullName || r.patientId} · {r.category} · {r.labName}
                      </p>
                      <p className="text-sm text-[#4A5A4E] mt-3 leading-relaxed">{r.summary}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="max-w-2xl space-y-6 animate-fade-up">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{t('docNavSettings')}</h1>
                <p className="text-sm text-[#5B6B60] mt-1">{t('docSettingsSub')}</p>
              </div>
              <div className="rounded-2xl bg-white border border-[#E2EAE0] p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <img
                    src="/src/assets/images/role_doctor_portrait_1798208714983.jpg"
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover bg-[#E6F0E5]"
                  />
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1A2B1F]">{user.name}</h2>
                    <p className="text-sm text-[#4F7148]">{user.specialty}</p>
                    <p className="text-xs text-[#5B6B60] font-mono mt-0.5">{user.registrationNo}</p>
                  </div>
                </div>
                <div className="pt-4 border-t border-[#EDF2EC] flex items-center justify-between">
                  <span className="text-sm font-medium text-[#243B2B]">Language</span>
                  <LanguageSelector />
                </div>
                <div className="pt-3 border-t border-[#EDF2EC] flex items-center justify-between">
                  <span className="text-sm font-medium text-[#243B2B]">{selectedHospital.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedHospital(null)}
                    className="text-xs font-semibold text-[#4F7148] underline cursor-pointer"
                  >
                    {t('switchHospital')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Patient Profile Modal */}
      {activeProfile && (
        <div className="fixed inset-0 z-50 bg-[#1A2B1F]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white rounded-2xl border border-[#DDE6DA] p-6 sm:p-7 shadow-xl animate-scale-in">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EDF2EC]">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2B1F]">{activeProfile.patient.fullName}</h2>
                <p className="text-xs text-[#5B6B60] tabular-nums mt-0.5">
                  {activeProfile.patient.id} · {activeProfile.patient.phone} · {activeProfile.patient.age} yrs ·{' '}
                  {activeProfile.patient.gender}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-[#E6F0E5] text-xs font-semibold text-[#243B2B] cursor-pointer"
                >
                  {editingProfile ? t('cancel') : t('edit')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProfile(null)}
                  className="p-1.5 rounded-lg hover:bg-[#F8FAF6] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {editingProfile ? (
              <form onSubmit={handleUpdatePatient} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">{t('docFullName')}</label>
                    <input
                      value={editPatientForm.fullName}
                      onChange={(e) => setEditPatientForm((f) => ({...f, fullName: e.target.value}))}
                      className="w-full rounded-lg border border-[#DDE6DA] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{t('phoneLabel')}</label>
                    <input
                      value={editPatientForm.phone}
                      onChange={(e) => setEditPatientForm((f) => ({...f, phone: e.target.value}))}
                      className="w-full rounded-lg border border-[#DDE6DA] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docDiagnosis')}</label>
                  <input
                    value={editPatientForm.diagnosis}
                    onChange={(e) => setEditPatientForm((f) => ({...f, diagnosis: e.target.value}))}
                    className="w-full rounded-lg border border-[#DDE6DA] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{t('docMedicalNotes')}</label>
                  <textarea
                    rows={3}
                    value={editPatientForm.medicalNotes}
                    onChange={(e) => setEditPatientForm((f) => ({...f, medicalNotes: e.target.value}))}
                    className="w-full rounded-lg border border-[#DDE6DA] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#243B2B] text-white text-sm font-medium cursor-pointer"
                >
                  {t('docUpdatePatient')}
                </button>
              </form>
            ) : (
              <div className="mt-5 space-y-5">
                <div>
                  <h3 className="text-xs font-semibold text-[#4F7148]">{t('docDiagnosis')}</h3>
                  <p className="text-sm text-[#1A2B1F] mt-1">{activeProfile.patient.diagnosis}</p>
                  <p className="text-sm text-[#4A5A4E] mt-2 leading-relaxed">{activeProfile.patient.medicalNotes}</p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#4F7148] mb-2">{t('docNavPrescriptions')}</h3>
                  {activeProfile.prescriptions.length === 0 ? (
                    <p className="text-sm text-[#5B6B60]">{t('noResults')}</p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeProfile.prescriptions.map((rx) => (
                        <div key={rx.id} className="rounded-xl bg-[#F8FAF6] border border-[#E5ECE2] p-3.5 text-sm">
                          <div className="flex justify-between font-medium">
                            <span className="font-mono text-xs">{rx.id}</span>
                            <span className="text-xs text-[#5B6B60]">{rx.date}</span>
                          </div>
                          <ul className="mt-2 space-y-1 text-xs text-[#38453C]">
                            {rx.medicines.map((m) => (
                              <li key={m.id} className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#4F7148]" />
                                <span>
                                  {m.name} {m.dosage} — {m.timings.join(', ')} ({m.durationDays}d)
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#4F7148] mb-2">{t('docNavAppointments')}</h3>
                  {activeProfile.appointments.length === 0 ? (
                    <p className="text-sm text-[#5B6B60]">{t('noResults')}</p>
                  ) : (
                    <div className="space-y-2">
                      {activeProfile.appointments.map((a) => (
                        <div key={a.id} className="flex justify-between text-xs bg-[#F8FAF6] rounded-lg px-3 py-2">
                          <span>{a.reason}</span>
                          <span className="tabular-nums text-[#5B6B60]">
                            {a.date} · {a.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
