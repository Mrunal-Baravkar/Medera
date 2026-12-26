import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CheckCircle2,
  FileText,
  Globe,
  HeartPulse,
  Menu,
  Pill,
  ShieldCheck,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import {LanguageSelector} from '../components/LanguageSelector';
import {MederaLogo} from '../components/MederaLogo';
import {useI18n} from '../i18n/I18nContext';

const HERO_IMAGE = '/src/assets/images/hero_medera_care_1798208713339.jpg';

export function LandingPage({onGetStarted}: {onGetStarted: () => void}) {
  const {t} = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({name: '', email: '', message: ''});
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.includes('@') || !contactForm.message.trim()) {
      setContactError(t('invalidEmailPass'));
      return;
    }
    setContactError('');
    setContactSent(true);
    setContactForm({name: '', email: '', message: ''});
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAF6] text-[#243B2B]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#F8FAF6]/95 backdrop-blur-sm border-b border-[#E5ECE2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-6">
          <a href="#home" className="focus-visible:outline-2 focus-visible:outline-[#4F7148] rounded-lg">
            <MederaLogo />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A5A4E]">
            <a href="#home" className="hover:text-[#243B2B] transition-colors whitespace-nowrap shrink-0">
              {t('navHome')}
            </a>
            <a href="#about" className="hover:text-[#243B2B] transition-colors whitespace-nowrap shrink-0">
              {t('navAbout')}
            </a>
            <a href="#how-it-works" className="hover:text-[#243B2B] transition-colors whitespace-nowrap shrink-0">
              {t('navHowItWorks')}
            </a>
            <a href="#contact" className="hover:text-[#243B2B] transition-colors whitespace-nowrap shrink-0">
              {t('navContact')}
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={onGetStarted}
              className="px-5 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] transition-colors cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7148]"
            >
              <span>{t('navGetStarted')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <LanguageSelector compact />
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="p-2 rounded-lg border border-[#DDE6DA] bg-white text-[#243B2B]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#E5ECE2] px-5 py-4 flex flex-col gap-3">
            <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-2 text-base font-medium text-[#243B2B]">
              {t('navHome')}
            </a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-2 text-base font-medium text-[#243B2B]">
              {t('navAbout')}
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-2 text-base font-medium text-[#243B2B]">
              {t('navHowItWorks')}
            </a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-2 text-base font-medium text-[#243B2B]">
              {t('navContact')}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onGetStarted();
              }}
              className="mt-2 w-full py-3 rounded-full bg-[#243B2B] text-white text-sm font-semibold"
            >
              {t('navGetStarted')}
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#4F7148] mb-4">{t('heroKicker')}</p>

            <h1 className="font-display font-bold tracking-tight text-[#1A2B1F] text-[clamp(2.4rem,4.6vw,4.15rem)] leading-[1.06] text-balance">
              {t('heroTitleLine1')}{' '}
              <span className="text-[#7FA177]">{t('heroTitleAccent')}</span>{' '}
              <span className="block mt-1">{t('heroTitleLine2')}</span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#4A5A4E] leading-relaxed max-w-xl">{t('heroDesc')}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="px-7 py-3.5 rounded-full bg-[#243B2B] text-white text-sm sm:text-base font-medium hover:bg-[#35543E] active:scale-[0.99] transition-all cursor-pointer inline-flex items-center gap-2.5 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7148]"
              >
                <span>{t('navGetStarted')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#how-it-works"
                className="px-6 py-3.5 rounded-full bg-white border border-[#D4DFD0] text-[#243B2B] text-sm sm:text-base font-medium hover:bg-[#E6F0E5]/60 transition-colors inline-flex items-center gap-2"
              >
                <span>{t('heroExplore')}</span>
              </a>
            </div>

            <div className="mt-10 pt-7 border-t border-[#E1E9DE] grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="flex items-center gap-2.5 text-sm text-[#38453C]">
                <span className="w-9 h-9 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center shrink-0">
                  <Stethoscope className="w-4 h-4 text-[#35543E]" />
                </span>
                <span className="font-medium leading-tight">{t('heroTrustDoctors')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#38453C]">
                <span className="w-9 h-9 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-4 h-4 text-[#35543E]" />
                </span>
                <span className="font-medium leading-tight">{t('heroTrustReminders')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#38453C]">
                <span className="w-9 h-9 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#35543E]" />
                </span>
                <span className="font-medium leading-tight">{t('heroTrustPrivacy')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#38453C]">
                <span className="w-9 h-9 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-[#35543E]" />
                </span>
                <span className="font-medium leading-tight">{t('heroTrustLanguages')}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative flex items-stretch">
            <div className="relative w-full min-h-[340px] sm:min-h-[430px] rounded-[28px] overflow-hidden bg-[#E6F0E5] shadow-[0_20px_50px_-24px_rgba(36,59,43,0.28)]">
              <img
                src={HERO_IMAGE}
                alt="Doctor smiling warmly while consulting with an elderly patient in a calm sunlit clinic"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A2B1F]/28 via-transparent to-transparent pointer-events-none" />

              {/* Single calm floating care card matching the serene editorial reference */}
              <div className="absolute left-4 bottom-4 sm:left-6 sm:bottom-6 right-4 sm:right-auto sm:max-w-[290px] rounded-2xl bg-white/95 backdrop-blur-md p-4 shadow-lg border border-white/60">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#E6F0E5] inline-flex items-center justify-center shrink-0">
                    <HeartPulse className="w-5 h-5 text-[#35543E]" />
                  </span>
                  <div>
                    <p className="font-display font-semibold text-sm text-[#243B2B] leading-snug">
                      {t('heroFloatCardTitle')}
                    </p>
                    <p className="mt-1 text-xs text-[#5B6B60] leading-relaxed">{t('heroFloatCardSub')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white border-y border-[#E5ECE2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B1F] tracking-tight text-balance">
              {t('featuresHeading')}
            </h2>
            <p className="mt-3 text-[#5B6B60] text-base leading-relaxed">{t('featuresSub')}</p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#F8FAF6] p-7 border border-[#E5ECE2] hover:border-[#A8C3A0] transition-colors">
              <span className="w-12 h-12 rounded-2xl bg-[#E6F0E5] inline-flex items-center justify-center text-[#35543E]">
                <FileText className="w-6 h-6" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#243B2B]">{t('feat1Title')}</h3>
              <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('feat1Desc')}</p>
            </div>

            <div className="rounded-2xl bg-[#F8FAF6] p-7 border border-[#E5ECE2] hover:border-[#A8C3A0] transition-colors">
              <span className="w-12 h-12 rounded-2xl bg-[#E6F0E5] inline-flex items-center justify-center text-[#35543E]">
                <Bell className="w-6 h-6" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#243B2B]">{t('feat2Title')}</h3>
              <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('feat2Desc')}</p>
            </div>

            <div className="rounded-2xl bg-[#F8FAF6] p-7 border border-[#E5ECE2] hover:border-[#A8C3A0] transition-colors">
              <span className="w-12 h-12 rounded-2xl bg-[#E6F0E5] inline-flex items-center justify-center text-[#35543E]">
                <ShieldCheck className="w-6 h-6" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#243B2B]">{t('feat3Title')}</h3>
              <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('feat3Desc')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* How Medera Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-22">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B1F] tracking-tight">
            {t('howHeading')}
          </h2>
          <p className="mt-3 text-[#5B6B60] text-base leading-relaxed">{t('howSub')}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {/* Doctor Step */}
          <div className="rounded-2xl bg-white p-7 border border-[#DDE6DA] relative">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4F7148] tracking-wide">{t('step1Label')}</span>
              <span className="w-11 h-11 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center text-[#243B2B]">
                <Stethoscope className="w-5 h-5" />
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-[#1A2B1F]">{t('step1Title')}</h3>
            <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('step1Desc')}</p>
          </div>

          {/* Patient Step */}
          <div className="rounded-2xl bg-white p-7 border border-[#DDE6DA] relative">
            <div className="hidden md:flex absolute -left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#A8C3A0] text-[#1A2B1F] items-center justify-center shadow-sm z-10">
              <ArrowRight className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4F7148] tracking-wide">{t('step2Label')}</span>
              <span className="w-11 h-11 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center text-[#243B2B]">
                <UserRound className="w-5 h-5" />
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-[#1A2B1F]">{t('step2Title')}</h3>
            <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('step2Desc')}</p>
          </div>

          {/* Pharmacist Step */}
          <div className="rounded-2xl bg-white p-7 border border-[#DDE6DA] relative">
            <div className="hidden md:flex absolute -left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#A8C3A0] text-[#1A2B1F] items-center justify-center shadow-sm z-10">
              <ArrowRight className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4F7148] tracking-wide">{t('step3Label')}</span>
              <span className="w-11 h-11 rounded-full bg-[#E6F0E5] inline-flex items-center justify-center text-[#243B2B]">
                <Pill className="w-5 h-5" />
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-[#1A2B1F]">{t('step3Title')}</h3>
            <p className="mt-2 text-sm text-[#4A5A4E] leading-relaxed">{t('step3Desc')}</p>
          </div>
        </div>
      </section>

      {/* About & Contact */}
      <section id="about" className="bg-[#E6F0E5]/55 border-t border-[#DCE6D9]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2B1F] tracking-tight text-balance">
              {t('aboutHeading')}
            </h2>
            <p className="mt-4 text-base text-[#38453C] leading-relaxed max-w-xl">{t('aboutDesc')}</p>
            <div className="mt-7 flex items-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="px-6 py-3 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] transition-colors cursor-pointer inline-flex items-center gap-2"
              >
                <span>{t('navGetStarted')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div id="contact" className="lg:col-span-6 bg-white rounded-2xl border border-[#DCE6D9] p-6 sm:p-8 shadow-sm">
            <h3 className="font-display text-xl font-semibold text-[#1A2B1F]">{t('contactHeading')}</h3>
            <p className="mt-1 text-sm text-[#5B6B60]">{t('contactSub')}</p>

            {contactSent ? (
              <div className="mt-6 rounded-xl bg-[#E6F0E5] p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#2C6E49] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-[#243B2B]">{t('contactSentTitle')}</p>
                  <p className="text-sm text-[#38453C] mt-1">{t('contactSentDesc')}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#243B2B] mb-1">
                    {t('contactName')}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((f) => ({...f, name: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#243B2B] mb-1">
                    {t('contactEmail')}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((f) => ({...f, email: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-[#243B2B] mb-1">
                    {t('contactMessage')}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={3}
                    value={contactForm.message}
                    onChange={(e) => setContactForm((f) => ({...f, message: e.target.value}))}
                    className="w-full rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-4 py-2.5 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white resize-none"
                  />
                </div>
                {contactError && <p className="text-sm text-[#9C3A36]">{contactError}</p>}
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#243B2B] text-white text-sm font-medium hover:bg-[#35543E] transition-colors cursor-pointer"
                >
                  {t('contactSend')}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-[#E5ECE2]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <MederaLogo />
            <p className="mt-2 text-sm text-[#5B6B60]">{t('brandTagline')}</p>
            <p className="mt-1 text-xs text-[#6B7A6F]">{t('footerDemoNote')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#4A5A4E]">
            <a href="#about" className="hover:text-[#243B2B] transition-colors">
              {t('navAbout')}
            </a>
            <a href="#contact" className="hover:text-[#243B2B] transition-colors">
              {t('navContact')}
            </a>
            <a href="#how-it-works" className="hover:text-[#243B2B] transition-colors">
              {t('footerPrivacy')}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
