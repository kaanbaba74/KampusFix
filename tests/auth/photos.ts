import sharp from "sharp";

type Format = "jpeg" | "png" | "webp";

export const picture = (format: Format = "jpeg", width = 40, height = 20) =>
  sharp({ create: { width, height, channels: 3, background: "#cc3300" } })
    .toFormat(format)
    .toBuffer();

/** Konum ve cihaz bilgisi taşıyan, yan çekilmiş (orientation 6) JPEG */
export const pictureWithExif = () =>
  sharp({ create: { width: 40, height: 20, channels: 3, background: "#cc3300" } })
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD0: { Make: "GizliCihaz" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 0/1 0/1" } })
    .jpeg()
    .toBuffer();

export const file = (content: Uint8Array | string, name = "foto.jpg", type = "image/jpeg") =>
  new File([typeof content === "string" ? content : new Uint8Array(content)], name, { type });
