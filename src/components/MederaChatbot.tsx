import {Loader2, MessageCircle, Send, X} from 'lucide-react';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useI18n} from '../i18n/I18nContext';
import {apiRequest} from '../lib/api';
import type {ChatMessage, UserRole} from '../types';

export function MederaChatbot({role}: {role: UserRole | null}) {
  const {language, t} = useI18n();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [assistantMode, setAssistantMode] = useState<'live' | 'simulated' | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: t('chatWelcome'),
        timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
      },
    ]);
  }, [language, role]); // Refresh welcome greeting when language or role changes

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  const suggestions =
    role === 'doctor'
      ? [t('chatSuggestDoctor1'), t('chatSuggestDoctor2')]
      : role === 'patient'
        ? [t('chatSuggestPatient1'), t('chatSuggestPatient2')]
        : role === 'pharmacist'
          ? [t('chatSuggestPharmacist1'), t('chatSuggestPharmacist2')]
          : [t('chatSuggestGuest1'), t('chatSuggestGuest2')];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest<{reply: string; mode: 'live' | 'simulated'}>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({message: trimmed, language}),
      });
      setAssistantMode(res.mode);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: res.reply,
          timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
          mode: res.mode,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          sender: 'assistant',
          text: t('chatSafetyNote'),
          timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
          mode: 'simulated',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label={t('chatTitle')}
          className="fixed bottom-20 right-4 sm:right-6 z-50 w-[calc(100%-2rem)] sm:w-[370px] max-h-[min(520px,calc(100vh-7rem))] rounded-2xl bg-white border border-[#D4DFD0] shadow-[0_24px_60px_-20px_rgba(36,59,43,0.32)] flex flex-col overflow-hidden animate-scale-in"
        >
          {/* Header */}
          <div className="bg-[#243B2B] text-white px-5 py-3.5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold text-sm leading-tight">{t('chatTitle')}</h2>
              <p className="text-[11px] text-[#CBE0C5] mt-0.5">
                {assistantMode === 'live' ? t('chatLiveLabel') : t('chatSimulatedLabel')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('close')}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAF6] min-h-[220px]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#243B2B] text-white rounded-br-sm'
                      : 'bg-white border border-[#E2EAE0] text-[#243B2B] rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[10px] text-[#6B7A6F] mt-1 px-1 tabular-nums">{m.timestamp}</span>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#4F7148] px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t('loading')}</span>
              </div>
            )}

            {/* Quick Suggested Questions */}
            {messages.length <= 2 && (
              <div className="pt-2 flex flex-col gap-1.5">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left text-xs font-medium text-[#243B2B] bg-[#E6F0E5] hover:bg-[#D2E2CE] transition-colors rounded-xl px-3 py-2 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Safety Note & Input */}
          <div className="border-t border-[#E5ECE2] bg-white p-3">
            <p className="text-[10px] text-[#6B7A6F] mb-2 leading-snug px-1">{t('chatSafetyNote')}</p>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('chatPlaceholder')}
                className="flex-1 rounded-xl border border-[#DDE6DA] bg-[#F8FAF6] px-3.5 py-2 text-sm text-[#243B2B] focus:outline-none focus:border-[#6B8F63] focus:bg-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label={t('chatSend')}
                className="w-10 h-10 rounded-xl bg-[#243B2B] text-white inline-flex items-center justify-center hover:bg-[#35543E] disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Circular Chat Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('chatTitle')}
        className="fixed bottom-5 right-4 sm:right-6 z-50 w-13 h-13 rounded-full bg-[#243B2B] text-white shadow-[0_10px_28px_-8px_rgba(36,59,43,0.45)] hover:bg-[#35543E] hover:scale-105 active:scale-95 transition-all inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F7148]"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-6 h-6" />}
      </button>
    </>
  );
}
