import { useState } from 'react';
import { ChevronDown, LogOut, Menu, ShieldCheck, Terminal, Wallet, X } from 'lucide-react';
import type { AppRoute, HistoryTab, ProductCategory, UserProfile } from '../types/shop';
import { formatVND } from '../utils/shopLogic';

interface NavbarProps {
  currentRoute: AppRoute;
  user: UserProfile | null;
  devProfile: UserProfile | null;
  authReady: boolean;
  isDev: boolean;
  onNavigate: (
    route: AppRoute,
    options?: {
      category?: ProductCategory | 'all';
      topupMethod?: 'zalo' | 'card';
      historyTab?: HistoryTab;
    },
  ) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenDevModal: () => void;
  onLogout: () => void;
}

export function Navbar({
  currentRoute,
  user,
  devProfile,
  authReady,
  isDev,
  onNavigate,
  onOpenAuth,
  onOpenDevModal,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'products' | 'topup' | 'history' | null>(null);

  const activeWalletUser = user ?? (isDev ? devProfile : null);

  const handleLinkClick = (
    route: AppRoute,
    options?: {
      category?: ProductCategory | 'all';
      topupMethod?: 'zalo' | 'card';
      historyTab?: HistoryTab;
    },
  ) => {
    onNavigate(route, options);
    setOpenDropdown(null);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0D12]/95 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md px-1 py-1"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="#0EA5E9" fillOpacity="0.14" />
            <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7.25" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" />
            <path d="M10 8V24M22 8V24M10 16H22" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="16" cy="16" r="2.2" fill="#F8FAFC" />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Helix Shop
          </span>
        </button>

        {/* Zone 2: Desktop Navigation */}
        <nav aria-label="Điều hướng chính" className="hidden lg:flex items-center gap-5">
          <button
            type="button"
            onClick={() => handleLinkClick('home')}
            className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
              currentRoute === 'home' ? 'text-sky-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Trang chủ
          </button>

          {/* Sản phẩm dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('products')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => handleLinkClick('products', { category: 'all' })}
              aria-expanded={openDropdown === 'products'}
              className={`flex items-center gap-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                currentRoute === 'products' ? 'text-sky-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Sản phẩm</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
            </button>
            {openDropdown === 'products' && (
              <div className="absolute left-0 top-full pt-2 w-60">
                <div className="bg-[#13161F] border border-white/10 rounded-lg py-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'acc-tu-chon' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Acc tự chọn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'acc-random' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Acc random
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'tui-mu' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Túi mù
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'acc-roblox-random' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Acc Roblox Random
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'trai-vinh-vien' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Trái vĩnh viễn
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'gamepass' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Gamepass Blox Fruits
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('products', { category: 'cay-thue' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Dịch vụ cày thuê
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Nạp tiền dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('topup')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => handleLinkClick('topup', { topupMethod: 'zalo' })}
              aria-expanded={openDropdown === 'topup'}
              className={`flex items-center gap-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                currentRoute === 'topup' ? 'text-sky-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Nạp tiền</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
            </button>
            {openDropdown === 'topup' && (
              <div className="absolute left-0 top-full pt-2 w-56">
                <div className="bg-[#13161F] border border-white/10 rounded-lg py-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => handleLinkClick('topup', { topupMethod: 'zalo' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Nạp qua Zalo (0931931715)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('topup', { topupMethod: 'card' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Nạp thẻ cào
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Lịch sử dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown('history')}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() => handleLinkClick('history', { historyTab: 'accounts' })}
              aria-expanded={openDropdown === 'history'}
              className={`flex items-center gap-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                currentRoute === 'history' ? 'text-sky-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Lịch sử</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
            </button>
            {openDropdown === 'history' && (
              <div className="absolute left-0 top-full pt-2 w-48">
                <div className="bg-[#13161F] border border-white/10 rounded-lg py-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={() => handleLinkClick('history', { historyTab: 'accounts' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Lịch sử mua acc
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('history', { historyTab: 'services' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Lịch sử dịch vụ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLinkClick('history', { historyTab: 'balance' })}
                    className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.06] hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    Biến động số dư
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mục Quản trị chỉ hiển thị khi đã đăng nhập Dev */}
          {isDev && (
            <button
              type="button"
              data-testid="nav-admin-btn"
              onClick={() => handleLinkClick('admin')}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                currentRoute === 'admin' ? 'text-amber-300' : 'text-amber-400 hover:text-amber-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Quản trị</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Account Controls + Dev Button */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!authReady ? (
            <div className="h-9 w-36 bg-white/5 rounded-lg animate-pulse" aria-hidden="true" />
          ) : user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              {!isDev ? (
                <button
                  type="button"
                  data-testid="dev-login-btn"
                  onClick={onOpenDevModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dev</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleLinkClick('admin')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Quản trị</span>
                </button>
              )}

              <div className="text-right pl-1">
                <p className="text-xs font-medium text-white max-w-[130px] truncate">
                  {user.displayName || user.email}
                </p>
                <p
                  data-testid="header-user-balance"
                  className="text-xs font-mono font-semibold text-sky-400 tabular-nums"
                >
                  Số dư: {formatVND(user.balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLinkClick('topup', { topupMethod: 'zalo' })}
                aria-label="Nạp tiền vào tài khoản"
                className="p-2 rounded-lg bg-[#161B26] border border-white/10 text-sky-400 hover:bg-[#1D2433] transition-colors cursor-pointer"
                title="Nạp tiền"
              >
                <Wallet className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#161B26] border border-white/10 rounded-lg hover:bg-red-500/15 hover:text-red-300 hover:border-red-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              {isDev && devProfile && (
                <div className="text-right pr-1">
                  <p className="text-[11px] font-medium text-amber-300">Ví Dev (Bản thân)</p>
                  <p
                    data-testid="header-user-balance"
                    className="text-xs font-mono font-semibold text-sky-400 tabular-nums"
                  >
                    Số dư: {formatVND(devProfile.balance)}
                  </p>
                </div>
              )}

              {/* Nút Dev nằm ngay bên trái nút Đăng nhập */}
              {!isDev ? (
                <button
                  type="button"
                  data-testid="dev-login-btn"
                  onClick={onOpenDevModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dev</span>
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="dev-login-btn"
                  onClick={() => handleLinkClick('admin')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dev</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="px-4 py-2 text-xs font-semibold text-slate-200 bg-[#161B26] border border-white/10 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng ký
              </button>
            </div>
          )}

          {/* Mobile compact balance shortcut */}
          {authReady && activeWalletUser && (
            <button
              type="button"
              onClick={() => handleLinkClick('topup', { topupMethod: 'zalo' })}
              className="sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161B26] border border-white/10 text-xs font-mono font-semibold text-sky-400 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
              aria-label={`Số dư ${formatVND(activeWalletUser.balance)}, nhấn để nạp tiền`}
            >
              <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{formatVND(activeWalletUser.balance)}</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 rounded-lg bg-[#161B26] border border-white/10 text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0F1219] border-t border-white/[0.08] px-4 py-4 space-y-4">
          {user ? (
            <div className="flex items-center justify-between p-3 bg-[#151A24] border border-white/10 rounded-lg">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user.displayName || user.email}
                </p>
                <p className="text-xs font-mono text-sky-400 tabular-nums mt-0.5">
                  Số dư: {formatVND(user.balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setMobileOpen(false);
                }}
                className="px-3 py-2 text-xs font-semibold text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isDev) {
                    handleLinkClick('admin');
                  } else {
                    onOpenDevModal();
                    setMobileOpen(false);
                  }
                }}
                className="py-2.5 text-sm font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg cursor-pointer"
              >
                Dev
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('login');
                  setMobileOpen(false);
                }}
                className="py-2.5 text-sm font-semibold text-slate-200 bg-[#161B26] border border-white/10 rounded-lg cursor-pointer"
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('register');
                  setMobileOpen(false);
                }}
                className="py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg cursor-pointer"
              >
                Đăng ký
              </button>
            </div>
          )}

          <div className="space-y-1">
            {isDev && (
              <button
                type="button"
                onClick={() => handleLinkClick('admin')}
                className="w-full text-left px-3 py-2.5 text-sm font-semibold text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer"
              >
                Quản trị hệ thống (Dev)
              </button>
            )}
            {user && !isDev && (
              <button
                type="button"
                onClick={() => {
                  onOpenDevModal();
                  setMobileOpen(false);
                }}
                className="w-full text-left px-3 py-2.5 text-sm font-medium text-amber-300 hover:bg-white/5 rounded-lg cursor-pointer"
              >
                Đăng nhập Dev
              </button>
            )}
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 rounded-lg cursor-pointer"
            >
              Trang chủ
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('products', { category: 'all' })}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 rounded-lg cursor-pointer"
            >
              Tất cả sản phẩm
            </button>
            <div className="pl-4 space-y-1 border-l border-white/10 ml-3">
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'acc-tu-chon' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Acc tự chọn
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'acc-random' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Acc random
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'tui-mu' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Túi mù
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'acc-roblox-random' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Acc Roblox Random
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'trai-vinh-vien' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Trái vĩnh viễn
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'gamepass' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Gamepass Blox Fruits
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('products', { category: 'cay-thue' })}
                className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-sky-400 cursor-pointer"
              >
                Dịch vụ cày thuê
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleLinkClick('topup', { topupMethod: 'zalo' })}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 rounded-lg cursor-pointer"
            >
              Nạp tiền (Zalo / Thẻ cào)
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('history', { historyTab: 'accounts' })}
              className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5 rounded-lg cursor-pointer"
            >
              Lịch sử giao dịch
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
