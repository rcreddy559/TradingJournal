export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_URL_PREFIX = "/assets/images/";
export const IMAGE_UPLOAD_ENDPOINT = "/api/trade-images";

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

export const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
};

const SAFE_IMAGE_NAME = /^[a-z0-9][a-z0-9_-]*-\d+-[a-f0-9]+\.(png|jpg|gif|webp)$/;

/** Strips the extension and anything that is not [a-z0-9_-]; never empty. */
export const sanitizeBaseName = (originalName: string): string => {
  const withoutPath = originalName.split(/[\\/]/).pop() ?? "";
  const withoutExt = withoutPath.replace(/\.[^.]*$/, "");
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "trade";
};

/**
 * Builds `<base>-<timestamp>-<random>.<ext>`. The extension comes from the
 * validated MIME type, never from the user-supplied name.
 */
export const generateUniqueImageName = (
  originalName: string,
  mimeType: string,
  now: number = Date.now(),
  randomHex: string = Math.random().toString(16).slice(2, 10).padEnd(8, "0"),
): string => {
  const ext = IMAGE_EXTENSIONS[mimeType.toLowerCase()];
  if (!ext) throw new Error(`Unsupported image type: ${mimeType}`);
  return `${sanitizeBaseName(originalName)}-${now}-${randomHex}.${ext}`;
};

/** True only for names produced by generateUniqueImageName (no traversal). */
export const isSafeImageName = (name: string): boolean =>
  SAFE_IMAGE_NAME.test(name);

/** Uploads the file to assets/images/ and resolves with its served URL. */
export const uploadTradeImage = async (file: File): Promise<string> => {
  const response = await fetch(
    `${IMAGE_UPLOAD_ENDPOINT}?name=${encodeURIComponent(file.name)}`,
    { method: "POST", headers: { "Content-Type": file.type }, body: file },
  );
  if (!response.ok) throw new Error(`Image upload failed (${response.status})`);
  const { url } = (await response.json()) as { url: string };
  return url;
};

export const validateImageFile = (
  mimeType: string,
  size: number,
): string | null => {
  if (!IMAGE_EXTENSIONS[mimeType.toLowerCase()]) {
    return "Only PNG, JPEG, GIF or WebP images are allowed.";
  }
  if (size > IMAGE_MAX_BYTES) {
    return `Image must be ${IMAGE_MAX_BYTES / (1024 * 1024)} MB or smaller.`;
  }
  return null;
};
