import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { detectPhotoType, maxPhotoSide, photoMessages, photoProblem } from "./photo-rules";

// Küçük bir dosya açılınca belleği doldurabilir; telefonların 50 megapiksellik fotoğrafı sığar.
const maxPixels = 51_000_000;
const maxSeconds = 10;

export type ReadPhoto = { bytes: Buffer; hash: string };

/** Boyutu, bildirilen türü ve dosya imzasını denetler. Görüntüyü açmaz. */
export async function readPhoto(file: File): Promise<ReadPhoto | { problem: string }> {
  const problem = photoProblem(file);
  if (problem) return { problem };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (detectPhotoType(bytes) !== file.type) return { problem: photoMessages.wrongType };
  return { bytes, hash: createHash("sha256").update(bytes).digest("hex") };
}

/**
 * Görüntüyü açıp WebP olarak yeniden yazar. EXIF (konum, cihaz, tarih) ve dosyaya eklenmiş başka içerik yeni dosyaya geçmez;
 * bozuk dosya burada hata verir ve null döner.
 */
export async function cleanPhoto({ bytes }: ReadPhoto) {
  try {
    return await sharp(bytes, { limitInputPixels: maxPixels })
      .timeout({ seconds: maxSeconds })
      // Yön bilgisi EXIF'tedir; silinmeden önce görüntüye uygulanır.
      .autoOrient()
      .resize({ width: maxPhotoSide, height: maxPhotoSide, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return null;
  }
}
