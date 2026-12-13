import { useState } from 'react';
import { ArrowRight, Ban, Layers, PackageOpen, Video } from 'lucide-react';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../data/catalog';
import type { AppRoute, ProductCategory } from '../types/shop';

interface HeroSectionProps {
  onSelectCategory: (category: ProductCategory | 'all') => void;
  onNavigate: (route: AppRoute) => void;
}

const QUICK_CATEGORIES: Array<{
  id: ProductCategory | 'all';
  title: string;
  subtitle: string;
  image: string;
}> = [
  {
    id: 'acc-tu-chon',
    title: 'Acc tự chọn',
    subtitle: 'Acc Kitsune, Dragon, Tộc V4',
    image: CATEGORY_IMAGES['acc-tu-chon'],
  },
  {
    id: 'acc-random',
    title: 'Acc random',
    subtitle: 'Tính kho theo acc thực tế 1-1',
    image: CATEGORY_IMAGES['acc-random'],
  },
  {
    id: 'tui-mu',
    title: 'Túi mù',
    subtitle: 'Mở túi nhận acc độc lập',
    image: CATEGORY_IMAGES['tui-mu'],
  },
  {
    id: 'acc-roblox-random',
    title: 'Acc Roblox Random',
    subtitle: 'Acc Roblox random game đã chơi',
    image: CATEGORY_IMAGES['acc-roblox-random'],
  },
  {
    id: 'trai-vinh-vien',
    title: 'Trái vĩnh viễn',
    subtitle: 'Nhập Username Roblox & chọn trái',
    image: CATEGORY_IMAGES['trai-vinh-vien'],
  },
  {
    id: 'gamepass',
    title: 'Gamepass Blox Fruits',
    subtitle: 'Dark Blade, Notifier, x2 Mastery',
    image: CATEGORY_IMAGES['gamepass'],
  },
  {
    id: 'cay-thue',
    title: 'Dịch vụ cày thuê',
    subtitle: 'Up Tộc V4, Săn Leviathan',
    image: CATEGORY_IMAGES['cay-thue'],
  },
  {
    id: 'all',
    title: 'Tất cả sản phẩm',
    subtitle: 'Xem toàn bộ danh mục shop',
    image: HERO_IMAGE,
  },
];

export function HeroSection({ onSelectCategory, onNavigate }: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section className="border-b border-white/[0.06]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Copy */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wider text-sky-400">
                Helix Shop · Tài Khoản & Dịch Vụ Blox Fruits
              </p>
              <h1
                className="font-display font-bold text-white tracking-tight leading-[1.12] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.15rem)' }}
              >
                Shop Tài Khoản, Trái Vĩnh Viễn, Gamepass & Cày Thuê
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Cung cấp acc Blox Fruits tự chọn, acc random, túi mù, acc Roblox random game đã chơi, trái ác quỷ vĩnh viễn (nhập Username Roblox & chọn trái), Gamepass Blox Fruits và dịch vụ cày thuê.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Xem sản phẩm</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('topup')}
                className="px-6 py-3 text-sm font-semibold text-slate-200 bg-[#151A24] border border-white/10 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Nạp tiền qua Zalo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08] text-xs sm:text-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
                  <Video className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Bảo hành quay video</span>
                </div>
                <p className="text-slate-400 text-xs">
                  Bảo hành cho acc được quay video từ đầu đến cuối không cắt ghép
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
                  <Ban className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span>Quy định chống hack</span>
                </div>
                <p className="text-slate-400 text-xs">
                  Không bảo hành với acc mua về dùng hack hoặc can thiệp
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
                  <Layers className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Kho thực tế 1-1</span>
                </div>
                <p className="text-slate-400 text-xs">
                  Random tự đếm số acc có sẵn, 1 acc chỉ 1 người mua
                </p>
              </div>
            </div>
          </div>

          {/* Right Media Showcase */}
          <div className="lg:col-span-6">
            <div className="h-full min-h-[240px] lg:min-h-[340px] rounded-xl overflow-hidden bg-[#13161F] border border-white/10 relative">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Không gian gaming esports tại Helix Shop"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#131824] to-[#0B0D12] text-center">
                  <PackageOpen className="w-10 h-10 text-sky-400 mb-3" />
                  <p className="font-display font-semibold text-white">Helix Shop</p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/60 via-transparent to-transparent pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Quick 8-Category Grid (4x2 Desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-10">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="group flex items-center gap-3 p-3 rounded-xl bg-[#13161F] border border-white/[0.08] hover:border-sky-500/40 hover:-translate-y-0.5 transition-all text-left cursor-pointer"
            >
              <div className="w-14 h-11 rounded-lg overflow-hidden bg-[#0B0D12] shrink-0">
                <img
                  src={cat.image}
                  alt={cat.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-white group-hover:text-sky-400 transition-colors truncate">
                  {cat.title}
                </h2>
                <p className="text-xs text-slate-400 truncate mt-0.5">{cat.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
