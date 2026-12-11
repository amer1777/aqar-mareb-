import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { FIELD_LIMITS } from '../constants/domain';
import { storage } from './firebase';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(file: File): ImageValidationResult {
  if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `صيغة الملف "${file.name}" غير مدعومة. الصيغ المسموحة: JPG و PNG و WebP فقط.`,
    };
  }
  if (file.size > FIELD_LIMITS.maxImageBytes) {
    return {
      valid: false,
      error: `حجم الصورة "${file.name}" يتجاوز الحد الأقصى المسموح (5 ميجابايت).`,
    };
  }
  return { valid: true };
}

/**
 * Compresses an image client-side before uploading to Firebase Storage
 * to ensure fast page loading while maintaining architectural sharpness.
 */
export async function compressPropertyImage(file: File, maxDimension = 1600, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        const ratio = Math.min(maxDimension / width, maxDimension / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      const outputMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size <= FIELD_LIMITS.maxImageBytes) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        outputMime,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`تعذر معالجة الصورة "${file.name}".`));
    };

    img.src = objectUrl;
  });
}

export interface UploadedImageResult {
  downloadUrl: string;
  storagePath: string;
}

export async function uploadPropertyImage(
  userId: string,
  propertyId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedImageResult> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const compressedBlob = await compressPropertyImage(file);
  const ext = compressedBlob.type === 'image/webp' ? 'webp' : 'jpg';
  const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const storagePath = `properties/${userId}/${propertyId}/${uniqueName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, compressedBlob, {
      contentType: compressedBlob.type || 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          resolve({ downloadUrl, storagePath });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

export async function deletePropertyImageByUrlOrPath(urlOrPath: string): Promise<void> {
  try {
    const targetRef = ref(storage, urlOrPath);
    await deleteObject(targetRef);
  } catch (err) {
    // Best-effort cleanup; ignore already-missing objects
    console.warn('Storage cleanup notice:', err);
  }
}

export async function cleanupUploadedStoragePaths(paths: string[]): Promise<void> {
  await Promise.allSettled(paths.map((p) => deletePropertyImageByUrlOrPath(p)));
}
