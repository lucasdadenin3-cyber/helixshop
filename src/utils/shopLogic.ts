import type { ProductCategory, ProductItem, UserProfile } from '../types/shop';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'stock-desc';

export const DEV_ADMIN_PASSWORD = String.fromCharCode(
  84, 111, 109, 49, 50, 51, 52, 57, 57,
);

export const ZALO_TOPUP_URL = 'https://zalo.me/0931931715';
export const ZALO_PHONE_DISPLAY = '0931931715';

export interface FilterCriteria {
  category: ProductCategory | 'all';
  query: string;
  sort: SortOption;
}

export interface PurchaseCalculationInput {
  balance: number;
  stock: number;
  price: number;
  quantity: number;
}

export type PurchaseCalculationResult =
  | {
      ok: true;
      totalAmount: number;
      newBalance: number;
      newStock: number;
    }
  | {
      ok: false;
      reason: 'INVALID_QUANTITY' | 'OUT_OF_STOCK' | 'INSUFFICIENT_BALANCE';
      message: string;
      missingAmount?: number;
    };

export function verifyDevPassword(input: string): boolean {
  return input === DEV_ADMIN_PASSWORD;
}

export function computeEffectiveStock(product: Pick<ProductItem, 'usesAccountPool' | 'accountPool' | 'manualStock'>): number {
  if (product.usesAccountPool) {
    return Array.isArray(product.accountPool) ? product.accountPool.length : 0;
  }
  return Math.max(0, Math.floor(product.manualStock || 0));
}

export function parseAccountPoolText(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function consumeAccountFromPool(pool: string[]): {
  ok: true;
  deliveredAccount: string;
  remainingPool: string[];
} | {
  ok: false;
  message: string;
} {
  if (!Array.isArray(pool) || pool.length === 0) {
    return {
      ok: false,
      message: 'Kho tài khoản cho gói này đã hết. Vui lòng chọn gói khác hoặc liên hệ Admin.',
    };
  }
  const [deliveredAccount, ...remainingPool] = pool;
  return {
    ok: true,
    deliveredAccount,
    remainingPool,
  };
}

export function checkUserBanState(
  user: Pick<UserProfile, 'banStatus' | 'banUntil' | 'banReason'>,
  nowMs: number = Date.now(),
): { isBanned: boolean; message: string | null } {
  if (user.banStatus === 'permanent') {
    return {
      isBanned: true,
      message: user.banReason
        ? `Tài khoản đã bị khóa vĩnh viễn. Lý do: ${user.banReason}`
        : 'Tài khoản của bạn đã bị khóa vĩnh viễn bởi quản trị viên.',
    };
  }
  if (user.banStatus === 'temp_1d' && user.banUntil) {
    const untilMs = new Date(user.banUntil).getTime();
    if (Number.isFinite(untilMs) && untilMs > nowMs) {
      return {
        isBanned: true,
        message: `Tài khoản đang bị tạm khóa 1 ngày đến ${formatDateTimeVN(user.banUntil)}.${
          user.banReason ? ` Lý do: ${user.banReason}` : ''
        }`,
      };
    }
  }
  return { isBanned: false, message: null };
}

export function formatVND(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${new Intl.NumberFormat('vi-VN').format(safeAmount)} đ`;
}

export function formatDateTimeVN(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'Vừa xong';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateRegisterForm(input: {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (!input.displayName.trim() || input.displayName.trim().length < 2) {
    return 'Vui lòng nhập tên hiển thị tối thiểu 2 ký tự.';
  }
  if (!validateEmail(input.email)) {
    return 'Địa chỉ email không đúng định dạng.';
  }
  if (input.password.length < 6) {
    return 'Mật khẩu quá yếu. Vui lòng nhập tối thiểu 6 ký tự.';
  }
  if (input.password !== input.confirmPassword) {
    return 'Mật khẩu xác nhận không khớp.';
  }
  return null;
}

export function validateLoginForm(input: { email: string; password: string }): string | null {
  if (!validateEmail(input.email)) {
    return 'Vui lòng nhập địa chỉ email hợp lệ.';
  }
  if (!input.password) {
    return 'Vui lòng nhập mật khẩu.';
  }
  return null;
}

export function validateTopupForm(input: {
  method: 'zalo' | 'card';
  amount: number;
  telco?: string;
  cardSerial?: string;
  cardPin?: string;
}): string | null {
  if (!Number.isFinite(input.amount) || input.amount < 10000) {
    return 'Số tiền nạp tối thiểu là 10.000 đ.';
  }
  if (input.method === 'card') {
    if (!input.telco) {
      return 'Vui lòng chọn nhà mạng thẻ cào.';
    }
    if (!input.cardSerial || input.cardSerial.trim().length < 8) {
      return 'Số seri thẻ cào phải có ít nhất 8 ký tự.';
    }
    if (!input.cardPin || input.cardPin.trim().length < 8) {
      return 'Mã thẻ cào phải có ít nhất 8 ký tự.';
    }
  }
  return null;
}

export function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản. Vui lòng sử dụng email khác hoặc đăng nhập.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu. Vui lòng chọn mật khẩu từ 6 ký tự trở lên.';
    case 'auth/invalid-email':
      return 'Định dạng email không hợp lệ.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/too-many-requests':
      return 'Bạn đã thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra Internet và thử lại.';
    default:
      return 'Đã xảy ra lỗi xác thực. Vui lòng kiểm tra lại thông tin.';
  }
}

export function executePurchaseCalculation(
  input: PurchaseCalculationInput,
): PurchaseCalculationResult {
  const qty = Math.floor(input.quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    return {
      ok: false,
      reason: 'INVALID_QUANTITY',
      message: 'Số lượng mua phải lớn hơn hoặc bằng 1.',
    };
  }
  if (input.stock < qty) {
    return {
      ok: false,
      reason: 'OUT_OF_STOCK',
      message: 'Sản phẩm hiện đã hết hàng hoặc không đủ số lượng trong kho.',
    };
  }

  const totalAmount = input.price * qty;
  if (input.balance < totalAmount) {
    const missingAmount = totalAmount - input.balance;
    return {
      ok: false,
      reason: 'INSUFFICIENT_BALANCE',
      missingAmount,
      message: `Số dư hiện tại không đủ. Bạn còn thiếu ${formatVND(missingAmount)} để thanh toán gói này.`,
    };
  }

  return {
    ok: true,
    totalAmount,
    newBalance: input.balance - totalAmount,
    newStock: input.stock - qty,
  };
}

export function filterProducts(products: ProductItem[], criteria: FilterCriteria): ProductItem[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  const filtered = products.filter((item) => {
    const matchesCategory = criteria.category === 'all' || item.category === criteria.category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.game.toLowerCase().includes(normalizedQuery) ||
      item.specs.toLowerCase().includes(normalizedQuery) ||
      item.categoryLabel.toLowerCase().includes(normalizedQuery)
    );
  });

  if (criteria.sort === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (criteria.sort === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  if (criteria.sort === 'stock-desc') {
    return [...filtered].sort((a, b) => b.stock - a.stock);
  }
  return filtered;
}

export function generateTransferMemo(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'USER01';
  return `HELIX ${clean}`;
}

export function validateRobloxUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length < 3 || trimmed.length > 32) {
    return 'Username Roblox phải có từ 3 đến 32 ký tự.';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return 'Username Roblox chỉ được chứa chữ cái, số và dấu gạch dưới (_).';
  }
  return null;
}

export function parseFruitOptionsText(raw: string): Array<{ id: string; name: string; price: number }> {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => {
      const [namePart, pricePart] = line.split('|').map((s) => s.trim());
      const parsedPrice = Math.max(1000, Math.round(Number(pricePart?.replace(/[^0-9]/g, '')) || 0));
      return {
        id: `fruit_${index + 1}`,
        name: namePart || `Trái #${index + 1}`,
        price: parsedPrice,
      };
    })
    .filter((f) => f.price > 0);
}

export function resolveLocalCatalogProducts<T>(input: {
  existing: T[] | null;
  hasSeededBefore: boolean;
  initialCatalog: T[];
}): { products: T[]; shouldPersistSeed: boolean } {
  if (Array.isArray(input.existing)) {
    return { products: input.existing, shouldPersistSeed: false };
  }
  if (input.hasSeededBefore) {
    return { products: [], shouldPersistSeed: false };
  }
  return { products: input.initialCatalog, shouldPersistSeed: true };
}

export function filterDeletedCatalogFallback<T extends { id: string }>(
  initialCatalog: T[],
  deletedIds: string[],
): T[] {
  if (!Array.isArray(deletedIds) || deletedIds.length === 0) {
    return initialCatalog;
  }
  const deletedSet = new Set(deletedIds);
  return initialCatalog.filter((item) => !deletedSet.has(item.id));
}

