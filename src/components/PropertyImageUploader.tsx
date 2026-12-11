import { useRef } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { FIELD_LIMITS } from '../constants/domain';
import { getFriendlyArabicError } from '../lib/firestoreError';
import {
  deletePropertyImageByUrlOrPath,
  uploadPropertyImage,
  validateImageFile,
} from '../lib/storageUpload';

export interface ManagedImageItem {
  localId: string;
  previewUrl: string;
  remoteUrl?: string;
  storagePath?: string;
  file?: File;
  progress: number;
  status: 'uploaded' | 'uploading' | 'error';
  errorMessage?: string;
}

interface PropertyImageUploaderProps {
  userId: string;
  propertyId: string;
  items: ManagedImageItem[];
  onChange: (updater: (prev: ManagedImageItem[]) => ManagedImageItem[]) => void;
  onError: (message: string) => void;
}

export function PropertyImageUploader({
  userId,
  propertyId,
  items,
  onChange,
  onError,
}: PropertyImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const runUploadForItem = async (localId: string, file: File) => {
    onChange((prev) =>
      prev.map((it) =>
        it.localId === localId ? { ...it, status: 'uploading', progress: 5, errorMessage: undefined } : it
      )
    );

    try {
      const result = await uploadPropertyImage(userId, propertyId, file, (pct) => {
        onChange((prev) =>
          prev.map((it) => (it.localId === localId ? { ...it, progress: pct } : it))
        );
      });

      onChange((prev) =>
        prev.map((it) =>
          it.localId === localId
            ? {
                ...it,
                remoteUrl: result.downloadUrl,
                storagePath: result.storagePath,
                progress: 100,
                status: 'uploaded',
                errorMessage: undefined,
              }
            : it
        )
      );
    } catch (err) {
      const msg = getFriendlyArabicError(err);
      onChange((prev) =>
        prev.map((it) =>
          it.localId === localId ? { ...it, status: 'error', errorMessage: msg } : it
        )
      );
      onError(msg);
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const remaining = FIELD_LIMITS.maxImages - items.length;
    if (remaining <= 0) {
      onError(`الحد الأقصى للصور هو ${FIELD_LIMITS.maxImages} صورة لكل عقار.`);
      return;
    }

    const chosen = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      onError(`تم اختيار أول ${remaining} صور فقط لأن الحد الأقصى هو ${FIELD_LIMITS.maxImages} صورة.`);
    }

    const newEntries: ManagedImageItem[] = [];
    for (const file of chosen) {
      const check = validateImageFile(file);
      if (!check.valid) {
        onError(check.error || 'ملف غير صالح.');
        continue;
      }
      newEntries.push({
        localId: `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        previewUrl: URL.createObjectURL(file),
        file,
        progress: 0,
        status: 'uploading',
      });
    }

    if (newEntries.length === 0) return;
    onChange((prev) => [...prev, ...newEntries]);

    // Upload each file with automatic compression & progress
    newEntries.forEach((entry) => {
      if (entry.file) {
        void runUploadForItem(entry.localId, entry.file);
      }
    });

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    onChange((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSetMain = (index: number) => {
    if (index === 0) return;
    onChange((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.unshift(moved);
      return next;
    });
  };

  const handleDelete = async (item: ManagedImageItem) => {
    onChange((prev) => prev.filter((it) => it.localId !== item.localId));
    if (item.storagePath) {
      await deletePropertyImageByUrlOrPath(item.storagePath);
    } else if (item.remoteUrl) {
      await deletePropertyImageByUrlOrPath(item.remoteUrl);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="block text-sm font-semibold text-[#0D281D]">
            صور العقار ({items.length} / {FIELD_LIMITS.maxImages})
          </label>
          <p className="text-xs text-[#555D58]">
            JPG أو PNG أو WebP بحد أقصى 5 ميجابايت للصورة. يتم ضغط الصور تلقائياً، والصورة الأولى هي الصورة الرئيسية.
          </p>
        </div>

        <button
          type="button"
          disabled={items.length >= FIELD_LIMITS.maxImages}
          onClick={() => inputRef.current?.click()}
          className="px-4 py-2.5 bg-[#0D281D] text-[#FAF8F3] hover:bg-[#143B2B] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-40"
        >
          <ImagePlus className="w-4 h-4 text-[#C9A86A]" />
          <span>إضافة صور</span>
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
        />
      </div>

      {items.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full py-12 border-2 border-dashed border-[#D9D3C5] bg-[#FAF8F3] hover:border-[#B89352] transition-colors flex flex-col items-center justify-center gap-2 text-center"
        >
          <ImagePlus className="w-8 h-8 text-[#B89352]" />
          <span className="text-sm font-semibold text-[#0D281D]">اضغط لرفع صور العقار</span>
          <span className="text-xs text-[#555D58]">يمكنك رفع حتى 15 صورة وترتيبها قبل النشر</span>
        </button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => (
            <div key={item.localId} className="bg-white border border-[#E4DFD4] overflow-hidden flex flex-col">
              <div className="relative aspect-[4/3] bg-[#F3EFE6]">
                <img
                  src={item.remoteUrl || item.previewUrl}
                  alt={`صورة العقار ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />

                {idx === 0 && (
                  <span className="absolute top-2 right-2 px-2.5 py-1 bg-[#B89352] text-[#0D281D] text-[11px] font-bold">
                    الصورة الرئيسية
                  </span>
                )}

                {item.status === 'uploading' && (
                  <div className="absolute inset-0 bg-[#0D281D]/75 flex flex-col items-center justify-center p-4 text-white">
                    <span className="text-xs font-semibold mb-2 tabular-nums">
                      جارٍ الضغط والرفع {item.progress}%
                    </span>
                    <div className="w-full h-1.5 bg-white/25 overflow-hidden">
                      <div
                        className="h-full bg-[#C9A86A] transition-all"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {item.status === 'error' && (
                  <div className="absolute inset-0 bg-red-950/85 flex flex-col items-center justify-center p-3 text-center text-white space-y-2">
                    <span className="text-xs">فشل رفع الصورة</span>
                    {item.file && (
                      <button
                        type="button"
                        onClick={() => void runUploadForItem(item.localId, item.file!)}
                        className="px-3 py-1 bg-white text-red-900 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>إعادة المحاولة</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="p-2.5 bg-[#FAF8F3] border-t border-[#EFECE4] flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="p-1.5 border border-[#D9D3C5] bg-white text-[#1E2220] disabled:opacity-30"
                    title="تقديم للأمام"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="p-1.5 border border-[#D9D3C5] bg-white text-[#1E2220] disabled:opacity-30"
                    title="تأخير للخلف"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleSetMain(idx)}
                      className="px-2 py-1.5 border border-[#D9D3C5] bg-white text-[11px] font-medium text-[#0D281D] inline-flex items-center gap-1"
                    >
                      <Star className="w-3 h-3 text-[#B89352]" />
                      <span>رئيسية</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  className="p-1.5 text-red-700 hover:bg-red-50"
                  title="حذف الصورة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
