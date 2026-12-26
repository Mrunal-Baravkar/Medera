import {ChevronDown, Globe} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {useI18n} from '../i18n/I18nContext';
import {LANGUAGE_LABELS} from '../i18n/translations';
import type {Language} from '../types';

const LANGS: Language[] = ['en', 'mr', 'hi', 'kn'];

export function LanguageSelector({compact = false}: {compact?: boolean}) {
  const {language, setLanguage} = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Select language"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#DDE6DA] bg-white text-[#243B2B] hover:bg-[#E6F0E5]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7148] ${
          compact ? 'px-2.5 py-1.5 text-xs font-medium' : 'px-3 py-2 text-sm font-medium'
        }`}
      >
        <Globe className="w-4 h-4 text-[#4F7148]" aria-hidden="true" />
        <span>{compact ? LANGUAGE_LABELS[language].short : LANGUAGE_LABELS[language].native}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[#5B6B60] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-40 rounded-xl bg-white border border-[#DDE6DA] shadow-lg py-1.5 z-50 animate-scale-in"
        >
          {LANGS.map((code) => {
            const active = code === language;
            return (
              <button
                key={code}
                type="button"
                role="menuitem"
                onClick={() => {
                  setLanguage(code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2 text-sm transition-colors cursor-pointer ${
                  active ? 'bg-[#E6F0E5] text-[#243B2B] font-semibold' : 'text-[#38453C] hover:bg-[#F8FAF6]'
                }`}
              >
                <span>{LANGUAGE_LABELS[code].native}</span>
                {active && <span className="text-xs text-[#4F7148]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
