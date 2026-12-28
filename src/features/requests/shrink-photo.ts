import { maxPhotoSide, photoTypes } from "./photo-rules";

const smallEnough = 1024 * 1024;

/**
 * Büyük fotoğrafı göndermeden önce tarayıcıda küçültür; telefon fotoğrafları 3 MB sınırını çoğu zaman aşar.
 * Yalnızca kolaylıktır: küçültülemeyen dosya olduğu gibi döner, kararı sunucu verir.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  if (!photoTypes.some((type) => type === file.type)) return file;
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, maxPhotoSide / Math.max(image.width, image.height));
    if (scale === 1 && file.size <= smallEnough) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    // JPEG saydamlık taşımaz; saydam alan siyah yerine beyaz olur.
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.jpg`, { type: blob.type });
  } catch {
    return file;
  }
}
