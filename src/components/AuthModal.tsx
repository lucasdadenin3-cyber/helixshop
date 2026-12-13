import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, X } from 'lucide-react';
import {
  loginWithEmail,
  registerWithEmail,
  resetPasswordByEmail,
} from '../services/shopService';
import { validateLoginForm, validateRegisterForm, validateEmail } from '../utils/shopLogic';

export type AuthMode = 'login' | 'register' | 'forgot';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onSuccessToast: (message: string) => void;
}

export function AuthModal({ isOpen, initialMode, onClose, onSuccessToast }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'register') {
      const validationErr = validateRegisterForm({
        displayName,
        email,
        password,
        confirmPassword,
      });
      if (validationErr) {
        setErrorMsg(validationErr);
        return;
      }

      setSubmitting(true);
      try {
        await registerWithEmail({ displayName, email, password });
        onSuccessToast('Đăng ký tài khoản thành công! Chào mừng bạn đến với Helix Shop.');
        onClose();
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Đăng ký thất bại.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'login') {
      const validationErr = validateLoginForm({ email, password });
      if (validationErr) {
        setErrorMsg(validationErr);
        return;
      }

      setSubmitting(true);
      try {
        await loginWithEmail({ email, password });
        onSuccessToast('Đăng nhập thành công.');
        onClose();
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Forgot password
    if (!validateEmail(email)) {
      setErrorMsg('Vui lòng nhập địa chỉ email hợp lệ để khôi phục mật khẩu.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordByEmail(email);
      setInfoMsg(
        'Đã gửi liên kết đặt lại mật khẩu đến email của bạn. Vui lòng kiểm tra hộp thư đến hoặc thư rác.',
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi email đặt lại mật khẩu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#13161F] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <h2 id="auth-modal-title" className="font-display text-lg font-bold text-white">
            {mode === 'login' && 'Đăng nhập Helix Shop'}
            {mode === 'register' && 'Đăng ký tài khoản mới'}
            {mode === 'forgot' && 'Quên mật khẩu'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại tài khoản"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        {mode !== 'forgot' && (
          <div className="px-6 pt-5">
            <div className="grid grid-cols-2 p-1 bg-[#0B0D12] border border-white/[0.08] rounded-lg">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Đăng ký
              </button>
            </div>
          </div>
        )}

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

          {infoMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 text-xs sm:text-sm text-emerald-200 bg-emerald-500/15 border border-emerald-500/30 rounded-lg"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{infoMsg}</span>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-display-name" className="block text-xs font-medium text-slate-300">
                Tên hiển thị
              </label>
              <input
                id="auth-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Hải Tặc Blox"
                autoComplete="name"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  Mật khẩu
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-slate-300">
                Xác nhận mật khẩu
              </label>
              <input
                id="auth-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#0B0D12] border border-white/10 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
                ? 'Đăng nhập'
                : mode === 'register'
                  ? 'Tạo tài khoản'
                  : 'Gửi liên kết đặt lại mật khẩu'}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Quay lại đăng nhập
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
