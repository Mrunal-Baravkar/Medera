import {
  CheckCircle2,
  ClipboardList,
  Clock,
  History,
  LogOut,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';
import {apiRequest, ApiError} from '../lib/api';
import type {PharmacistPrescriptionView, PharmacistUser} from '../types';

type PharmTab = 'all' | 'pending' | 'history';

interface PharmacistDashboardProps {
  user: PharmacistUser;
  onLogout: () => void;
  onToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PharmacistDashboard({user, onLogout, onToast}: PharmacistDashboardProps) {
  const {t} = useI18n();
  const [tab, setTab] = useState<PharmTab>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({total: 0, pending: 0, dispensed: 0});
  const [prescriptions, setPrescriptions] = useState<PharmacistPrescriptionView[]>([]);
  const [selectedRx, setSelectedRx] = useState<PharmacistPrescriptionView | null>(null);
  const [confirmRx, setConfirmRx] = useState<PharmacistPrescriptionView | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await apiRequest<{
        summary: {total: number; pending: number; dispensed: number};
        prescriptions: PharmacistPrescriptionView[];
      }>('/api/pharmacist/prescriptions');
      setSummary(res.summary);
      setPrescriptions(res.prescriptions);
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not load prescriptions');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkDispensed = async (rx: PharmacistPrescriptionView) => {
    try {
      await apiRequest(`/api/pharmacist/prescriptions/${encodeURIComponent(rx.id)}/dispense`, {
        method: 'POST',
      });
      setConfirmRx(null);
      setSelectedRx(null);
      onToast('success', t('pharmDispensedMsg'));
      await loadData();
    } catch (err) {
      onToast('error', err instanceof ApiError ? err.message : 'Could not update dispensing status');
    }
  };

  const filtered = prescriptions.filter((rx) => {
    if (tab === 'pending' && rx.dispensingStatus !== 'pending') return false;
    if (tab === 'history' && rx.dispensingStatus !== 'dispensed') return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        rx.patientName.toLowerCase().includes(q) ||
        rx.id.toLowerCase().includes(q) ||
        rx.medicines.some((m) => m.name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F8FAF6] flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E5ECE2]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <MederaLogo />
            <span className="hidden sm:inline text-xs text-[#5B6B60] truncate">
              · {user.pharmacyName}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl border border-[#DDE6DA] bg-white text-sm font-medium text-[#243B2B] hover:bg-[#E6F0E5]/60 inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('logout')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 pb-24 space-y-7">
        {/* Privacy Guarantee Notice */}
        <section className="rounded-2xl bg-[#E6F0E5] border border-[#C8DAC3] p-5 flex items-start gap-4">
          <span className="w-10 h-10 rounded-xl bg-white inline-flex items-center justify-center text-[#243B2B] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="font-display text-base font-bold text-[#1A2B1F]">{t('pharmPrivacyTitle')}</h1>
            <p className="text-sm text-[#314A38] mt-1 leading-relaxed">{t('pharmPrivacyDesc')}</p>
          </div>
        </section>

        {/* Overview KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
            <p className="text-xs font-medium text-[#5B6B60]">{t('pharmStatTotal')}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#1A2B1F] tabular-nums">
              {loading ? '—' : summary.total}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
            <p className="text-xs font-medium text-[#5B6B60]">{t('pharmStatPending')}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#7B5B17] tabular-nums">
              {loading ? '—' : summary.pending}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E2EAE0] p-5">
            <p className="text-xs font-medium text-[#5B6B60]">{t('pharmStatDispensed')}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#2C6E49] tabular-nums">
              {loading ? '—' : summary.dispensed}
            </p>
          </div>
        </section>

        {/* Filters + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 bg-[#EEF3EC] p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'all' ? 'bg-white text-[#1A2B1F] shadow-sm' : 'text-[#4A5A4E]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>{t('pharmNavOverview')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('pending')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'pending' ? 'bg-white text-[#1A2B1F] shadow-sm' : 'text-[#4A5A4E]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{t('pharmNavPending')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'history' ? 'bg-white text-[#1A2B1F] shadow-sm' : 'text-[#4A5A4E]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{t('pharmNavHistory')}</span>
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5B6B60] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`${t('search')}...`}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDE6DA] bg-white text-sm focus:outline-none focus:border-[#6B8F63]"
            />
          </div>
        </div>

        {/* Prescription List (STRICTLY permitted fields only) */}
        <section className="space-y-4">
          {loading ? (
            <div className="rounded-2xl bg-white border border-[#E2EAE0] p-8 text-sm text-[#5B6B60]">
              {t('loading')}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2EAE0] p-10 text-center text-sm text-[#5B6B60]">
              {tab === 'pending' ? t('pharmNoPending') : tab === 'history' ? t('pharmNoHistory') : t('noResults')}
            </div>
          ) : (
            filtered.map((rx) => (
              <div key={rx.id} className="rounded-2xl bg-white border border-[#E2EAE0] p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EDF2EC]">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="font-display text-lg font-bold text-[#1A2B1F]">{rx.patientName}</h2>
                      <span className="text-xs font-mono text-[#5B6B60]">{rx.id}</span>
                    </div>
                    <p className="text-xs text-[#5B6B60] mt-0.5 tabular-nums">
                      {t('pharmDate')}: {rx.date}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg self-start ${
                      rx.dispensingStatus === 'dispensed'
                        ? 'bg-[#E6F0E5] text-[#2C6E49]'
                        : 'bg-[#FBF3DF] text-[#7B5B17]'
                    }`}
                  >
                    {rx.dispensingStatus === 'dispensed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>{rx.dispensingStatus === 'dispensed' ? t('dispensed') : t('pending')}</span>
                  </span>
                </div>

                {/* Only Medicine Name, Dosage, and Quantity */}
                <div className="mt-3 divide-y divide-[#F0F4EF]">
                  {rx.medicines.map((m, idx) => (
                    <div key={`${rx.id}-${idx}`} className="py-2.5 flex items-center justify-between text-sm gap-4">
                      <div>
                        <span className="font-semibold text-[#1A2B1F]">{m.name}</span>{' '}
                        <span className="text-[#4F7148]">{m.dosage}</span>
                      </div>
                      <span className="text-xs font-medium text-[#38453C] bg-[#F8FAF6] px-2.5 py-1 rounded-lg">
                        {t('pharmQty')}: {m.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 pt-3 border-t border-[#EDF2EC] flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedRx(rx)}
                    className="px-4 py-2 rounded-xl border border-[#DDE6DA] bg-white text-xs font-semibold text-[#243B2B] hover:bg-[#F8FAF6] cursor-pointer"
                  >
                    {t('pharmViewBtn')}
                  </button>
                  {rx.dispensingStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={() => setConfirmRx(rx)}
                      className="px-4 py-2 rounded-xl bg-[#243B2B] text-white text-xs font-semibold hover:bg-[#35543E] cursor-pointer"
                    >
                      {t('pharmMarkDispensed')}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {/* Read-Only View Modal */}
      {selectedRx && (
        <div className="fixed inset-0 z-50 bg-[#1A2B1F]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DDE6DA] p-6 shadow-xl animate-scale-in">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EDF2EC]">
              <div>
                <p className="text-xs font-mono text-[#4F7148]">{selectedRx.id}</p>
                <h2 className="font-display text-xl font-bold text-[#1A2B1F] mt-1">{selectedRx.patientName}</h2>
                <p className="text-xs text-[#5B6B60] mt-0.5 tabular-nums">{selectedRx.date}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRx(null)}
                className="p-1.5 rounded-lg hover:bg-[#F8FAF6] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {selectedRx.medicines.map((m, idx) => (
                <div key={idx} className="rounded-xl bg-[#F8FAF6] border border-[#E5ECE2] p-3.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#1A2B1F]">{m.name}</p>
                    <p className="text-xs text-[#4F7148]">{m.dosage}</p>
                  </div>
                  <span className="text-xs font-medium text-[#38453C]">{m.quantity}</span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-[#5B6B60]">{t('pharmReadOnlyNote')}</p>

            {selectedRx.dispensingStatus === 'pending' && (
              <button
                type="button"
                onClick={() => {
                  setConfirmRx(selectedRx);
                  setSelectedRx(null);
                }}
                className="mt-4 w-full py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-semibold hover:bg-[#35543E] cursor-pointer"
              >
                {t('pharmMarkDispensed')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmRx && (
        <div className="fixed inset-0 z-50 bg-[#1A2B1F]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#DDE6DA] p-6 shadow-xl animate-scale-in">
            <h3 className="font-display text-lg font-bold text-[#1A2B1F]">{t('pharmMarkDispensed')}</h3>
            <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('pharmDispensedConfirm')}</p>
            <p className="mt-2 text-xs font-mono text-[#4F7148]">
              {confirmRx.patientName} · {confirmRx.id}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmRx(null)}
                className="px-4 py-2 rounded-lg border border-[#DDE6DA] text-sm cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={() => handleMarkDispensed(confirmRx)}
                className="px-5 py-2 rounded-lg bg-[#243B2B] text-white text-sm font-semibold cursor-pointer"
              >
                {t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
