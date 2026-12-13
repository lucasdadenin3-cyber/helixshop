import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CATEGORY_IMAGES, DEFAULT_PERM_FRUIT_OPTIONS } from '../data/catalog';
import { isFirebaseConfigured } from '../firebaseConfig';
import {
  adminAdjustUserBalance,
  adminDeleteProduct,
  adminHandleTopup,
  adminSeedCatalogToFirestore,
  adminSetUserBan,
  adminUpsertProduct,
  DEV_OWNER_UID,
  subscribeAllOrders,
  subscribeAllTopups,
  subscribeAllUsers,
} from '../services/shopService';
import type {
  OrderRecord,
  ProductCategory,
  ProductItem,
  TopupRequest,
  UserProfile,
} from '../types/shop';
import {
  checkUserBanState,
  formatDateTimeVN,
  formatVND,
  parseAccountPoolText,
  parseFruitOptionsText,
} from '../utils/shopLogic';

interface AdminPageProps {
  isDev: boolean;
  currentUser: UserProfile | null;
  devProfile: UserProfile | null;
  products: ProductItem[];
  onOpenDevModal: () => void;
  onExitDev: () => void;
  onToast: (message: string) => void;
}

type AdminTab = 'products' | 'users' | 'orders-topups';

const CATEGORY_META: Record<
  ProductCategory,
  { label: string; defaultPool: boolean; defaultService: boolean; game: 'Blox Fruits' | 'Roblox' }
> = {
  'acc-tu-chon': { label: 'Acc tự chọn', defaultPool: true, defaultService: false, game: 'Blox Fruits' },
  'acc-random': { label: 'Acc random', defaultPool: true, defaultService: false, game: 'Blox Fruits' },
  'tui-mu': { label: 'Túi mù', defaultPool: true, defaultService: false, game: 'Blox Fruits' },
  'acc-roblox-random': { label: 'Acc Roblox Random', defaultPool: true, defaultService: false, game: 'Roblox' },
  'trai-vinh-vien': { label: 'Trái vĩnh viễn', defaultPool: false, defaultService: true, game: 'Blox Fruits' },
  'gamepass': { label: 'Gamepass Blox Fruits', defaultPool: false, defaultService: true, game: 'Blox Fruits' },
  'cay-thue': { label: 'Dịch vụ cày thuê', defaultPool: false, defaultService: true, game: 'Blox Fruits' },
};

interface ProductDraft {
  id: string;
  title: string;
  category: ProductCategory;
  specs: string;
  price: string;
  originalPrice: string;
  usesAccountPool: boolean;
  poolText: string;
  manualStock: string;
  isService: boolean;
  deliveryNote: string;
  image: string;
  fruitOptionsText: string;
}

function createEmptyDraft(): ProductDraft {
  return {
    id: `bf-custom-${Date.now()}`,
    title: '',
    category: 'acc-random',
    specs: '',
    price: '50000',
    originalPrice: '',
    usesAccountPool: true,
    poolText: '',
    manualStock: '5',
    isService: false,
    deliveryNote: 'Quay video liền mạch từ đầu đến cuối không cắt ghép để được bảo hành.',
    image: CATEGORY_IMAGES['acc-random'],
    fruitOptionsText: '',
  };
}

function productToDraft(p: ProductItem): ProductDraft {
  return {
    id: p.id,
    title: p.title,
    category: p.category,
    specs: p.specs,
    price: String(p.price),
    originalPrice: p.originalPrice ? String(p.originalPrice) : '',
    usesAccountPool: p.usesAccountPool,
    poolText: (p.accountPool || []).join('\n'),
    manualStock: String(p.manualStock ?? p.stock ?? 0),
    isService: p.isService,
    deliveryNote: p.deliveryNote,
    image: p.image,
    fruitOptionsText: (p.fruitOptions || []).map((f) => `${f.name} | ${f.price}`).join('\n'),
  };
}

export function AdminPage({
  isDev,
  currentUser,
  devProfile,
  products,
  onOpenDevModal,
  onExitDev,
  onToast,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [topups, setTopups] = useState<TopupRequest[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  // Product editor state
  const [editingDraft, setEditingDraft] = useState<ProductDraft | null>(null);
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  // User management state
  const [userSearch, setUserSearch] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [balanceInputs, setBalanceInputs] = useState<Record<string, string>>({});
  const [selfAmountInput, setSelfAmountInput] = useState<string>('500000');
  const [banReasonInputs, setBanReasonInputs] = useState<Record<string, string>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const canAccessFirestoreAdmin =
    !isFirebaseConfigured ||
    Boolean(
      currentUser &&
        (currentUser.role === 'admin' ||
          currentUser.email.toLowerCase() === 'lucasdadenin3@gmail.com'),
    );

  useEffect(() => {
    if (!isDev || !canAccessFirestoreAdmin) {
      setUsers([]);
      setTopups([]);
      setOrders([]);
      return;
    }
    if (isFirebaseConfigured) {
      void adminSeedCatalogToFirestore().catch(() => {});
    }
    const unsubUsers = subscribeAllUsers(setUsers);
    const unsubTopups = subscribeAllTopups(setTopups);
    const unsubOrders = subscribeAllOrders(setOrders);
    return () => {
      unsubUsers();
      unsubTopups();
      unsubOrders();
    };
  }, [isDev, canAccessFirestoreAdmin]);

  if (!isDev) {
    return (
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-md mx-auto p-8 bg-[#13161F] border border-white/10 rounded-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">Khu vực chỉ dành cho Dev</h1>
          <p className="text-sm text-slate-400">
            Vui lòng xác thực mật khẩu Dev để truy cập bảng điều khiển quản trị kho acc, giá bán và người dùng.
          </p>
          <button
            type="button"
            onClick={onOpenDevModal}
            className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
          >
            Nhập mật khẩu Dev
          </button>
        </div>
      </section>
    );
  }

  const selfWallet = currentUser ?? devProfile;

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;
    const cleanTitle = editingDraft.title.trim();
    const numericPrice = Math.max(0, Math.round(Number(editingDraft.price) || 0));
    const numericOrig = editingDraft.originalPrice.trim()
      ? Math.max(0, Math.round(Number(editingDraft.originalPrice) || 0))
      : undefined;

    if (!cleanTitle) {
      onToast('Vui lòng nhập tên sản phẩm / dịch vụ.');
      return;
    }
    if (numericPrice <= 0) {
      onToast('Giá bán phải lớn hơn 0 đ.');
      return;
    }

    const pool = editingDraft.usesAccountPool
      ? parseAccountPoolText(editingDraft.poolText)
      : [];
    const manualStock = editingDraft.usesAccountPool
      ? 0
      : Math.max(0, Math.floor(Number(editingDraft.manualStock) || 0));

    const meta = CATEGORY_META[editingDraft.category];
    const parsedFruits =
      editingDraft.category === 'trai-vinh-vien'
        ? parseFruitOptionsText(editingDraft.fruitOptionsText)
        : undefined;

    const nextProduct: ProductItem = {
      id: editingDraft.id,
      title: cleanTitle,
      category: editingDraft.category,
      categoryLabel: meta.label,
      game: meta.game,
      specs: editingDraft.specs.trim() || `Nhập thủ công · ${meta.label}`,
      price:
        parsedFruits && parsedFruits.length > 0
          ? Math.min(...parsedFruits.map((f) => f.price))
          : numericPrice,
      originalPrice: numericOrig && numericOrig > numericPrice ? numericOrig : undefined,
      usesAccountPool: editingDraft.usesAccountPool,
      accountPool: pool,
      manualStock,
      stock: editingDraft.usesAccountPool ? pool.length : manualStock,
      image: editingDraft.image || CATEGORY_IMAGES[editingDraft.category],
      isService: editingDraft.isService,
      fruitOptions: parsedFruits && parsedFruits.length > 0 ? parsedFruits : undefined,
      deliveryNote:
        editingDraft.deliveryNote.trim() ||
        'Quay video từ đầu đến cuối không cắt ghép để được bảo hành.',
    };

    setSavingProduct(true);
    try {
      await adminUpsertProduct(nextProduct);
      onToast(
        isCreatingProduct
          ? `Đã thêm sản phẩm "${cleanTitle}" (Kho: ${nextProduct.stock}).`
          : `Đã cập nhật "${cleanTitle}" theo thời gian thực.`,
      );
      setEditingDraft(null);
      setIsCreatingProduct(false);
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Lỗi khi lưu sản phẩm.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: ProductItem) => {
    try {
      await adminDeleteProduct(product.id);
      if (editingDraft?.id === product.id) {
        setEditingDraft(null);
      }
      onToast(`Đã xóa sản phẩm "${product.title}".`);
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  };

  const handleAdjustBalance = async (targetUser: UserProfile, sign: 1 | -1, explicitAmount?: number) => {
    const raw = explicitAmount ?? Number(balanceInputs[targetUser.uid] ?? '100000');
    if (!Number.isFinite(raw) || raw <= 0) {
      onToast('Vui lòng nhập số tiền hợp lệ (> 0).');
      return;
    }
    setBusyUid(targetUser.uid);
    try {
      const delta = sign * Math.round(raw);
      await adminAdjustUserBalance({
        uid: targetUser.uid,
        deltaAmount: delta,
        reason: delta > 0 ? 'Dev cộng tiền vào tài khoản' : 'Dev trừ tiền tài khoản',
      });
      onToast(
        `${delta > 0 ? 'Đã cộng' : 'Đã trừ'} ${formatVND(Math.abs(delta))} cho ${targetUser.displayName}.`,
      );
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Lỗi điều chỉnh số dư.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleBanUser = async (
    targetUser: UserProfile,
    banStatus: 'active' | 'temp_1d' | 'permanent',
  ) => {
    setBusyUid(targetUser.uid);
    try {
      await adminSetUserBan({
        uid: targetUser.uid,
        banStatus,
        reason: banReasonInputs[targetUser.uid],
      });
      if (banStatus === 'active') {
        onToast(`Đã mở khóa cho ${targetUser.email}.`);
      } else if (banStatus === 'temp_1d') {
        onToast(`Đã tạm khóa 1 ngày tài khoản ${targetUser.email}.`);
      } else {
        onToast(`Đã ban vĩnh viễn tài khoản ${targetUser.email}.`);
      }
    } catch (err: unknown) {
      onToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái khóa.');
    } finally {
      setBusyUid(null);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.categoryLabel.toLowerCase().includes(q) ||
      p.specs.toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q)
    );
  });

  const pendingTopupsCount = topups.filter((t) => t.status === 'pending').length;

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-[#13161F] border border-amber-500/25 rounded-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
              Bảng Quản Trị Hệ Thống · Helix Shop
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400">
            Chỉnh sửa kho acc, giá bán, danh sách trái vĩnh viễn, cộng/trừ tiền bản thân hoặc người khác và quản lý khóa tài khoản.
            {selfWallet && (
              <span className="ml-2 text-sky-400 font-medium">
                Ví đang dùng: {selfWallet.displayName} ({formatVND(selfWallet.balance)})
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onExitDev}
          className="self-start md:self-auto px-4 py-2 text-xs font-semibold text-amber-200 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          Thoát chế độ Dev
        </button>
      </div>

      {!canAccessFirestoreAdmin && (
        <div
          role="alert"
          className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3 text-xs sm:text-sm text-amber-200"
        >
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Cloud Firestore đã được kích hoạt bảo mật. Vui lòng đăng nhập bằng tài khoản quản trị viên (<code className="font-mono text-white">lucasdadenin3@gmail.com</code> hoặc tài khoản có quyền admin trong Firestore) để đồng bộ danh sách người dùng, duyệt nạp và cập nhật kho lên máy chủ.
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Phân mục quản trị"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'products'}
          onClick={() => setActiveTab('products')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeTab === 'products'
              ? 'bg-sky-600 text-white'
              : 'bg-[#13161F] text-slate-300 border border-white/[0.08] hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" aria-hidden="true" />
          <span>Kho Acc, Giá & Dịch vụ ({products.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          onClick={() => setActiveTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeTab === 'users'
              ? 'bg-sky-600 text-white'
              : 'bg-[#13161F] text-slate-300 border border-white/[0.08] hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>Người dùng, MK & Tiền ({users.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders-topups'}
          onClick={() => setActiveTab('orders-topups')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeTab === 'orders-topups'
              ? 'bg-sky-600 text-white'
              : 'bg-[#13161F] text-slate-300 border border-white/[0.08] hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4" aria-hidden="true" />
          <span>
            Duyệt Nạp ({pendingTopupsCount}) & Đơn Hàng ({orders.length})
          </span>
        </button>
      </div>

      {/* TAB 1: PRODUCTS & INVENTORY */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Tìm gói acc, Roblox random, trái vĩnh viễn, gamepass..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#13161F] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCreatingProduct(true);
                setEditingDraft(createEmptyDraft());
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Thêm gói / acc thủ công</span>
            </button>
          </div>

          <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Sản phẩm / Dịch vụ</th>
                    <th className="px-5 py-3.5 font-medium">Danh mục</th>
                    <th className="px-5 py-3.5 font-medium">Giá bán</th>
                    <th className="px-5 py-3.5 font-medium">Kiểu kho</th>
                    <th className="px-5 py-3.5 font-medium">Tồn kho</th>
                    <th className="px-5 py-3.5 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-400">
                        {products.length === 0
                          ? 'Kho sản phẩm / tài khoản đang trống. Bấm "Thêm gói / acc thủ công" để thêm mới.'
                          : 'Không tìm thấy sản phẩm / acc phù hợp với từ khóa.'}
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-4 min-w-[260px]">
                          <p className="font-semibold text-white line-clamp-1">{p.title}</p>
                          <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{p.specs}</p>
                        </td>
                        <td className="px-5 py-4 text-xs text-sky-400 font-medium whitespace-nowrap">
                          {p.categoryLabel}
                        </td>
                        <td className="px-5 py-4 font-mono font-bold text-white tabular-nums whitespace-nowrap">
                          {p.fruitOptions?.length
                            ? `Từ ${formatVND(Math.min(...p.fruitOptions.map((f) => f.price)))}`
                            : formatVND(p.price)}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-300 whitespace-nowrap">
                          {p.usesAccountPool
                            ? 'Kho acc 1-1 (tự tính)'
                            : 'Nhập số lượng thủ công'}
                        </td>
                        <td className="px-5 py-4 font-mono font-semibold tabular-nums whitespace-nowrap">
                          <span className={p.stock > 0 ? 'text-emerald-400' : 'text-red-400'}>
                            {p.stock} {p.usesAccountPool ? 'acc' : 'suất'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              data-testid={`admin-edit-product-${p.id}`}
                              onClick={() => {
                                setIsCreatingProduct(false);
                                setEditingDraft(productToDraft(p));
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-sky-300 bg-sky-500/15 border border-sky-500/30 hover:bg-sky-500/25 rounded-md cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Sửa giá / kho</span>
                            </button>
                            <button
                              type="button"
                              data-testid={`admin-delete-product-${p.id}`}
                              onClick={() => handleDeleteProduct(p)}
                              aria-label={`Xóa ${p.title}`}
                              className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/15 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS, SELF DEV WALLET, PASSWORDS, BALANCE & BANS */}
      {activeTab === 'users' && (
        <div className="space-y-5">
          {/* Built-in Self Wallet Card (Works without Login / Register) */}
          {selfWallet && (
            <div
              data-testid="admin-self-wallet"
              className="p-5 bg-gradient-to-r from-[#151A28] to-[#13161F] border border-sky-500/35 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-sky-400">
                  Ví Bản Thân (Hoạt động cả khi chưa đăng nhập / đăng ký)
                </p>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h2 className="text-base font-bold text-white">{selfWallet.displayName}</h2>
                  <span className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
                    {formatVND(selfWallet.balance)}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Dùng ví này để tự cộng/trừ tiền cho bản thân và test mua hàng ngay trên trang chủ.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label htmlFor="self-wallet-amount" className="sr-only">
                  Số tiền cộng hoặc trừ cho bản thân
                </label>
                <input
                  id="self-wallet-amount"
                  type="number"
                  min={1000}
                  step={10000}
                  value={selfAmountInput}
                  onChange={(e) => setSelfAmountInput(e.target.value)}
                  className="w-36 px-3 py-2 text-sm font-mono bg-[#0B0D12] border border-white/15 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  data-testid="admin-self-add-btn"
                  disabled={busyUid === selfWallet.uid}
                  onClick={() => handleAdjustBalance(selfWallet, 1, Number(selfAmountInput))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cộng tiền bản thân</span>
                </button>
                <button
                  type="button"
                  data-testid="admin-self-sub-btn"
                  disabled={busyUid === selfWallet.uid}
                  onClick={() => handleAdjustBalance(selfWallet, -1, Number(selfAmountInput))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trừ tiền bản thân</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm theo email, tên hiển thị hoặc UID..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#13161F] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
            <p className="text-xs text-slate-400">
              Hiển thị {filteredUsers.length} tài khoản trong hệ thống
            </p>
          </div>

          <div className="space-y-4">
            {filteredUsers.map((u) => {
              const banInfo = checkUserBanState(u);
              const isDevOwner = u.uid === DEV_OWNER_UID;
              const isSelf = selfWallet?.uid === u.uid;
              const pwdVisible = Boolean(revealedPasswords[u.uid]);
              const amountVal = balanceInputs[u.uid] ?? '100000';

              return (
                <div
                  key={u.uid}
                  data-testid={`admin-user-row-${u.email}`}
                  className="p-5 bg-[#13161F] border border-white/[0.08] rounded-xl space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Identity + Password */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-white">{u.displayName}</h2>
                        {isSelf && (
                          <span className="text-xs font-semibold text-sky-400">(Bản thân)</span>
                        )}
                        {banInfo.isBanned ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                            <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                            {u.banStatus === 'permanent'
                              ? 'Ban vĩnh viễn'
                              : `Khóa 1 ngày (đến ${formatDateTimeVN(u.banUntil || '')})`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Đang hoạt động
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <span className="text-slate-500">Email:</span>
                          <code className="font-mono text-white">{u.email}</code>
                          <button
                            type="button"
                            onClick={() => handleCopy(`email-${u.uid}`, u.email)}
                            aria-label={`Sao chép email ${u.email}`}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            {copiedKey === `email-${u.uid}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {!isDevOwner && (
                          <div className="flex items-center gap-1.5 text-slate-300">
                            <span className="text-slate-500">Mật khẩu:</span>
                            <code
                              data-testid={`admin-user-pwd-${u.email}`}
                              className="font-mono text-amber-300 bg-[#0B0D12] px-2 py-0.5 rounded border border-white/10"
                            >
                              {u.savedPassword
                                ? pwdVisible
                                  ? u.savedPassword
                                  : '••••••••'
                                : 'Chưa lưu (đăng nhập lại để đồng bộ)'}
                            </code>
                            {u.savedPassword && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedPasswords((prev) => ({
                                    ...prev,
                                    [u.uid]: !prev[u.uid],
                                  }))
                                }
                                aria-label={pwdVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                              >
                                {pwdVisible ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Realtime Balance */}
                    <div className="text-left lg:text-right shrink-0">
                      <p className="text-xs text-slate-400">Số dư hiện tại</p>
                      <p
                        data-testid={`admin-user-balance-${u.email}`}
                        className="font-mono text-lg font-bold text-sky-400 tabular-nums"
                      >
                        {formatVND(u.balance)}
                      </p>
                    </div>
                  </div>

                  {/* Controls: Adjust Balance + Ban */}
                  <div className="pt-3 border-t border-white/[0.06] grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Balance Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`bal-${u.uid}`} className="sr-only">
                        Số tiền cộng hoặc trừ cho {u.email}
                      </label>
                      <input
                        id={`bal-${u.uid}`}
                        type="number"
                        min={1000}
                        step={10000}
                        value={amountVal}
                        onChange={(e) =>
                          setBalanceInputs((prev) => ({ ...prev, [u.uid]: e.target.value }))
                        }
                        className="w-36 px-3 py-1.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        disabled={busyUid === u.uid}
                        onClick={() => handleAdjustBalance(u, 1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Cộng tiền</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyUid === u.uid}
                        onClick={() => handleAdjustBalance(u, -1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Trừ tiền</span>
                      </button>
                    </div>

                    {/* Ban Controls (disabled for built-in Dev owner) */}
                    {!isDevOwner && (
                      <div className="flex flex-wrap items-center lg:justify-end gap-2">
                        <input
                          type="text"
                          value={banReasonInputs[u.uid] || ''}
                          onChange={(e) =>
                            setBanReasonInputs((prev) => ({ ...prev, [u.uid]: e.target.value }))
                          }
                          placeholder="Lý do khóa (tùy chọn)"
                          className="w-44 px-3 py-1.5 text-xs bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                        />
                        {banInfo.isBanned ? (
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={() => handleBanUser(u, 'active')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 rounded-lg cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Mở khóa</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleBanUser(u, 'temp_1d')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 rounded-lg cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Khóa 1 ngày</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleBanUser(u, 'permanent')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-300 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25 rounded-lg cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Ban vĩnh viễn</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: TOPUPS & ORDERS */}
      {activeTab === 'orders-topups' && (
        <div className="space-y-6">
          <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Yêu cầu nạp tiền (Zalo / Thẻ cào)
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {topups.length} yêu cầu
              </span>
            </div>
            {topups.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Chưa có yêu cầu nạp tiền nào.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Người dùng</th>
                      <th className="px-5 py-3 font-medium">Phương thức</th>
                      <th className="px-5 py-3 font-medium">Số tiền</th>
                      <th className="px-5 py-3 font-medium">Trạng thái</th>
                      <th className="px-5 py-3 font-medium">Thời gian</th>
                      <th className="px-5 py-3 font-medium text-right">Duyệt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {topups.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 text-xs text-white font-mono">
                          {t.userEmail || t.userId}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-300">
                          {t.method === 'zalo'
                            ? `Zalo (${t.transferCode || '0931931715'})`
                            : `Thẻ ${t.telco || ''} · ${t.cardSerial || ''}`}
                        </td>
                        <td className="px-5 py-3.5 font-mono font-bold text-white tabular-nums">
                          {formatVND(t.amount)}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold">
                          <span
                            className={
                              t.status === 'approved'
                                ? 'text-emerald-400'
                                : t.status === 'rejected'
                                  ? 'text-red-400'
                                  : 'text-amber-400'
                            }
                          >
                            {t.status === 'approved'
                              ? 'Đã duyệt'
                              : t.status === 'rejected'
                                ? 'Từ chối'
                                : 'Chờ duyệt'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTimeVN(t.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {t.status === 'pending' && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminHandleTopup({ topupId: t.id, action: 'approved' });
                                  onToast(`Đã duyệt +${formatVND(t.amount)}.`);
                                }}
                                className="px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md cursor-pointer"
                              >
                                Duyệt (+tiền)
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminHandleTopup({ topupId: t.id, action: 'rejected' });
                                  onToast('Đã từ chối yêu cầu nạp.');
                                }}
                                className="px-3 py-1 text-xs font-semibold text-red-300 bg-red-500/15 border border-red-500/30 hover:bg-red-500/25 rounded-md cursor-pointer"
                              >
                                Từ chối
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white">
                Đơn hàng toàn hệ thống
              </h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {orders.length} đơn
              </span>
            </div>
            {orders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Chưa có đơn hàng nào được tạo.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Người mua</th>
                      <th className="px-5 py-3 font-medium">Gói sản phẩm</th>
                      <th className="px-5 py-3 font-medium">Thông tin bàn giao / Yêu cầu</th>
                      <th className="px-5 py-3 font-medium">Giá</th>
                      <th className="px-5 py-3 font-medium">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 text-xs font-mono text-sky-400">
                          {o.userEmail || o.userId}
                        </td>
                        <td className="px-5 py-3.5 text-sm font-medium text-white min-w-[200px]">
                          {o.productTitle}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-mono text-emerald-300 min-w-[220px]">
                          {o.deliveredData}
                        </td>
                        <td className="px-5 py-3.5 font-mono font-bold text-white tabular-nums whitespace-nowrap">
                          {formatVND(o.totalAmount)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTimeVN(o.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR MODAL */}
      {editingDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
        >
          <div className="w-full max-w-2xl bg-[#13161F] border border-white/10 rounded-xl shadow-2xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
              <h2 id="admin-product-editor-title" className="font-display text-lg font-bold text-white">
                {isCreatingProduct ? 'Thêm gói sản phẩm mới' : 'Chỉnh sửa sản phẩm & kho acc'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingDraft(null)}
                aria-label="Đóng trình chỉnh sửa sản phẩm"
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="edit-prod-title" className="block text-xs font-medium text-slate-300">
                    Tên gói / Tài khoản / Dịch vụ
                  </label>
                  <input
                    id="edit-prod-title"
                    type="text"
                    value={editingDraft.title}
                    onChange={(e) => setEditingDraft({ ...editingDraft, title: e.target.value })}
                    placeholder="Ví dụ: Acc Blox Fruits Kitsune Max Level..."
                    className="w-full px-3.5 py-2 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-prod-category" className="block text-xs font-medium text-slate-300">
                    Danh mục
                  </label>
                  <select
                    id="edit-prod-category"
                    value={editingDraft.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as ProductCategory;
                      const meta = CATEGORY_META[nextCat];
                      setEditingDraft({
                        ...editingDraft,
                        category: nextCat,
                        usesAccountPool: meta.defaultPool,
                        isService: meta.defaultService,
                        image: CATEGORY_IMAGES[nextCat],
                        fruitOptionsText:
                          nextCat === 'trai-vinh-vien' && !editingDraft.fruitOptionsText.trim()
                            ? DEFAULT_PERM_FRUIT_OPTIONS.map((f) => `${f.name} | ${f.price}`).join('\n')
                            : editingDraft.fruitOptionsText,
                      });
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="acc-tu-chon">Acc tự chọn</option>
                    <option value="acc-random">Acc random</option>
                    <option value="tui-mu">Túi mù</option>
                    <option value="acc-roblox-random">Acc Roblox Random</option>
                    <option value="trai-vinh-vien">Trái vĩnh viễn</option>
                    <option value="gamepass">Gamepass Blox Fruits</option>
                    <option value="cay-thue">Dịch vụ cày thuê</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-prod-specs" className="block text-xs font-medium text-slate-300">
                    Mô tả thông số / nội dung gói
                  </label>
                  <input
                    id="edit-prod-specs"
                    type="text"
                    value={editingDraft.specs}
                    onChange={(e) => setEditingDraft({ ...editingDraft, specs: e.target.value })}
                    placeholder="Level 2550 · Godhuman · Trắng thông tin"
                    className="w-full px-3.5 py-2 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-prod-price" className="block text-xs font-medium text-slate-300">
                    Giá bán mặc định (VNĐ)
                  </label>
                  <input
                    id="edit-prod-price"
                    type="number"
                    min={1000}
                    step={1000}
                    value={editingDraft.price}
                    onChange={(e) => setEditingDraft({ ...editingDraft, price: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-prod-orig-price" className="block text-xs font-medium text-slate-300">
                    Giá gốc (tùy chọn)
                  </label>
                  <input
                    id="edit-prod-orig-price"
                    type="number"
                    min={0}
                    step={1000}
                    value={editingDraft.originalPrice}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, originalPrice: e.target.value })
                    }
                    placeholder="Để trống nếu không giảm giá"
                    className="w-full px-3.5 py-2 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Fruit options editor for Trái vĩnh viễn */}
              {editingDraft.category === 'trai-vinh-vien' && (
                <div className="p-4 bg-[#0B0D12] border border-sky-500/25 rounded-lg space-y-2">
                  <label htmlFor="edit-prod-fruits" className="block text-xs font-semibold text-sky-300">
                    Danh sách Trái Vĩnh Viễn & Giá từng trái (định dạng: Tên trái | Giá VNĐ)
                  </label>
                  <textarea
                    id="edit-prod-fruits"
                    rows={5}
                    value={editingDraft.fruitOptionsText}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, fruitOptionsText: e.target.value })
                    }
                    placeholder={'Trái Kitsune Vĩnh Viễn | 420000\nTrái Buddha Vĩnh Viễn | 190000'}
                    className="w-full px-3.5 py-2 text-xs font-mono bg-[#13161F] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              {/* Inventory Mode Toggle */}
              <div className="p-4 bg-[#0B0D12] border border-white/[0.08] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">Chế độ quản lý kho</span>
                  <div className="inline-flex rounded-lg bg-[#13161F] p-1 border border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({ ...editingDraft, usesAccountPool: true, isService: false })
                      }
                      className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        editingDraft.usesAccountPool
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Kho acc 1-1 (Tự đếm dòng)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingDraft({ ...editingDraft, usesAccountPool: false })
                      }
                      className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                        !editingDraft.usesAccountPool
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Số lượng thủ công
                    </button>
                  </div>
                </div>

                {editingDraft.usesAccountPool ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="edit-prod-pool" className="text-xs font-medium text-slate-300">
                        Danh sách tài khoản (mỗi dòng 1 acc riêng biệt — 1 người mua 1 acc)
                      </label>
                      <span
                        data-testid="admin-pool-count"
                        className="text-xs font-mono font-bold text-emerald-400 tabular-nums"
                      >
                        Tự tính kho: {parseAccountPoolText(editingDraft.poolText).length} acc
                      </span>
                    </div>
                    <textarea
                      id="edit-prod-pool"
                      rows={5}
                      value={editingDraft.poolText}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, poolText: e.target.value })
                      }
                      placeholder={'TK: acc_blox_01 | MK: Pass123\nTK: acc_blox_02 | MK: Pass456'}
                      className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#13161F] border border-white/10 rounded-lg text-emerald-300 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="space-y-1.5">
                      <label htmlFor="edit-prod-manual-stock" className="block text-xs font-medium text-slate-300">
                        Số lượng thủ công còn lại
                      </label>
                      <input
                        id="edit-prod-manual-stock"
                        type="number"
                        min={0}
                        value={editingDraft.manualStock}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, manualStock: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm font-mono bg-[#13161F] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-300 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingDraft.isService}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, isService: e.target.checked })
                        }
                        className="rounded border-white/20 bg-[#13161F]"
                      />
                      <span>Yêu cầu người mua nhập Username / TK Roblox khi đặt</span>
                    </label>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-prod-note" className="block text-xs font-medium text-slate-300">
                  Nội dung ghi chú / Quy định bảo hành hiển thị khi mua
                </label>
                <input
                  id="edit-prod-note"
                  type="text"
                  value={editingDraft.deliveryNote}
                  onChange={(e) =>
                    setEditingDraft({ ...editingDraft, deliveryNote: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Thay đổi sẽ cập nhật lên gian hàng ngay lập tức.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDraft(null)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-300 bg-[#1A1F2C] border border-white/10 hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  data-testid="admin-save-product-btn"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingProduct ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
