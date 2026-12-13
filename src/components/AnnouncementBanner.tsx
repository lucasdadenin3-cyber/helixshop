import { useState } from 'react';
import { X, Megaphone } from 'lucide-react';
import { ZALO_PHONE_DISPLAY, ZALO_TOPUP_URL } from '../utils/shopLogic';

export function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[#111726] border-b border-sky-500/20 text-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-4 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <p className="truncate">
            Helix Shop · Chuyên Blox Fruits — Bảo hành cho acc quay video từ đầu đến cuối không cắt ghép · Nạp tiền qua{' '}
            <a
              href={ZALO_TOPUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 font-semibold underline underline-offset-2"
            >
              zalo.me/{ZALO_PHONE_DISPLAY}
            </a>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Đóng thông báo"
          className="p-1 text-slate-400 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
