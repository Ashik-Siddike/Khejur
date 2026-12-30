import crypto from "node:crypto";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

/**
 * Signed server-side upload to Cloudinary REST API using native Node crypto
 * (zero extra npm dependencies, zero secret exposure to browser).
 */
export async function uploadToCloudinary(
  fileBuffer: Buffer,
  mimeType: string,
  options: {
    folder?: string;
    publicId?: string;
    overwrite?: boolean;
  } = {}
): Promise<CloudinaryUploadResult> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary environment variables are missing.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = options.folder || "muslim-corner/varieties";
  const overwrite = options.overwrite ?? true;

  // Cloudinary signature requires alphabetical sorted params without file/api_key/resource_type
  const signParams: Record<string, string | number> = {
    folder,
    overwrite: overwrite ? "true" : "false",
    timestamp,
  };
  if (options.publicId) signParams.public_id = options.publicId;

  const toSign =
    Object.keys(signParams)
      .sort()
      .map((k) => `${k}=${signParams[k]}`)
      .join("&") + apiSecret;

  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  const form = new FormData();
  const base64Data = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;
  form.append("file", base64Data);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", folder);
  form.append("overwrite", overwrite ? "true" : "false");
  if (options.publicId) form.append("public_id", options.publicId);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: form,
    }
  );

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data?.error?.message || `Cloudinary HTTP ${res.status}`);
  }

  return {
    secureUrl: data.secure_url as string,
    publicId: data.public_id as string,
    width: data.width,
    height: data.height,
    format: data.format,
  };
}
