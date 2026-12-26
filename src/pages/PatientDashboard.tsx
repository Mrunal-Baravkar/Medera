import {
  Bell,
  CalendarDays,
  Check,
  Clock,
  FileText,
  FolderHeart,
  LogOut,
  Pill,
  SkipForward,
  Sun,
  X,
  AlertCircle,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';
import {apiRequest, ApiError} from '../lib/api';
import type {
  AppNotification,
  Appointment,
  DoseStatus,
  MedicalReport,
  PatientPublicUser,
  PatientRecord,
  Prescription,
  ScheduledDose,
} from '../types';

type PatientTab = 'today' | 'prescriptions' | 'records' | 'appointments';

interface PatientDashboardProps {
  user: PatientPublicUser;
  onLogout: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PatientDashboard({user, onLogout, onToast}: PatientDashboardProps) {
  const {t} = useI18n();
  const [tab, setTab] = useState<PatientTab>('today');
  const [loading, setLoading] = useState(true);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showMultiDay, setShowMultiDay] = useState(false);
  const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);

  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [today, setToday] = useState('');
  const [todayDoses, setTodayDoses] = useState<ScheduledDose[]>([]);
  const [allDoses, setAllDoses] = useState<ScheduledDose[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<{
        patient: PatientRecord;
        today: string;
        todayDoses: ScheduledDose[];
        allDoses: ScheduledDose[];
        prescriptions: Prescription[];
        appointments: Appointment[];
        reports: MedicalReport[];
        notifications: AppNotification[];
      }>('/api/patient/dashboard');
      setPatient(res.patient);
      setToday(res.today);
      setTodayDoses(res.todayDoses);
      setAllDoses(res.allDoses);
      setPrescriptions(res.prescriptions);
      setAppointments(res.appointments);
      setReports(res.reports);
      setNotifications(res.notifications);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not load your schedule');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateDoseStatus = async (doseId: string, status: DoseStatus) => {
    try {
      await apiRequest(`/api/patient/doses/${encodeURIComponent(doseId)}`, {
        method: 'PATCH',
        body: JSON.stringify({status}),
      });
      await loadData();
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not update medicine status');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/patient/notifications/read-all', {method: 'POST'});
      setNotifications((prev) => prev.map((n) => ({...n, read: true})));
    } catch {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const takenCount = todayDoses.filter((d) => d.status === 'taken').length;
  const progressPct = todayDoses.length > 0 ? Math.round((takenCount / todayDoses.length) * 100) : 0;

  const formattedDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const statusMeta = (status: DoseStatus) => {
    if (status === 'taken') return {label: t('taken'), cls: 'bg-[#E6F0E5] text-[#2C6E49]', icon: Check};
    if (status === 'skipped') return {label: t('skipped'), cls: 'bg-[#EEF1EE] text-[#4F5B54]', icon: SkipForward};
    if (status === 'missed') return {label: t('missed'), cls: 'bg-[#FAE9E8] text-[#9C3A36]', icon: AlertCircle};
    return {label: t('upcoming'), cls: 'bg-[#FBF3DF] text-[#7B5B17]', icon: Clock};
  };

  const navItems: Array<{id: PatientTab; label: string; icon: typeof Sun}> = [
    {id: 'today', label: t('patNavHome'), icon: Sun},
    {id: 'prescriptions', label: t('patNavPrescriptions'), icon: Pill},
    {id: 'records', label: t('patNavRecords'), icon: FolderHeart},
    {id: 'appointments', label: t('patNavAppointments'), icon: CalendarDays},
  ];

  // Group multi-day schedule by date
  const futureByDate = allDoses.reduce<Record<string, ScheduledDose[]>>((acc, d) => {
    if (!acc[d.scheduledDate]) acc[d.scheduledDate] = [];
    acc[d.scheduledDate].push(d);
    return acc;
  }, {});

  const sortedFutureDates = Object.keys(futureByDate).sort().slice(0, 7);

  return (
    <div className="min-h-screen bg-[#F8FAF6] flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E5ECE2]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <MederaLogo />

          <nav className="hidden md:flex items-center gap-1 bg-[#F2F6F0] p-1 rounded-xl">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-white text-[#1A2B1F] shadow-sm font-semibold' : 'text-[#4A5A4E] hover:text-[#1A2B1F]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                aria-label={t('patNotifications')}
                onClick={() => setShowNotifs((v) => !v)}
                className="relative p-2.5 rounded-xl border border-[#DDE6DA] bg-white text-[#243B2B] hover:bg-[#E6F0E5]/60 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#243B2B] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifs && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-18 sm:top-auto sm:mt-2 w-[calc(100%-2rem)] sm:w-96 rounded-2xl bg-white border border-[#DDE6DA] shadow-xl p-4 z-50 animate-scale-in">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EDF2EC]">
                    <h3 className="font-display font-semibold text-sm text-[#1A2B1F]">{t('patNotifications')}</h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-[#4F7148] hover:underline cursor-pointer"
                      >
                        {t('patMarkAllRead')}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#5B6B60] mt-2">{t('patDemoNotifDisclaimer')}</p>
                  <div className="mt-3 max-h-72 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-sm text-[#5B6B60] py-4 text-center">{t('patNoNotifications')}</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl p-3 text-xs border ${
                            n.read ? 'bg-[#F8FAF6] border-[#EDF2EC]' : 'bg-[#E6F0E5]/55 border-[#C8DAC3]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#1A2B1F]">{n.titleFallback}</span>
                            <span className="text-[10px] text-[#4F7148]">{t('demoBadge')}</span>
                          </div>
                          <p className="text-[#4A5A4E] mt-1 leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <LanguageSelector compact />

            <button
              type="button"
              onClick={onLogout}
              aria-label={t('logout')}
              className="p-2.5 sm:px-3.5 sm:py-2 rounded-xl border border-[#DDE6DA] bg-white text-[#243B2B] hover:bg-[#E6F0E5]/60 inline-flex items-center gap-2 text-sm font-medium cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="md:hidden flex items-center gap-1 overflow-x-auto px-4 pb-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'bg-[#243B2B] text-white' : 'bg-[#F2F6F0] text-[#38453C]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 pb-24">
        {/* Welcome Hero Card */}
        <section className="rounded-[26px] bg-white border border-[#E2EAE0] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <img
              src="/src/assets/images/role_patient_portrait_1798208714773.jpg"
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-[#E6F0E5] shrink-0"
            />
            <div>
              <p className="text-xs font-medium text-[#4F7148]">{formattedDate}</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#1A2B1F]">
                {t('patHello')}, {patient?.fullName || user.fullName}!
              </h1>
              <p className="mt-1 text-sm sm:text-base text-[#5B6B60]">{t('patWelcomeMsg')}</p>
            </div>
          </div>

          {/* Serene circular progress ring inspired by dashboard reference */}
          <div className="flex items-center gap-4 bg-[#F8FAF6] rounded-2xl px-5 py-4 border border-[#E5ECE2] shrink-0">
            <div className="relative w-16 h-16">
              <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#DDE6DA" strokeWidth="6" />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#6B8F63"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(progressPct / 100) * 163.36} 163.36`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display font-bold text-sm text-[#1A2B1F] tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-[#5B6B60]">{t('patAdherenceTitle')}</p>
              <p className="text-base font-bold text-[#1A2B1F] tabular-nums mt-0.5">
                {takenCount} / {todayDoses.length}
              </p>
              <p className="text-xs text-[#4F7148]">{t('patDosesTaken')}</p>
            </div>
          </div>
        </section>

        {/* TODAY TAB */}
        {tab === 'today' && (
          <div className="mt-8 space-y-6 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A2B1F]">
                {t('patTodaySchedule')}
              </h2>
              <button
                type="button"
                onClick={() => setShowMultiDay((v) => !v)}
                className="text-sm font-semibold text-[#4F7148] hover:text-[#243B2B] underline underline-offset-4 cursor-pointer self-start sm:self-auto"
              >
                {showMultiDay ? t('patTodaySchedule') : t('patFullSchedule')}
              </button>
            </div>

            {!showMultiDay ? (
              loading ? (
                <div className="rounded-2xl bg-white border border-[#E2EAE0] p-8 text-sm text-[#5B6B60]">
                  {t('loading')}
                </div>
              ) : todayDoses.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2EAE0] p-10 text-center text-base text-[#5B6B60]">
                  {t('patNoDosesToday')}
                </div>
              ) : (
                <div className="space-y-4">
                  {todayDoses.map((dose) => {
                    const sm = statusMeta(dose.status);
                    const StatusIcon = sm.icon;
                    return (
                      <div
                        key={dose.id}
                        className={`rounded-2xl bg-white border p-5 sm:p-6 transition-colors ${
                          dose.status === 'taken' ? 'border-[#B8CEB1]' : 'border-[#E2EAE0]'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                          <div className="flex items-start gap-4">
                            <div className="px-3.5 py-2.5 rounded-xl bg-[#E6F0E5] text-[#243B2B] text-center shrink-0 min-w-[92px]">
                              <p className="font-display font-bold text-sm tabular-nums">{dose.scheduledTime}</p>
                              <p className="text-[11px] text-[#4F7148] mt-0.5 tabular-nums">
                                {t('patRemainingDays')} {dose.dayNumber} {t('patOf')} {dose.totalDays}
                              </p>
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <h3 className="font-display text-lg font-bold text-[#1A2B1F]">{dose.medicineName}</h3>
                                <span className="text-sm font-semibold text-[#4F7148]">{dose.dosage}</span>
                                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg ${sm.cls}`}>
                                  <StatusIcon className="w-3.5 h-3.5" />
                                  <span>{sm.label}</span>
                                </span>
                              </div>
                              <p className="text-sm text-[#4A5A4E] mt-1.5">{dose.instructions}</p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateDoseStatus(dose.id, 'taken')}
                              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer min-h-[44px] ${
                                dose.status === 'taken'
                                  ? 'bg-[#2C6E49] text-white'
                                  : 'bg-[#243B2B] text-white hover:bg-[#35543E]'
                              }`}
                            >
                              {t('patMarkTaken')}
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDoseStatus(dose.id, 'skipped')}
                              className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer min-h-[44px] ${
                                dose.status === 'skipped'
                                  ? 'bg-[#EEF1EE] border-[#BFC7C0] text-[#243B2B] font-semibold'
                                  : 'bg-white border-[#DDE6DA] text-[#38453C] hover:bg-[#F8FAF6]'
                              }`}
                            >
                              {t('patSkip')}
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDoseStatus(dose.id, 'missed')}
                              className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer min-h-[44px] ${
                                dose.status === 'missed'
                                  ? 'bg-[#FAE9E8] border-[#E3B7B5] text-[#9C3A36] font-semibold'
                                  : 'bg-white border-[#DDE6DA] text-[#9C3A36] hover:bg-[#FAE9E8]/50'
                              }`}
                            >
                              {t('patMarkMissed')}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="space-y-4">
                {sortedFutureDates.map((dateStr) => (
                  <div key={dateStr} className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
                    <h3 className="font-display font-semibold text-base text-[#1A2B1F] tabular-nums">
                      {dateStr === today ? `${t('today')} · ${dateStr}` : dateStr}
                    </h3>
                    <div className="mt-3 divide-y divide-[#EDF2EC]">
                      {futureByDate[dateStr].map((d) => {
                        const sm = statusMeta(d.status);
                        return (
                          <div key={d.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                            <div>
                              <span className="font-mono text-xs text-[#4F7148] mr-3 tabular-nums">
                                {d.scheduledTime}
                              </span>
                              <span className="font-semibold text-[#1A2B1F]">{d.medicineName}</span>{' '}
                              <span className="text-[#5B6B60]">{d.dosage}</span>
                            </div>
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-lg ${sm.cls}`}>
                              {sm.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY PRESCRIPTIONS */}
        {tab === 'prescriptions' && (
          <div className="mt-8 space-y-5 animate-fade-up">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A2B1F]">
              {t('patActivePrescriptions')}
            </h2>
            {prescriptions.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2EAE0] p-10 text-center text-[#5B6B60]">
                {t('patNoPrescriptions')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {prescriptions.map((rx) => (
                  <div key={rx.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-6 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-mono text-[#4F7148]">{rx.id}</span>
                        <span
                          className={`text-xs font-medium px-2.5 py-1 rounded-lg ${
                            rx.dispensingStatus === 'dispensed'
                              ? 'bg-[#E6F0E5] text-[#2C6E49]'
                              : rx.dispensingStatus === 'pending'
                                ? 'bg-[#FBF3DF] text-[#7B5B17]'
                                : 'bg-[#EEF1EE] text-[#4F5B54]'
                          }`}
                        >
                          {rx.dispensingStatus === 'dispensed'
                            ? t('dispensed')
                            : rx.dispensingStatus === 'pending'
                              ? t('pending')
                              : t('notShared')}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-[#1A2B1F]">{rx.diagnosis}</h3>
                      <p className="text-xs text-[#5B6B60] mt-1">
                        {rx.doctorName} · {rx.hospitalName} · {rx.date}
                      </p>
                      <p className="mt-3 text-sm text-[#38453C]">
                        {rx.medicines.map((m) => m.name).join(', ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRx(rx)}
                      className="w-full py-2.5 rounded-xl bg-[#E6F0E5] hover:bg-[#D2E2CE] text-[#243B2B] text-sm font-semibold cursor-pointer"
                    >
                      {t('patViewDetails')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY HEALTH RECORDS */}
        {tab === 'records' && (
          <div className="mt-8 space-y-8 animate-fade-up">
            {patient && (
              <section className="rounded-2xl bg-white border border-[#E2EAE0] p-6">
                <h2 className="font-display text-lg font-bold text-[#1A2B1F]">{t('patPrevDiagnoses')}</h2>
                <p className="mt-2 text-base font-medium text-[#243B2B]">{patient.diagnosis}</p>
                {patient.medicalNotes && (
                  <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{patient.medicalNotes}</p>
                )}
                {patient.existingConditions && (
                  <p className="mt-3 text-xs text-[#5B6B60]">
                    {t('docExistingConditions')}: {patient.existingConditions}
                  </p>
                )}
              </section>
            )}

            <section>
              <h2 className="font-display text-lg font-bold text-[#1A2B1F] mb-4">{t('patMedicalReports')}</h2>
              {reports.length === 0 ? (
                <p className="text-sm text-[#5B6B60]">{t('noResults')}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reports.map((r) => (
                    <div key={r.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-5 flex items-start gap-3.5">
                      <span className="w-10 h-10 rounded-xl bg-[#E6F0E5] inline-flex items-center justify-center text-[#243B2B] shrink-0">
                        <FileText className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-sm text-[#1A2B1F]">{r.title}</h3>
                        <p className="text-xs text-[#4F7148] mt-0.5 tabular-nums">
                          {r.category} · {r.date} · {r.labName}
                        </p>
                        <p className="text-sm text-[#4A5A4E] mt-2 leading-relaxed">{r.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="font-display text-lg font-bold text-[#1A2B1F] mb-4">{t('patVisitHistory')}</h2>
              <div className="rounded-2xl bg-white border border-[#E2EAE0] divide-y divide-[#EDF2EC]">
                {appointments.map((a) => (
                  <div key={a.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[#1A2B1F]">{a.doctorName}</p>
                      <p className="text-xs text-[#5B6B60] mt-0.5">
                        {a.hospitalName} · {a.reason}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#38453C] tabular-nums">
                      {a.date} · {a.time}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* APPOINTMENTS */}
        {tab === 'appointments' && (
          <div className="mt-8 space-y-5 animate-fade-up">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A2B1F]">{t('patUpcomingAppts')}</h2>
            {appointments.filter((a) => a.status === 'upcoming').length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E2EAE0] p-10 text-center text-[#5B6B60]">
                {t('noResults')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointments
                  .filter((a) => a.status === 'upcoming')
                  .map((a) => (
                    <div key={a.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-6">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#7B5B17] bg-[#FBF3DF] px-2.5 py-1 rounded-lg">
                          {t('upcoming')}
                        </span>
                        <span className="text-sm font-bold text-[#243B2B] tabular-nums">
                          {a.date} · {a.time}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-bold text-[#1A2B1F]">{a.doctorName}</h3>
                      <p className="text-sm text-[#4F7148]">{a.hospitalName}</p>
                      <p className="mt-2 text-sm text-[#4A5A4E]">{a.reason}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Prescription Detail Modal */}
      {selectedRx && (
        <div className="fixed inset-0 z-50 bg-[#1A2B1F]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto bg-white rounded-2xl border border-[#DDE6DA] p-6 sm:p-7 shadow-xl animate-scale-in">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EDF2EC]">
              <div>
                <p className="text-xs font-mono text-[#4F7148]">{selectedRx.id}</p>
                <h2 className="font-display text-xl font-bold text-[#1A2B1F] mt-1">{selectedRx.diagnosis}</h2>
                <p className="text-xs text-[#5B6B60] mt-1">
                  {selectedRx.doctorName} · {selectedRx.hospitalName} · {selectedRx.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRx(null)}
                className="p-1.5 rounded-lg hover:bg-[#F8FAF6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {selectedRx.medicines.map((m) => (
                <div key={m.id} className="rounded-xl bg-[#F8FAF6] border border-[#E5ECE2] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base text-[#1A2B1F]">{m.name}</span>
                    <span className="text-sm font-semibold text-[#4F7148]">{m.dosage}</span>
                  </div>
                  <p className="text-xs text-[#38453C] mt-1.5 tabular-nums">
                    {m.timings.join(', ')} · {m.durationDays} days · {m.quantity}
                  </p>
                  <p className="text-xs text-[#5B6B60] mt-1">{m.instructions}</p>
                </div>
              ))}
            </div>

            {selectedRx.additionalNotes && (
              <p className="mt-4 text-sm text-[#4A5A4E] bg-[#E6F0E5]/50 rounded-xl p-3.5 leading-relaxed">
                {selectedRx.additionalNotes}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
