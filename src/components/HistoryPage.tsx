import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, Copy, History, Lock } from 'lucide-react';
import type { BalanceLog, HistoryTab, OrderRecord, UserProfile } from '../types/shop';
import { formatDateTimeVN, formatVND } from '../utils/shopLogic';

interface HistoryPageProps {
  user: UserProfile | null;
  initialTab: HistoryTab;
  orders: OrderRecord[];
  balanceLogs: BalanceLog[];
  onOpenAuth: (mode: 'login' | 'register') => void;
  onGoToProducts: () => void;
}

export function HistoryPage({
  user,
  initialTab,
  orders,
  balanceLogs,
  onOpenAuth,
  onGoToProducts,
}: HistoryPageProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>(initialTab);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  if (!user) {
    return (
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-md mx-auto p-8 bg-[#13161F] border border-white/10 rounded-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center mx-auto text-sky-400">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">Đăng nhập để xem lịch sử</h1>
          <p className="text-sm text-slate-400">
            Toàn bộ thông tin tài khoản đã mua, tiến độ dịch vụ cày thuê và biến động số dư được bảo mật theo tài khoản của bạn.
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

  const accountOrders = orders.filter((o) => o.orderType === 'account');
  const serviceOrders = orders.filter((o) => o.orderType === 'service');

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Lịch sử giao dịch
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tài khoản: <span className="text-slate-200 font-medium">{user.displayName}</span> · Số dư hiện tại:{' '}
            <span className="font-mono font-semibold text-sky-400 tabular-nums">
              {formatVND(user.balance)}
            </span>
          </p>
        </div>

        {/* 3 History Tabs */}
        <div
          role="tablist"
          aria-label="Phân loại lịch sử"
          className="flex items-center gap-1.5 p-1 bg-[#13161F] border border-white/10 rounded-lg overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'accounts'}
            onClick={() => setActiveTab('accounts')}
            className={`px-4 py-2 text-sm font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'accounts' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Lịch sử mua acc ({accountOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'services'}
            onClick={() => setActiveTab('services')}
            className={`px-4 py-2 text-sm font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'services' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Lịch sử dịch vụ ({serviceOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'balance'}
            onClick={() => setActiveTab('balance')}
            className={`px-4 py-2 text-sm font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'balance' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Biến động số dư ({balanceLogs.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Account Orders */}
      {activeTab === 'accounts' && (
        <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
          {accountOrders.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <History className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
              <p className="text-base font-medium text-white">Chưa có đơn mua tài khoản nào</p>
              <p className="text-sm text-slate-400">
                Các tài khoản bạn mua (Acc tự chọn, Acc random, Túi mù) sẽ hiển thị chi tiết tại đây.
              </p>
              <button
                type="button"
                onClick={onGoToProducts}
                className="mt-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg cursor-pointer"
              >
                Khám phá kho tài khoản
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Mã đơn</th>
                    <th className="px-6 py-3.5 font-medium">Sản phẩm</th>
                    <th className="px-6 py-3.5 font-medium">Thông tin bàn giao</th>
                    <th className="px-6 py-3.5 font-medium">Thanh toán</th>
                    <th className="px-6 py-3.5 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {accountOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-mono text-xs text-sky-400 whitespace-nowrap">
                        #{order.id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-6 py-4 font-medium text-white min-w-[220px]">
                        {order.productTitle}
                      </td>
                      <td className="px-6 py-4 min-w-[260px]">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono text-emerald-300 bg-[#0B0D12] px-2.5 py-1 rounded border border-white/10">
                            {order.deliveredData}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(order.id, order.deliveredData)}
                            aria-label={`Sao chép thông tin đơn ${order.id}`}
                            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                          >
                            {copiedId === order.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateTimeVN(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Service Orders */}
      {activeTab === 'services' && (
        <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
          {serviceOrders.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <History className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
              <p className="text-base font-medium text-white">Chưa có đơn dịch vụ / trái vĩnh viễn nào</p>
              <p className="text-sm text-slate-400">
                Đặt gói Trái vĩnh viễn hoặc dịch vụ cày thuê Blox Fruits để theo dõi trạng thái xử lý tại đây.
              </p>
              <button
                type="button"
                onClick={onGoToProducts}
                className="mt-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg cursor-pointer"
              >
                Xem dịch vụ Blox Fruits
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Mã đơn</th>
                    <th className="px-6 py-3.5 font-medium">Dịch vụ</th>
                    <th className="px-6 py-3.5 font-medium">Thông tin bàn giao</th>
                    <th className="px-6 py-3.5 font-medium">Trạng thái</th>
                    <th className="px-6 py-3.5 font-medium">Chi phí</th>
                    <th className="px-6 py-3.5 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {serviceOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-mono text-xs text-sky-400 whitespace-nowrap">
                        #{order.id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-6 py-4 font-medium text-white min-w-[200px]">
                        {order.productTitle}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 min-w-[220px]">
                        {order.serviceInput || order.deliveredData}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            order.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {order.status === 'completed' ? 'Hoàn thành' : 'Đang thực hiện'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                        {formatVND(order.totalAmount)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateTimeVN(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Balance Logs */}
      {activeTab === 'balance' && (
        <div className="bg-[#13161F] border border-white/[0.08] rounded-xl overflow-hidden">
          {balanceLogs.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <History className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
              <p className="text-base font-medium text-white">Chưa có biến động số dư</p>
              <p className="text-sm text-slate-400">
                Mọi giao dịch nạp tiền và mua hàng sẽ được ghi nhận minh bạch tại đây.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0E1118] text-xs text-slate-400 border-b border-white/[0.06]">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Loại giao dịch</th>
                    <th className="px-6 py-3.5 font-medium">Nội dung</th>
                    <th className="px-6 py-3.5 font-medium">Số tiền</th>
                    <th className="px-6 py-3.5 font-medium">Số dư trước</th>
                    <th className="px-6 py-3.5 font-medium">Số dư sau</th>
                    <th className="px-6 py-3.5 font-medium">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {balanceLogs.map((log) => {
                    const isPositive = log.amount >= 0;
                    return (
                      <tr key={log.id} className="hover:bg-white/[0.02]">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                              isPositive ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {isPositive ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{isPositive ? 'Cộng tiền' : 'Trừ tiền'}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-200 min-w-[220px]">{log.description}</td>
                        <td
                          className={`px-6 py-4 font-mono font-bold tabular-nums whitespace-nowrap ${
                            isPositive ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {isPositive ? `+${formatVND(log.amount)}` : `-${formatVND(Math.abs(log.amount))}`}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                          {formatVND(log.balanceBefore)}
                        </td>
                        <td className="px-6 py-4 font-mono font-semibold text-white tabular-nums whitespace-nowrap">
                          {formatVND(log.balanceAfter)}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                          {formatDateTimeVN(log.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
