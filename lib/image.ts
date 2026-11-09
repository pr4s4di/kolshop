export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  format: string;
}

/**
 * Validates that an image file is selected, scales it down proportionally within
 * maxWidth/maxHeight, and encodes it into WebP (fallback to JPEG) data URL.
 */
export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {},
): Promise<CompressedImageResult> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }

  const maxWidth = options.maxWidth ?? 600;
  const maxHeight = options.maxHeight ?? 600;
  const quality = options.quality ?? 0.8;

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to load image."));
      el.src = objectUrl;
    });

    let width = img.naturalWidth;
    let height = img.naturalHeight;

    if (width <= 0 || height <= 0) {
      throw new Error("Invalid image dimensions.");
    }

    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context not available.");
    }

    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/webp", quality);
    let format = "webp";
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", quality);
      format = "jpeg";
    }

    const sizeBytes = Math.round((dataUrl.length * 3) / 4);

    return {
      dataUrl,
      width,
      height,
      sizeBytes,
      format,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Format raw byte size into human-readable B, KB, or MB.
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = Math.round(bytes / 1024);
    return `${kb} KB`;
  }
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${mb} MB`;
}

/**
 * Determines whether Next.js Image component needs `unoptimized={true}`.
 * Data URLs (base64) and external URLs shouldn't go through Next.js image optimization.
 */
export function isUnoptimizedImage(src?: string): boolean {
  if (!src) return false;
  return src.startsWith("data:") || src.startsWith("http://") || src.startsWith("https://");
}
