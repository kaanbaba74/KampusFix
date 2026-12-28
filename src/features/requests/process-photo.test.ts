import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { file, picture, pictureWithExif } from "../../../tests/auth/photos";
import { maxPhotoBytes, photoMessages } from "./photo-rules";
import { cleanPhoto, readPhoto, type ReadPhoto } from "./process-photo";

const { wrongType, tooLarge } = photoMessages;
const clean = async (content: Uint8Array, name?: string, type?: string) =>
  cleanPhoto((await readPhoto(file(content, name, type))) as ReadPhoto);

describe("fotoğraf denetimi", () => {
  it.each(["jpeg", "png", "webp"] as const)("%s kabul edilir ve WebP olarak yeniden yazılır", async (format) => {
    const result = await clean(await picture(format), `foto.${format}`, `image/${format}`);
    expect(await sharp(result!).metadata()).toMatchObject({ format: "webp", width: 40, height: 20 });
  });

  it("EXIF silinir, yön görüntüye uygulanır", async () => {
    const original = await pictureWithExif();
    expect(original.includes("GizliCihaz")).toBe(true);
    const result = await clean(original);
    const metadata = await sharp(result!).metadata();
    expect(metadata).toMatchObject({ width: 20, height: 40 });
    expect([metadata.exif, metadata.xmp, metadata.iptc, metadata.orientation]).toEqual([undefined, undefined, undefined, undefined]);
    expect(result!.includes("GizliCihaz")).toBe(false);
  });

  it("dosyanın sonuna eklenmiş içerik yeni dosyaya geçmez", async () => {
    const result = await clean(Buffer.concat([await picture(), Buffer.from("<script>alert(1)</script>")]));
    expect(result).not.toBeNull();
    expect(result!.includes("<script>")).toBe(false);
  });

  it("büyük görüntü 1600 piksele küçültülür", async () => {
    const result = await clean(await picture("jpeg", 3200, 1000));
    expect(await sharp(result!).metadata()).toMatchObject({ width: 1600, height: 500 });
  });

  it.each([
    ["SVG", "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>", "x.svg", "image/svg+xml"],
    ["uzantısı değişmiş SVG", "<svg xmlns='http://www.w3.org/2000/svg'/>", "x.png", "image/png"],
    ["uzantısı değişmiş Windows programı", "MZ\x90\x00\x03", "x.jpg", "image/jpeg"],
    ["uzantısı değişmiş Linux programı", "\x7fELF", "x.webp", "image/webp"],
    ["uzantısı değişmiş HTML", "<!doctype html><script>alert(1)</script>", "x.jpg", "image/jpeg"],
    ["GIF", "GIF89a", "x.gif", "image/gif"],
    ["WebP olmayan RIFF dosyası", "RIFF\x00\x00\x00\x00WAVE", "x.webp", "image/webp"],
    ["boş dosya", "", "x.jpg", "image/jpeg"],
    ["türü bildirilmemiş dosya", "\xff\xd8\xff", "x.jpg", ""],
  ])("%s reddedilir", async (_name, content, name, type) => {
    expect(await readPhoto(file(Buffer.from(content, "latin1"), name, type))).toEqual({ problem: wrongType });
  });

  it("gerçek türü bildirilenden farklı fotoğraf reddedilir", async () => {
    expect(await readPhoto(file(await picture("png"), "x.jpg", "image/jpeg"))).toEqual({ problem: wrongType });
  });

  it("tam 3 MB geçer, bir bayt fazlası reddedilir", async () => {
    const padded = (size: number) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(size - 3)]);
    expect(await readPhoto(file(padded(maxPhotoBytes)))).toHaveProperty("hash");
    expect(await readPhoto(file(padded(maxPhotoBytes + 1)))).toEqual({ problem: tooLarge });
  });

  it("imzası doğru ama bozuk veya yarım dosya açılamaz", async () => {
    const whole = await picture("jpeg", 400, 400);
    expect(await clean(Buffer.from("\xff\xd8\xff bozuk", "latin1"))).toBeNull();
    expect(await clean(whole.subarray(0, whole.length / 2))).toBeNull();
    expect(await clean((await picture("png")).subarray(0, 40), "x.png", "image/png")).toBeNull();
  });

  it("açılınca aşırı büyüyen küçük dosya reddedilir", async () => {
    const bomb = await picture("png", 8000, 8000);
    expect(bomb.length).toBeLessThan(maxPhotoBytes);
    expect(await clean(bomb, "x.png", "image/png")).toBeNull();
  });
});
