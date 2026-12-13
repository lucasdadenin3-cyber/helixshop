export type ProductCategory =
  | 'acc-tu-chon'
  | 'acc-random'
  | 'tui-mu'
  | 'acc-roblox-random'
  | 'trai-vinh-vien'
  | 'gamepass'
  | 'cay-thue';

export interface FruitOption {
  id: string;
  name: string;
  price: number;
}

export interface ProductItem {
  id: string;
  title: string;
  category: ProductCategory;
  categoryLabel: string;
  game: 'Blox Fruits' | 'Roblox';
  specs: string;
  price: number;
  originalPrice?: number;
  /** Nếu true: số lượng tồn kho tự động tính theo số dòng trong accountPool (1 acc chỉ bán 1 lần) */
  usesAccountPool: boolean;
  /** Danh sách tài khoản riêng biệt (mỗi phần tử là 1 acc độc lập) */
  accountPool: string[];
  /** Số lượng nhập thủ công đối với dịch vụ / trái vĩnh viễn / gamepass */
  manualStock: number;
  /** Số lượng hiển thị (được đồng bộ tự động từ accountPool.length hoặc manualStock) */
  stock: number;
  image: string;
  isService: boolean;
  deliveryNote: string;
  /** Danh sách trái ác quỷ vĩnh viễn để người mua chọn trái + nhập Username Roblox */
  fruitOptions?: FruitOption[];
}

export type UserBanStatus = 'active' | 'temp_1d' | 'permanent';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  savedPassword?: string;
  balance: number;
  role: 'user' | 'admin';
  banStatus: UserBanStatus;
  banUntil?: string | null;
  banReason?: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  userEmail?: string;
  productId: string;
  productTitle: string;
  category: ProductCategory;
  orderType: 'account' | 'service';
  price: number;
  quantity: number;
  totalAmount: number;
  status: 'completed' | 'processing';
  deliveredData: string;
  serviceInput?: string;
  createdAt: string;
}

export interface BalanceLog {
  id: string;
  userId: string;
  type: 'purchase' | 'topup' | 'refund' | 'admin_adjust';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export interface TopupRequest {
  id: string;
  userId: string;
  userEmail?: string;
  method: 'zalo' | 'card';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  transferCode?: string;
  note?: string;
  telco?: string;
  cardSerial?: string;
  cardPin?: string;
  createdAt: string;
}

export type AppRoute = 'home' | 'products' | 'topup' | 'history' | 'admin';

export type HistoryTab = 'accounts' | 'services' | 'balance';
