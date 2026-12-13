import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  MessageCircle,
} from 'lucide-react';
import { createTopupRequest } from '../services/shopService';
import type { TopupRequest, UserProfile } from '../types/shop';
import {
  formatDateTimeVN,
  formatVND,
  generateTransferMemo,
  validateTopupForm,
  ZALO_PHONE_DISPLAY,
  ZALO_TOPUP_URL,
} from '../utils/shopLogic';

interface TopupPageProps {
  user: UserProfile | null;
  initialMethod: 'zalo' | 'card';
  topups: TopupRequest[];
  onOpenAuth: (mode: 'login' | 'register') => void;
  onToast: (message: string) => void;
}

const ZALO_PRESETS = [50000, 100000, 200000, 500000, 1000000];
const CARD_DENOMINATIONS = [20000, 50000, 100000, 200000, 500000];
const TELCOS = ['Viettel', 'Vinaphone', 'Mobifone', 'Zing', 'Garena'];

export function TopupPage({
  user,
  initialMethod,
  topups,
  onOpenAuth,
  onToast,
}: TopupPageProps) {
  const [method, setMethod] = useState<'zalo' | 'card'>(initialMethod);
  const [zaloAmount, setZaloAmount] = useState<string>('100000');
  const [zaloNote, setZaloNote] = useState<string>('');
  const [telco, setTelco] = useState<string>('Viettel');
  const [cardAmount, setCardAmount] = useState<number>(50000);
  const [cardSerial, setCardSerial] = useState('');
  const [cardPin, setCardPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setMethod(initialMethod);
  }, [initialMethod]);

  if (!user) {
    return (
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-md mx-auto p-8 bg-[#13161F] border border-white/10 rounded-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center mx-auto text-sky-400">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">Vui lòng đăng nhập để nạp tiền</h1>
          <p className="text-sm text-slate-400">
            Mỗi tài khoản có mã nạp riêng để liên hệ qua Zalo{' '}
            <a
              href={ZALO_TOPUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 font-semibold underline"
            >
              zalo.me/{ZALO_PHONE_DISPLAY}
            </a>{' '}
            và cộng số dư chính xác.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors cursor-pointer"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-5 py-2.5 text-sm font-semibold text-slate-200 bg-[#1A1F2C] border border-white/10 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              Đăng ký
            </button>
          </div>
        </div>
      </section>
    );
  }

  const transferMemo = generateTransferMemo(user.uid);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedAmount = method === 'zalo' ? Number(zaloAmount) : cardAmount;
    const validationErr = validateTopupForm({
      method,
      amount: parsedAmount,
      telco,
      cardSerial,
      cardPin,
    });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      await createTopupRequest({
        user,
        method,
        amount: parsedAmount,
        note: method === 'zalo' ? zaloNote.trim() || undefined : undefined,
        telco: method === 'card' ? telco : undefined,
        cardSerial: method === 'card' ? cardSerial.trim() : undefined,
        cardPin: method === 'card' ? cardPin.trim() : undefined,
      });

      setSuccessMsg(
        method === 'zalo'
          ? `Đã tạo yêu cầu nạp ${formatVND(parsedAmount)} (trạng thái: Chờ duyệt). Vui lòng nhắn Zalo ${ZALO_PHONE_DISPLAY} kèm mã ${transferMemo}.`
          : `Đã gửi thẻ ${telco} mệnh giá ${formatVND(parsedAmount)} (trạng thái: Chờ duyệt).`,
      );
      setZaloNote('');
      setCardSerial('');
      setCardPin('');
      onToast('Tạo yêu cầu nạp tiền thành công.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo yêu cầu nạp tiền.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Nạp tiền vào ví Helix Shop
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Số dư hiện tại:{' '}
            <span className="font-mono font-bold text-sky-400 tabular-nums">
              {formatVND(user.balance)}
            </span>
          </p>
        </div>

        {/* Method Tabs */}
        <div
          role="tablist"
          aria-label="Phương thức nạp tiền"
          className="inline-flex p-1 bg-[#13161F] border border-white/10 rounded-lg self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={method === 'zalo'}
            onClick={() => {
              setMethod('zalo');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              method === 'zalo' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Nạp qua Zalo</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={method === 'card'}
            onClick={() => {
              setMethod('card');
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              method === 'card' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <CreditCard className="w-4 h-4" aria-hidden="true" />
            <span>Thẻ cào điện thoại</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Topup Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 p-6 bg-[#13161F] border border-white/[0.08] rounded-xl space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-white">
            {method === 'zalo' ? 'Tạo yêu cầu nạp tiền qua Zalo' : 'Nạp tiền bằng thẻ cào'}
          </h2>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 text-xs sm:text-sm text-red-200 bg-red-500/15 border border-red-500/30 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 text-xs sm:text-sm text-emerald-200 bg-emerald-500/15 border border-emerald-500/30 rounded-lg"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {method === 'zalo' ? (
            <>
              <div className="space-y-2">
                <label htmlFor="zalo-amount-input" className="block text-xs font-medium text-slate-300">
                  Số tiền muốn nạp (VNĐ)
                </label>
                <input
                  id="zalo-amount-input"
                  type="number"
                  min={10000}
                  step={10000}
                  value={zaloAmount}
                  onChange={(e) => setZaloAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {ZALO_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setZaloAmount(String(preset))}
                      className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md border transition-colors cursor-pointer ${
                        Number(zaloAmount) === preset
                          ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                          : 'bg-[#0B0D12] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {formatVND(preset)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="zalo-note-input" className="block text-xs font-medium text-slate-300">
                  Tên Zalo / Ghi chú giao dịch (tùy chọn)
                </label>
                <input
                  id="zalo-note-input"
                  type="text"
                  value={zaloNote}
                  onChange={(e) => setZaloNote(e.target.value)}
                  placeholder="Ví dụ: Đã nhắn qua Zalo tên Minh"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting ? 'Đang gửi yêu cầu...' : 'Tạo yêu cầu nạp tiền'}
                </button>
                <a
                  href={ZALO_TOPUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="zalo-topup-link"
                  className="inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#0068FF] hover:bg-[#0055D4] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Nhắn Zalo nạp tiền ({ZALO_PHONE_DISPLAY})</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="card-telco" className="block text-xs font-medium text-slate-300">
                    Nhà mạng
                  </label>
                  <select
                    id="card-telco"
                    value={telco}
                    onChange={(e) => setTelco(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  >
                    {TELCOS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="card-denomination" className="block text-xs font-medium text-slate-300">
                    Mệnh giá thẻ
                  </label>
                  <select
                    id="card-denomination"
                    value={cardAmount}
                    onChange={(e) => setCardAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white focus:outline-none focus:border-sky-500"
                  >
                    {CARD_DENOMINATIONS.map((val) => (
                      <option key={val} value={val}>
                        {formatVND(val)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="card-serial" className="block text-xs font-medium text-slate-300">
                  Số Seri thẻ
                </label>
                <input
                  id="card-serial"
                  type="text"
                  value={cardSerial}
                  onChange={(e) => setCardSerial(e.target.value)}
                  placeholder="Nhập số seri in trên thẻ"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="card-pin" className="block text-xs font-medium text-slate-300">
                  Mã thẻ cào
                </label>
                <input
                  id="card-pin"
                  type="text"
                  value={cardPin}
                  onChange={(e) => setCardPin(e.target.value)}
                  placeholder="Nhập mã số dưới lớp tráng bạc"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Đang gửi thẻ...' : 'Gửi yêu cầu nạp thẻ cào'}
              </button>
            </>
          )}
        </form>

        {/* Instructions Panel */}
        <aside className="lg:col-span-5 p-6 bg-[#13161F] border border-white/[0.08] rounded-xl space-y-4">
          <h2 className="font-display text-lg font-bold text-white">
            {method === 'zalo' ? 'Hướng dẫn nạp tiền qua Zalo' : 'Lưu ý khi nạp thẻ cào'}
          </h2>

          {method === 'zalo' ? (
            <div className="space-y-3 text-sm">
              <div className="p-3.5 bg-[#0B0D12] border border-white/[0.06] rounded-lg space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Liên hệ Zalo Admin</span>
                  <a
                    href={ZALO_TOPUP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:text-sky-300"
                  >
                    <span>zalo.me/{ZALO_PHONE_DISPLAY}</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Số Zalo</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('zalo-phone', ZALO_PHONE_DISPLAY)}
                    className="inline-flex items-center gap-1.5 font-mono font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    <span>{ZALO_PHONE_DISPLAY}</span>
                    {copiedKey === 'zalo-phone' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="text-slate-400">Mã định danh tài khoản</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('memo', transferMemo)}
                    className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <span>{transferMemo}</span>
                    {copiedKey === 'memo' ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-400 list-disc pl-4">
                <li>
                  Bấm trực tiếp vào đường link{' '}
                  <a
                    href={ZALO_TOPUP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 underline"
                  >
                    https://zalo.me/{ZALO_PHONE_DISPLAY}
                  </a>{' '}
                  để nhắn Admin xác nhận nạp tiền.
                </li>
                <li>Gửi kèm email hoặc mã {transferMemo} để được cộng tiền ngay theo thời gian thực.</li>
                <li>Yêu cầu sau khi tạo sẽ ở trạng thái Chờ duyệt cho tới khi Admin xác nhận.</li>
              </ul>
            </div>
          ) : (
            <ul className="space-y-2 text-xs sm:text-sm text-slate-400 list-disc pl-4">
              <li>Chọn đúng nhà mạng và đúng mệnh giá thực tế của thẻ cào.</li>
              <li>Thẻ sai mệnh giá hoặc đã qua sử dụng sẽ bị từ chối.</li>
              <li>Bạn cũng có thể liên hệ trực tiếp qua Zalo {ZALO_PHONE_DISPLAY} để nạp nhanh.</li>
            </ul>
          )}
        </aside>
      </div>

      {/* Recent Topups Table */}
      <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-white">Yêu cầu nạp tiền gần đây</h2>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {topups.length} yêu cầu
          </span>
        </div>

        {topups.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Bạn chưa tạo yêu cầu nạp tiền nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                <tr>
                  <th className="px-6 py-3 font-medium">Phương thức</th>
                  <th className="px-6 py-3 font-medium">Chi tiết</th>
                  <th className="px-6 py-3 font-medium">Số tiền</th>
                  <th className="px-6 py-3 font-medium">Trạng thái</th>
                  <th className="px-6 py-3 font-medium">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {topups.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5 font-medium text-white whitespace-nowrap">
                      {item.method === 'zalo' ? 'Nạp qua Zalo' : `Thẻ ${item.telco || ''}`}
                    </td>
                    <td className="px-6 py-3.5 text-slate-300 font-mono text-xs">
                      {item.method === 'zalo'
                        ? `Zalo ${ZALO_PHONE_DISPLAY} · ${item.transferCode || ''}${item.note ? ` (${item.note})` : ''}`
                        : `Seri: ${item.cardSerial || ''}`}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                      {formatVND(item.amount)}
                    </td>
                    <td className="px-6 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          item.status === 'approved'
                            ? 'text-emerald-400'
                            : item.status === 'rejected'
                              ? 'text-red-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {item.status === 'approved'
                          ? 'Đã duyệt'
                          : item.status === 'rejected'
                            ? 'Từ chối'
                            : 'Chờ duyệt (pending)'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateTimeVN(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
