import type { AppRoute, ProductCategory } from '../types/shop';
import { ZALO_PHONE_DISPLAY, ZALO_TOPUP_URL } from '../utils/shopLogic';

interface FooterProps {
  onNavigate: (
    route: AppRoute,
    options?: {
      category?: ProductCategory | 'all';
    },
  ) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-white/[0.08] bg-[#090B0F] mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        <div className="space-y-2.5 lg:col-span-2">
          <p className="font-display text-lg font-bold text-white">Helix Shop</p>
          <p className="text-slate-400 max-w-md leading-relaxed">
            Cửa hàng tài khoản Blox Fruits, acc Roblox random game đã chơi, trái ác quỷ vĩnh viễn, Gamepass Blox Fruits và dịch vụ cày thuê. Bảo hành cho acc được quay video từ đầu đến cuối không cắt ghép. Không bảo hành với acc mua về dùng hack.
          </p>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-white">Danh mục sản phẩm</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'acc-tu-chon' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Acc tự chọn
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'acc-random' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Acc random
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'acc-roblox-random' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Acc Roblox Random
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'trai-vinh-vien' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Trái vĩnh viễn
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'gamepass' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Gamepass Blox Fruits
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('products', { category: 'cay-thue' })}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Dịch vụ cày thuê
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold text-white">Nạp tiền & Hỗ trợ</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('topup')}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Nạp tiền vào ví
              </button>
            </li>
            <li>
              <a
                href={ZALO_TOPUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-sky-400 transition-colors"
              >
                Zalo hỗ trợ & nạp tiền: {ZALO_PHONE_DISPLAY}
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="hover:text-sky-400 transition-colors cursor-pointer"
              >
                Lịch sử giao dịch
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Helix Shop.</span>
          <span>zalo.me/{ZALO_PHONE_DISPLAY}</span>
        </div>
      </div>
    </footer>
  );
}
