import {ArrowLeft, Eye, EyeOff, Loader2, Pill, Stethoscope, UserRound} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';
import {apiRequest, ApiError} from '../lib/api';
import type {AuthUser, UserRole} from '../types';

interface LoginPageProps {
  role: UserRole;
  onBack: () => void;
  onSuccess: (token: string, user: AuthUser) => void;
}

export function LoginPage({role, onBack, onSuccess}: LoginPageProps) {
  const {t} = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [patientHints, setPatientHints] = useState<Array<{fullName: string; phone: string}>>([]);

  useEffect(() => {
    setError('');
    setEmail('');
    setPassword('');
    setPhone('');
    setOtp('');
    if (role === 'patient') {
      apiRequest<{patients: Array<{fullName: string; phone: string}>}>('/api/demo/patient-hints')
        .then((res) => setPatientHints(res.patients))
        .catch(() => setPatientHints([]));
    }
  }, [role]);

  const roleMeta =
    role === 'doctor'
      ? {
          icon: Stethoscope,
          title: t('roleDoctorTitle'),
          desc: t('roleDoctorDesc'),
          image: '/src/assets/images/role_doctor_portrait_1798208714983.jpg',
        }
      : role === 'patient'
        ? {
            icon: UserRound,
            title: t('rolePatientTitle'),
            desc: t('rolePatientDesc'),
            image: '/src/assets/images/role_patient_portrait_1798208714773.jpg',
          }
        : {
            icon: Pill,
            title: t('rolePharmacistTitle'),
            desc: t('rolePharmacistDesc'),
            image: '/src/assets/images/role_pharmacist_portrait_1798208713523.jpg',
          };

  const Icon = roleMeta.icon;

  const fillDemo = () => {
    setError('');
    if (role === 'doctor') {
      setEmail('dr.priya@medera.demo');
      setPassword('password123');
    } else if (role === 'pharmacist') {
      setEmail('pharmacist@medera.demo');
      setPassword('password123');
    } else {
      const first = patientHints[0]?.phone || '9820112233';
      setPhone(first);
      setOtp('1234');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (role === 'patient') {
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length < 10 || otp.trim().length === 0) {
        setError(t('invalidPhoneOtp'));
        return;
      }
      setSubmitting(true);
      try {
        const res = await apiRequest<{token: string; user: AuthUser}>('/api/auth/login/patient', {
          method: 'POST',
          body: JSON.stringify({phone: cleanPhone, otp: otp.trim()}),
        });
        onSuccess(res.token, res.user);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t('invalidPhoneOtp'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.includes('@') || password.length < 4) {
      setError(t('invalidEmailPass'));
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = role === 'doctor' ? '/api/auth/login/doctor' : '/api/auth/login/pharmacist';
      const res = await apiRequest<{token: string; user: AuthUser}>(endpoint, {
        method: 'POST',
        body: JSON.stringify({email: email.trim(), password}),
      });
      onSuccess(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('invalidEmailPass'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF6] flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5A4E] hover:text-[#243B2B] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToRoles')}</span>
        </button>
        <MederaLogo />
        <LanguageSelector compact />
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-md bg-white rounded-[26px] border border-[#DDE6DA] p-7 sm:p-9 shadow-[0_14px_40px_-20px_rgba(36,59,43,0.18)] animate-scale-in">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#E6F0E5] shrink-0">
              <img src={roleMeta.image} alt={roleMeta.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F7148]">
                <Icon className="w-3.5 h-3.5" />
                <span>MEDERA</span>
              </span>
              <h1 className="font-display text-2xl font-bold text-[#1A2B1F]">{roleMeta.title}</h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-[#5B6B60] leading-relaxed">{roleMeta.desc}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {role === 'patient' ? (
              <>
                <div>
                  <label htmlFor="patient-phone" className="block text-sm font-medium text-[#243B2B] mb-1.5">
                    {t('phoneLabel')}
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    placeholder="9820112233"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-3 text-base text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="patient-otp" className="block text-sm font-medium text-[#243B2B] mb-1.5">
                    {t('otpLabel')}
                  </label>
                  <input
                    id="patient-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="1234"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-3 text-base text-[#243B2B] tracking-widest focus:outline-none focus:border-[#6B8F63] focus:bg-white tabular-nums"
                  />
                  <p className="mt-1.5 text-xs text-[#5B6B60]">{t('patientLoginHint')}</p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="auth-email" className="block text-sm font-medium text-[#243B2B] mb-1.5">
                    {t('emailLabel')}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={role === 'doctor' ? 'dr.priya@medera.demo' : 'pharmacist@medera.demo'}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-3 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="auth-password" className="block text-sm font-medium text-[#243B2B] mb-1.5">
                    {t('passwordLabel')}
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="password123"
                      className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-3 pr-11 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B6B60] hover:text-[#243B2B] cursor-pointer p-1"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {error && (
              <div role="alert" className="rounded-xl bg-[#FAE9E8] text-[#9C3A36] px-4 py-2.5 text-sm font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#243B2B] text-white text-sm font-semibold hover:bg-[#35543E] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? t('signingIn') : role === 'patient' ? t('sendOtpBtn') : t('signInBtn')}</span>
            </button>
          </form>

          {/* Demo credentials helper */}
          <div className="mt-6 pt-5 border-t border-[#E5ECE2]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-[#4F7148]">{t('demoCredentialsTitle')}</p>
              <button
                type="button"
                onClick={fillDemo}
                className="text-xs font-semibold text-[#243B2B] underline underline-offset-2 hover:text-[#4F7148] cursor-pointer"
              >
                {t('useDemoBtn')}
              </button>
            </div>

            {role === 'doctor' && (
              <div className="text-xs text-[#4A5A4E] space-y-1 font-mono bg-[#F8FAF6] rounded-xl p-3 border border-[#E5ECE2]">
                <div>dr.priya@medera.demo / password123</div>
                <div>dr.rohan@medera.demo / password123</div>
              </div>
            )}
            {role === 'pharmacist' && (
              <div className="text-xs text-[#4A5A4E] font-mono bg-[#F8FAF6] rounded-xl p-3 border border-[#E5ECE2]">
                pharmacist@medera.demo / password123
              </div>
            )}
            {role === 'patient' && (
              <div className="space-y-1.5">
                {patientHints.map((p) => (
                  <button
                    key={p.phone}
                    type="button"
                    onClick={() => {
                      setPhone(p.phone);
                      setOtp('1234');
                      setError('');
                    }}
                    className="w-full flex items-center justify-between text-xs bg-[#F8FAF6] hover:bg-[#E6F0E5] transition-colors rounded-xl px-3 py-2 border border-[#E5ECE2] text-[#243B2B] cursor-pointer"
                  >
                    <span className="font-medium">{p.fullName}</span>
                    <span className="font-mono text-[#4F7148]">
                      {p.phone} · OTP 1234
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
