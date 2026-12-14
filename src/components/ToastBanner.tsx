import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { FeedbackNotice } from '../hooks/useSkillSwapStore';

interface ToastBannerProps {
  notice: FeedbackNotice | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ notice, onDismiss }) => {
  if (!notice) return null;

  const styles =
    notice.type === 'success'
      ? 'border-[#CCFF00] bg-[#0A0A0A] text-white shadow-[0_0_24px_rgba(204,255,0,0.3)]'
      : notice.type === 'error'
        ? 'border-[#FF00FF] bg-[#0A0A0A] text-white shadow-[0_0_24px_rgba(255,0,255,0.35)]'
        : 'border-[#00F0FF] bg-[#0A0A0A] text-white shadow-[0_0_24px_rgba(0,240,255,0.3)]';

  const accentText =
    notice.type === 'success'
      ? 'text-[#CCFF00]'
      : notice.type === 'error'
        ? 'text-[#FF00FF]'
        : 'text-[#00F0FF]';

  const Icon =
    notice.type === 'success'
      ? CheckCircle2
      : notice.type === 'error'
        ? AlertCircle
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`mb-6 flex items-start justify-between gap-3 rounded-[16px_28px_14px_24px] border-2 px-5 py-3.5 text-sm ${styles}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${accentText}`} />
        <div>
          <p className={`font-mono text-xs font-bold uppercase tracking-wider ${accentText}`}>
            {notice.title}
          </p>
          <p className="mt-1 text-sm text-zinc-100">{notice.message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-zinc-400 transition-colors hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
