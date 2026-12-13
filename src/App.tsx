import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminPage } from './components/AdminPage';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { DevPasswordModal } from './components/DevPasswordModal';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HistoryPage } from './components/HistoryPage';
import { Navbar } from './components/Navbar';
import { ProductGrid } from './components/ProductGrid';
import { PurchaseModal } from './components/PurchaseModal';
import { TopupPage } from './components/TopupPage';
import {
  getSavedDevAuth,
  logoutUser,
  setSavedDevAuth,
  subscribeAuthAndProfile,
  subscribeDevProfile,
  subscribeProducts,
  subscribeUserHistory,
} from './services/shopService';
import type {
  AppRoute,
  BalanceLog,
  HistoryTab,
  OrderRecord,
  ProductCategory,
  ProductItem,
  TopupRequest,
  UserProfile,
} from './types/shop';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [topupMethod, setTopupMethod] = useState<'zalo' | 'card'>('zalo');
  const [historyTab, setHistoryTab] = useState<HistoryTab>('accounts');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [devProfile, setDevProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [isDev, setIsDev] = useState<boolean>(() => getSavedDevAuth());
  const [devModalOpen, setDevModalOpen] = useState(false);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [balanceLogs, setBalanceLogs] = useState<BalanceLog[]>([]);
  const [topups, setTopups] = useState<TopupRequest[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [pendingProduct, setPendingProduct] = useState<ProductItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const effectiveUser = user ?? (isDev ? devProfile : null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3800);
  };

  useEffect(() => {
    const unsubAuth = subscribeAuthAndProfile((profile, ready, banNotice) => {
      setUser(profile);
      setAuthReady(ready);
      if (banNotice) {
        setToastMsg(banNotice);
      }
    });
    const unsubProducts = subscribeProducts((items) => {
      setProducts(items);
    });
    return () => {
      unsubAuth();
      unsubProducts();
    };
  }, []);

  useEffect(() => {
    if (!isDev) {
      setDevProfile(null);
      return;
    }
    const unsubDev = subscribeDevProfile((profile) => {
      setDevProfile(profile);
    });
    return () => {
      unsubDev();
    };
  }, [isDev, user?.uid]);

  useEffect(() => {
    if (!effectiveUser?.uid) {
      setOrders([]);
      setBalanceLogs([]);
      setTopups([]);
      return;
    }

    const unsubHistory = subscribeUserHistory(effectiveUser.uid, {
      onOrders: setOrders,
      onLogs: setBalanceLogs,
      onTopups: setTopups,
    });

    return () => {
      unsubHistory();
    };
  }, [effectiveUser?.uid]);

  const handleNavigate = (
    nextRoute: AppRoute,
    options?: {
      category?: ProductCategory | 'all';
      topupMethod?: 'zalo' | 'card';
      historyTab?: HistoryTab;
    },
  ) => {
    if (nextRoute === 'admin' && !isDev) {
      setDevModalOpen(true);
      return;
    }
    if (options?.category) setSelectedCategory(options.category);
    if (options?.topupMethod) setTopupMethod(options.topupMethod);
    if (options?.historyTab) setHistoryTab(options.historyTab);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleBuyClick = (product: ProductItem) => {
    if (!effectiveUser) {
      setPendingProduct(product);
      setAuthModalMode('login');
      setAuthModalOpen(true);
      showToast('Vui lòng đăng nhập để mua sản phẩm.');
      return;
    }
    setPendingProduct(product);
  };

  const handleLogout = async () => {
    await logoutUser();
    setPendingProduct(null);
    showToast('Bạn đã đăng xuất khỏi hệ thống.');
  };

  const handleDevAuthenticated = () => {
    setSavedDevAuth(true);
    setIsDev(true);
    setDevModalOpen(false);
    setRoute('admin');
    showToast('Đã mở quyền Dev — Mục Quản trị đã được kích hoạt.');
  };

  const handleExitDev = () => {
    setSavedDevAuth(false);
    setIsDev(false);
    if (route === 'admin') {
      setRoute('home');
    }
    showToast('Đã thoát chế độ Dev.');
  };

  const activePurchaseProduct =
    effectiveUser && pendingProduct
      ? products.find((p) => p.id === pendingProduct.id) || pendingProduct
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F3F4F6]">
      <AnnouncementBanner />

      <Navbar
        currentRoute={route}
        user={user}
        devProfile={devProfile}
        authReady={authReady}
        isDev={isDev}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onOpenDevModal={() => setDevModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {route === 'home' && (
          <>
            <HeroSection
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                const el = document.getElementById('catalog-section');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              onNavigate={(nextRoute) => handleNavigate(nextRoute)}
            />
            <ProductGrid
              products={products}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onBuyClick={handleBuyClick}
            />
          </>
        )}

        {route === 'products' && (
          <ProductGrid
            products={products}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onBuyClick={handleBuyClick}
          />
        )}

        {route === 'topup' && (
          <TopupPage
            key={topupMethod}
            user={effectiveUser}
            initialMethod={topupMethod}
            topups={topups}
            onOpenAuth={handleOpenAuth}
            onToast={showToast}
          />
        )}

        {route === 'history' && (
          <HistoryPage
            user={effectiveUser}
            initialTab={historyTab}
            orders={orders}
            balanceLogs={balanceLogs}
            onOpenAuth={handleOpenAuth}
            onGoToProducts={() => handleNavigate('products', { category: 'all' })}
          />
        )}

        {route === 'admin' && (
          <AdminPage
            isDev={isDev}
            currentUser={user}
            devProfile={devProfile}
            products={products}
            onOpenDevModal={() => setDevModalOpen(true)}
            onExitDev={handleExitDev}
            onToast={showToast}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccessToast={(msg) => {
          showToast(msg);
        }}
      />

      <DevPasswordModal
        isOpen={devModalOpen}
        onClose={() => setDevModalOpen(false)}
        onAuthenticated={handleDevAuthenticated}
      />

      <PurchaseModal
        product={activePurchaseProduct}
        user={effectiveUser}
        onClose={() => setPendingProduct(null)}
        onGoToTopup={() => handleNavigate('topup', { topupMethod: 'zalo' })}
        onGoToHistory={(tab) => handleNavigate('history', { historyTab: tab })}
      />

      {/* Clean non-blocking Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-2.5 px-4 py-3 bg-[#151A26] border border-sky-500/35 text-sm text-white rounded-xl shadow-2xl"
        >
          <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
