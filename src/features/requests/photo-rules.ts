// Tarayıcı ve sunucu aynı kuralları kullanır; asıl denetim sunucudadır (process-photo.ts).
export const photoTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export type PhotoType = (typeof photoTypes)[number];
export const maxPhotoBytes = 3 * 1024 * 1024;
export const maxPhotoSide = 1600;

export const photoMessages = {
  wrongType: "Yalnızca JPEG, PNG veya WebP fotoğraf ekleyebilirsin. Başka bir dosya seç.",
  tooLarge: "Fotoğraf en fazla 3 MB olabilir. Daha küçük bir fotoğraf seç.",
  unreadable: "Fotoğraf açılamadı; dosya bozuk olabilir. Başka bir fotoğraf seç.",
};

const isPhotoType = (type: string): type is PhotoType => photoTypes.some((allowed) => allowed === type);

/** Dosyayı açmadan görülebilen sorunlar. */
export function photoProblem(file: { size: number; type: string }) {
  if (!isPhotoType(file.type)) return photoMessages.wrongType;
  if (file.size > maxPhotoBytes) return photoMessages.tooLarge;
  return null;
}

const signatures: [PhotoType, (text: string) => boolean][] = [
  ["image/jpeg", (text) => text.startsWith("\xff\xd8\xff")],
  ["image/png", (text) => text.startsWith("\x89PNG\r\n\x1a\n")],
  ["image/webp", (text) => text.startsWith("RIFF") && text.slice(8, 12) === "WEBP"],
];

/** Türü dosyanın ilk baytlarından okur; dosya adına ve bildirilen türe bakmaz. */
export function detectPhotoType(bytes: Uint8Array): PhotoType | null {
  const start = String.fromCharCode(...bytes.subarray(0, 12));
  return signatures.find(([, matches]) => matches(start))?.[0] ?? null;
}
