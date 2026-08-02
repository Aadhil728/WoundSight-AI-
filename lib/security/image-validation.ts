import { createHash } from "crypto";
import { AppError } from "@/lib/errors";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type ValidatedImage = {
  buffer: Buffer;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  dataUrl: string;
  sha256: string;
};

function detectMimeType(buffer: Buffer): ValidatedImage["mimeType"] | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function validateImageUpload(file: File): Promise<ValidatedImage> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new AppError("Upload a JPEG, PNG, or WebP image.", 400, "INVALID_IMAGE_TYPE");
  }

  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    throw new AppError("Image must be between 1 byte and 5 MB.", 400, "INVALID_IMAGE_SIZE");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectMimeType(buffer);

  if (!detectedMimeType || detectedMimeType !== file.type) {
    throw new AppError("The file content does not match its image type.", 400, "INVALID_IMAGE_CONTENT");
  }

  return {
    buffer,
    mimeType: detectedMimeType,
    dataUrl: `data:${detectedMimeType};base64,${buffer.toString("base64")}`,
    sha256: createHash("sha256").update(buffer).digest("hex"),
  };
}
