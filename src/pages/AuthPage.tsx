import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { ACCOUNT_TYPE_LABELS } from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { auth } from '../lib/firebase';
import { getFriendlyArabicError } from '../lib/firestoreError';
import { ensureUserProfile } from '../services/firestoreService';
import type { AccountType } from '../types';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage() {
  const { firebaseUser, signInWithGoogle, showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    ['login', 'register', 'reset'].includes(initialMode) ? initialMode : 'login'
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('visitor');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (firebaseUser) {
      navigate('/profile', { replace: true });
    }
  }, [firebaseUser, navigate]);

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate('/profile', { replace: true });
    } catch (err) {
      setErrorMsg(getFriendlyArabicError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        showToast('تم تسجيل الدخول بنجاح.', 'success');
        navigate('/profile', { replace: true });
      } else if (mode === 'register') {
        if (fullName.trim().length < 2) {
          setErrorMsg('يرجى إدخال الاسم الكامل (حرفان على الأقل).');
          setSubmitting(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await ensureUserProfile({
          uid: cred.user.uid,
          email: cred.user.email || email.trim(),
          fullName: fullName.trim(),
          phone: phone.trim(),
          accountType,
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore verification email rate limit issues
        }
        showToast('تم إنشاء الحساب بنجاح! يرجى تأكيد بريدك الإلكتروني لتفعيل كافة الصلاحيات.', 'success');
        navigate('/profile', { replace: true });
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMsg('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح.');
      }
    } catch (err) {
      setErrorMsg(getFriendlyArabicError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF8F3] min-h-[78vh] py-16 px-4">
      <div className="max-w-md mx-auto bg-white border border-[#E4DFD4] p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold text-[#8E6F36]">حسابات عقار مأرب</p>
          <h1 className="font-display text-3xl font-bold text-[#0D281D]">
            {mode === 'login'
              ? 'تسجيل الدخول'
              : mode === 'register'
                ? 'إنشاء حساب جديد'
                : 'استعادة كلمة المرور'}
          </h1>
          <p className="text-xs text-[#555D58]">
            {mode === 'login'
              ? 'ادخل إلى حسابك لإدارة عقاراتك أو مفضلتك واشتراكاتك.'
              : mode === 'register'
                ? 'انضم إلى منصة عقار مأرب كمعلن أو باحث مميز أو زائر مسجل.'
                : 'أدخل بريدك الإلكتروني لإرسال رابط إعادة تعيين كلمة المرور.'}
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 bg-[#F3EFE6] p-1 border border-[#E4DFD4]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 text-xs font-semibold transition-colors ${
              mode === 'login' ? 'bg-[#0D281D] text-[#FAF8F3]' : 'text-[#4A524E]'
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
              setInfoMsg('');
            }}
            className={`py-2 text-xs font-semibold transition-colors ${
              mode === 'register' ? 'bg-[#0D281D] text-[#FAF8F3]' : 'text-[#4A524E]'
            }`}
          >
            إنشاء حساب جديد
          </button>
        </div>

        {/* Primary Fast Google Sign-In (Pre-configured with Firebase) */}
        {mode !== 'reset' && (
          <div className="space-y-4">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleGoogleLogin()}
              className="w-full py-3 px-4 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] transition-colors text-sm font-semibold flex items-center justify-center gap-3 disabled:opacity-50"
            >
              <span>المتابعة السريعة عبر حساب Google</span>
            </button>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-[#E4DFD4]" />
              <span className="px-3 text-xs text-[#6B736E]">أو عبر البريد الإلكتروني</span>
              <div className="flex-1 border-t border-[#E4DFD4]" />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="الاسم أو اسم المكتب العقاري"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">رقم الهاتف (اختياري)</label>
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="مثال: 77XXXXXXX"
                  dir="ltr"
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#555D58] mb-1">نوع الحساب</label>
                <select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as AccountType)}
                  className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
                >
                  {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((key) => (
                    <option key={key} value={key}>
                      {ACCOUNT_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#555D58] mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
              className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm text-right"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#555D58]">كلمة المرور</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-xs text-[#8E6F36] hover:underline"
                  >
                    نسيت كلمة المرور؟
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3 bg-[#FAF8F3] border border-[#D9D3C5] text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#B89352] text-[#0D281D] hover:bg-[#C9A86A] transition-colors text-sm font-bold disabled:opacity-50"
          >
            {submitting
              ? 'جارٍ المعالجة...'
              : mode === 'login'
                ? 'دخول بالبريد الإلكتروني'
                : mode === 'register'
                  ? 'إنشاء الحساب'
                  : 'إرسال رابط الاستعادة'}
          </button>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full py-2 text-xs text-[#555D58] hover:text-[#0D281D]"
            >
              العودة إلى تسجيل الدخول
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
