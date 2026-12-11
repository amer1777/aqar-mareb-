import { auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyArabicError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'تم تجاوز حصة الاستخدام اليومية لقاعدة البيانات. يرجى المحاولة لاحقاً أو مراجعة خطة Firebase.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'عذراً، لا تملك الصلاحية المطلوبة لتنفيذ هذا الإجراء. تأكد من تفعيل اشتراكك أو التحقق من البريد الإلكتروني.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'طريقة تسجيل الدخول هذه غير مفعّلة بعد في لوحة Firebase Console. يمكنك الدخول فوراً عبر حساب Google، أو تفعيل البريد الإلكتروني وكلمة المرور من إعدادات Firebase Authentication.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول أو استعادة كلمة المرور.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'كلمة المرور ضعيفة جداً. يجب أن تكون 6 أحرف على الأقل.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.';
  }
  if (raw.includes('storage/unauthorized') || raw.includes('storage/unknown')) {
    return 'تعذر رفع الصورة إلى Firebase Storage. تأكد من تفعيل Firebase Storage ونشر ملف storage.rules في مشروعك.';
  }
  return 'حدث خطأ غير متوقع أثناء تنفيذ العملية. يرجى المحاولة مجدداً.';
}
