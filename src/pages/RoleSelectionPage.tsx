import {ArrowLeft, ArrowRight, Pill, Stethoscope, UserRound} from 'lucide-react';
import {useState} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';
import type {UserRole} from '../types';

const ROLE_CARDS: Array<{
  role: UserRole;
  image: string;
  alt: string;
  icon: typeof Stethoscope;
  titleKey: 'roleDoctorTitle' | 'rolePatientTitle' | 'rolePharmacistTitle';
  descKey: 'roleDoctorDesc' | 'rolePatientDesc' | 'rolePharmacistDesc';
  btnKey: 'roleDoctorBtn' | 'rolePatientBtn' | 'rolePharmacistBtn';
}> = [
  {
    role: 'doctor',
    image: '/src/assets/images/role_doctor_portrait_1798208714983.jpg',
    alt: 'Smiling Indian doctor portrait',
    icon: Stethoscope,
    titleKey: 'roleDoctorTitle',
    descKey: 'roleDoctorDesc',
    btnKey: 'roleDoctorBtn',
  },
  {
    role: 'patient',
    image: '/src/assets/images/role_patient_portrait_1798208714773.jpg',
    alt: 'Warm smiling senior Indian patient portrait',
    icon: UserRound,
    titleKey: 'rolePatientTitle',
    descKey: 'rolePatientDesc',
    btnKey: 'rolePatientBtn',
  },
  {
    role: 'pharmacist',
    image: '/src/assets/images/role_pharmacist_portrait_1798208713523.jpg',
    alt: 'Trustworthy Indian pharmacist portrait in bright pharmacy',
    icon: Pill,
    titleKey: 'rolePharmacistTitle',
    descKey: 'rolePharmacistDesc',
    btnKey: 'rolePharmacistBtn',
  },
];

export function RoleSelectionPage({
  onSelectRole,
  onBack,
}: {
  onSelectRole: (role: UserRole) => void;
  onBack: () => void;
}) {
  const {t} = useI18n();
  const [selected, setSelected] = useState<UserRole | null>(null);

  return (
    <div className="min-h-screen bg-[#F8FAF6] flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5A4E] hover:text-[#243B2B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToHome')}</span>
        </button>
        <MederaLogo />
        <LanguageSelector compact />
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-16 flex flex-col justify-center">
        <div className="text-center max-w-2xl mx-auto animate-fade-up">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1A2B1F] tracking-tight text-balance">
            {t('roleSelectTitle')}
          </h1>
          <p className="mt-3 text-base text-[#5B6B60] leading-relaxed">{t('roleSelectSub')}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = selected === card.role;
            return (
              <button
                key={card.role}
                type="button"
                onClick={() => {
                  setSelected(card.role);
                  window.setTimeout(() => onSelectRole(card.role), 130);
                }}
                className={`group text-left rounded-[24px] p-7 border transition-all duration-250 ease-out cursor-pointer flex flex-col items-start active:scale-[0.98] hover:-translate-y-1.5 hover:scale-[1.02] hover:border-[#8BAE82] hover:shadow-[0_18px_38px_-16px_rgba(79,113,72,0.38)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7148] ${
                  isActive
                    ? 'bg-[#E6F0E5] border-[#6B8F63] shadow-[0_18px_38px_-16px_rgba(79,113,72,0.35)]'
                    : 'bg-white border-[#DDE6DA] shadow-[0_6px_24px_-16px_rgba(36,59,43,0.16)]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#E6F0E5] shrink-0">
                    <img
                      src={card.image}
                      alt={card.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <span className="w-12 h-12 rounded-2xl bg-[#E6F0E5] group-hover:bg-[#A8C3A0]/50 inline-flex items-center justify-center text-[#243B2B] transition-all duration-250 group-hover:scale-110 group-hover:rotate-3">
                    <Icon className="w-6 h-6" />
                  </span>
                </div>

                <h2 className="mt-6 font-display text-xl font-bold text-[#1A2B1F]">{t(card.titleKey)}</h2>
                <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed flex-1">{t(card.descKey)}</p>

                <span className="mt-7 w-full py-3 px-4 rounded-full bg-[#243B2B] group-hover:bg-[#35543E] text-white text-sm font-medium transition-colors inline-flex items-center justify-between">
                  <span>{t(card.btnKey)}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
