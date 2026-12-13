import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Terminal, X } from 'lucide-react';
import { verifyDevPassword } from '../utils/shopLogic';

interface DevPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function DevPasswordModal({
  isOpen,
  onClose,
  onAuthenticated,
}: DevPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setShowPassword(false);
      setErrorMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!password.trim()) {
      setErrorMsg('Vui lòng nhập mật khẩu Dev để mở quyền quản trị.');
      return;
    }
    if (!verifyDevPassword(password)) {
      setErrorMsg('Mật khẩu Dev không chính xác.');
      return;
    }
    onAuthenticated();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm bg-[#13161F] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 id="dev-modal-title" className="font-display text-base font-bold text-white">
              Xác thực Dev Quản Trị
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại Dev"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 text-xs sm:text-sm text-red-200 bg-red-500/15 border border-red-500/30 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <p className="text-xs text-slate-400 leading-relaxed">
            Nhập mật khẩu quản trị viên để mở mục <span className="text-slate-200 font-medium">Quản trị</span> (chỉnh sửa giá, kho acc, số dư và trạng thái tài khoản).
          </p>

          <div className="space-y-1.5">
            <label htmlFor="dev-password-input" className="block text-xs font-medium text-slate-300">
              Mật khẩu Dev
            </label>
            <div className="relative">
              <input
                id="dev-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                placeholder="Nhập mật khẩu Dev..."
                className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu Dev' : 'Hiện mật khẩu Dev'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-slate-300 bg-[#1A1F2C] border border-white/10 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              data-testid="dev-submit-btn"
              className="flex-1 py-2.5 px-4 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer"
            >
              Mở Quản trị
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
