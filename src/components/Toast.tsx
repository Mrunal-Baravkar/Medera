import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import {useEffect} from 'react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function Toast({toast, onDismiss}: {toast: ToastMessage | null; onDismiss: () => void}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'bg-[#243B2B] text-white border-[#35543E]'
      : toast.type === 'error'
        ? 'bg-[#7A2724] text-white border-[#9C3A36]'
        : 'bg-white text-[#243B2B] border-[#DDE6DA]';

  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg max-w-md w-[calc(100%-2rem)] animate-fade-up ${styles}`}
    >
      <Icon className="w-5 h-5 shrink-0" />
      <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded-lg opacity-80 hover:opacity-100 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
