import { NextResponse } from "next/server";
import { requireMcAdmin } from "@/lib/supabase/server";
import { isCloudinaryConfigured, uploadToCloudinary } from "@/lib/cloudinary";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png", "image/avif"]);
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: Request) {
  const admin = await requireMcAdmin();
  if (!admin.authorized || !admin.supabase) {
    return NextResponse.json({ success: false, error: admin.error }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = String(formData.get("folder") || "varieties").replace(
      /[^a-z0-9-_]/gi,
      ""
    );

    if (!file) {
      return NextResponse.json({ success: false, error: "No image file provided." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { success: false, error: "Allowed formats: WebP, JPEG, PNG, or AVIF." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: "Image must be 8 MB or smaller." },
        { status: 400 }
      );
    }

    const safeName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-z0-9-_]/gi, "-")
      .toLowerCase()
      .slice(0, 48);

    const arrayBuf = await file.arrayBuffer();
    const nodeBuf = Buffer.from(arrayBuf);

    // Prefer Cloudinary when configured (so admin replacements always go to Cloudinary CDN!)
    if (isCloudinaryConfigured()) {
      const uploaded = await uploadToCloudinary(nodeBuf, file.type, {
        folder: `muslim-corner/${rawFolder}`,
        publicId: `${safeName || "img"}-${Date.now()}`,
        overwrite: true,
      });

      return NextResponse.json({
        success: true,
        provider: "cloudinary",
        url: uploaded.secureUrl,
        path: uploaded.publicId,
      });
    }

    // Automatic fallback: Supabase Storage `mc-media`
    const ext =
      file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "webp";
    const objectPath = `${rawFolder}/${safeName || "img"}-${Date.now()}.${ext}`;

    const { error: uploadErr } = await admin.supabase.storage
      .from("mc-media")
      .upload(objectPath, new Uint8Array(arrayBuf), {
        contentType: file.type,
        upsert: true,
        cacheControl: "31536000",
      });

    if (uploadErr) {
      return NextResponse.json({ success: false, error: uploadErr.message }, { status: 400 });
    }

    const { data: pub } = admin.supabase.storage.from("mc-media").getPublicUrl(objectPath);
    return NextResponse.json({
      success: true,
      provider: "supabase",
      url: pub.publicUrl,
      path: objectPath,
    });
  } catch (err) {
    console.error("POST /api/upload:", err);
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
