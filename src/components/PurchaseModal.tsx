import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Check, Wallet, X } from 'lucide-react';
import type { OrderRecord, ProductItem, UserProfile } from '../types/shop';
import { formatVND, validateRobloxUsername } from '../utils/shopLogic';
import { purchaseProductTransaction } from '../services/shopService';

interface PurchaseModalProps {
  product: ProductItem | null;
  user: UserProfile | null;
  onClose: () => void;
  onGoToTopup: () => void;
  onGoToHistory: (tab: 'accounts' | 'services') => void;
}

export function PurchaseModal({
  product,
  user,
  onClose,
  onGoToTopup,
  onGoToHistory,
}: PurchaseModalProps) {
  const [robloxUsername, setRobloxUsername] = useState('');
  const [selectedFruitId, setSelectedFruitId] = useState('');
  const [serviceInput, setServiceInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const hasFruitPicker = Boolean(product?.fruitOptions && product.fruitOptions.length > 0);
  const isPermFruitOrGamepass =
    product?.category === 'trai-vinh-vien' || product?.category === 'gamepass';

  useEffect(() => {
    setRobloxUsername('');
    setServiceInput('');
    setSelectedFruitId(product?.fruitOptions?.[0]?.id || '');
    setErrorMsg(null);
    setCompletedOrder(null);
    setCopied(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product || !user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, user, submitting, onClose]);

  if (!product || !user) return null;

  const selectedFruit = hasFruitPicker
    ? product.fruitOptions?.find((f) => f.id === selectedFruitId) || product.fruitOptions?.[0]
    : undefined;

  const effectivePrice = selectedFruit ? selectedFruit.price : product.price;
  const isBalanceEnough = user.balance >= effectivePrice;
  const missingAmount = Math.max(0, effectivePrice - user.balance);

  const handleConfirmPurchase = async () => {
    setErrorMsg(null);

    let finalServiceInput = serviceInput.trim();

    if (isPermFruitOrGamepass) {
      const usernameErr = validateRobloxUsername(robloxUsername);
      if (usernameErr) {
        setErrorMsg(usernameErr);
        return;
      }
      if (hasFruitPicker && !selectedFruit) {
        setErrorMsg('Vui lòng chọn trái ác quỷ vĩnh viễn muốn mua.');
        return;
      }
      finalServiceInput = selectedFruit
        ? `Username Roblox: ${robloxUsername.trim()} | Trái: ${selectedFruit.name}`
        : `Username Roblox: ${robloxUsername.trim()}`;
    } else if (product.isService && !finalServiceInput) {
      setErrorMsg('Vui lòng nhập tài khoản Roblox & ghi chú để đội ngũ cày thuê tiếp nhận đơn.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await purchaseProductTransaction({
        user,
        product,
        serviceInput: finalServiceInput || undefined,
        selectedFruitId: selectedFruit?.id,
      });
      setCompletedOrder(order);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể hoàn tất giao dịch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredential = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-[#13161F] border border-white/10 rounded-xl shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <h2 id="purchase-modal-title" className="font-display text-lg font-bold text-white">
            {completedOrder ? 'Thanh toán thành công' : 'Xác nhận đơn hàng'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại mua hàng"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {completedOrder ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    Đơn hàng #{completedOrder.id.slice(-6).toUpperCase()} đã được xử lý
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    Số dư còn lại:{' '}
                    <span className="font-mono font-semibold text-sky-400 tabular-nums">
                      {formatVND(user.balance)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="p-4 bg-[#0B0D12] border border-white/10 rounded-lg space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    {completedOrder.orderType === 'account'
                      ? 'Thông tin tài khoản bàn giao'
                      : 'Chi tiết đơn hàng'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCredential(completedOrder.deliveredData)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                </div>
                <p className="font-mono text-sm text-white break-all bg-[#13161F] p-3 rounded-md border border-white/[0.06]">
                  {completedOrder.deliveredData}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToHistory(completedOrder.orderType === 'service' ? 'services' : 'accounts');
                  }}
                  className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
                >
                  Xem trong Lịch sử
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-4 text-sm font-semibold text-slate-200 bg-[#1A1F2C] border border-white/10 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                >
                  Tiếp tục mua sắm
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Product summary */}
              <div className="flex items-start gap-4 p-3.5 bg-[#0B0D12] border border-white/[0.08] rounded-lg">
                <img
                  src={product.image}
                  alt={product.title}
                  referrerPolicy="no-referrer"
                  className="w-20 h-16 object-cover rounded-md shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-sky-400 font-medium">
                    {product.game} · {product.categoryLabel}
                  </p>
                  <h3 className="text-sm font-semibold text-white mt-0.5 line-clamp-2">
                    {product.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{product.deliveryNote}</p>
                </div>
              </div>

              {/* Permanent Fruit Picker + Roblox Username (for trai-vinh-vien / gamepass) */}
              {isPermFruitOrGamepass && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="roblox-username-input" className="block text-xs font-medium text-slate-300">
                      Nhập Username Roblox cần mua (chính xác từng ký tự)
                    </label>
                    <input
                      id="roblox-username-input"
                      type="text"
                      value={robloxUsername}
                      onChange={(e) => setRobloxUsername(e.target.value)}
                      placeholder="Ví dụ: Luffy_BloxVN"
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  {hasFruitPicker && product.fruitOptions && (
                    <div className="space-y-2">
                      <label htmlFor="perm-fruit-select" className="block text-xs font-medium text-slate-300">
                        Chọn Trái Ác Quỷ Vĩnh Viễn muốn mua
                      </label>
                      <select
                        id="perm-fruit-select"
                        value={selectedFruit?.id || ''}
                        onChange={(e) => setSelectedFruitId(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-sky-500/40 rounded-lg text-white focus:outline-none focus:border-sky-500 cursor-pointer"
                      >
                        {product.fruitOptions.map((fruit) => (
                          <option key={fruit.id} value={fruit.id}>
                            {fruit.name} — {formatVND(fruit.price)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Standard Boosting Service Input */}
              {!isPermFruitOrGamepass && product.isService && isBalanceEnough && (
                <div className="space-y-1.5">
                  <label htmlFor="service-account-input" className="block text-xs font-medium text-slate-300">
                    Thông tin tài khoản Roblox cần cày thuê (TK / MK / Ghi chú)
                  </label>
                  <textarea
                    id="service-account-input"
                    rows={3}
                    value={serviceInput}
                    onChange={(e) => setServiceInput(e.target.value)}
                    placeholder="Ví dụ: TK: RobloxPro123 | MK: ****** | Cần Up Tộc Cyborg V4 Full Gear"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              {/* Price & Balance Breakdown */}
              <div className="space-y-2 text-sm border-y border-white/[0.08] py-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Giá thanh toán</span>
                  <span
                    data-testid="purchase-effective-price"
                    className="font-mono font-bold text-white tabular-nums"
                  >
                    {formatVND(effectivePrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Số dư ví hiện tại</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      isBalanceEnough ? 'text-sky-400' : 'text-amber-400'
                    }`}
                  >
                    {formatVND(user.balance)}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-[#0B0D12] border border-white/[0.06] rounded-lg text-xs text-slate-400 leading-relaxed">
                Lưu ý bảo hành: Chỉ bảo hành cho acc được quay video từ đầu đến cuối không cắt ghép. Không bảo hành với acc mua về dùng hack.
              </div>

              {/* Insufficient Balance Warning */}
              {!isBalanceEnough && (
                <div
                  role="alert"
                  className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg space-y-3"
                >
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-200">
                    <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-white">Số dư không đủ để thanh toán</p>
                      <p className="mt-1">
                        Bạn cần nạp thêm ít nhất{' '}
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          {formatVND(missingAmount)}
                        </span>{' '}
                        để mua gói này.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToTopup();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" aria-hidden="true" />
                    <span>Chuyển sang trang Nạp tiền</span>
                  </button>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 text-xs sm:text-sm text-red-200 bg-red-500/15 border border-red-500/30 rounded-lg"
                >
                  {errorMsg}
                </div>
              )}

              {/* Actions */}
              {isBalanceEnough && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 text-sm font-semibold text-slate-300 bg-[#1A1F2C] border border-white/10 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmPurchase}
                    className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  >
                    {submitting ? 'Đang xử lý giao dịch...' : `Xác nhận mua (${formatVND(effectivePrice)})`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
