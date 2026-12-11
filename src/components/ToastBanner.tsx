import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export function ToastBanner() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'bg-[#0D281D] text-[#FAF8F3] border-[#B89352]'
            : toast.tone === 'error'
              ? 'bg-[#7F1D1D] text-white border-red-400'
              : 'bg-[#1E2220] text-[#FAF8F3] border-[#555D58]';

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-4 border shadow-lg text-sm leading-relaxed ${toneClasses}`}
          >
            {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-[#C9A86A] shrink-0 mt-0.5" />}
            {toast.tone === 'error' && <XCircle className="w-4 h-4 text-red-200 shrink-0 mt-0.5" />}
            {toast.tone === 'info' && <Info className="w-4 h-4 text-[#C9A86A] shrink-0 mt-0.5" />}
            <p className="flex-1">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-75 hover:opacity-100 p-0.5"
              aria-label="إغلاق الإشعار"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
