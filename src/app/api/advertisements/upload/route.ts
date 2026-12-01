import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_SIZE = 5 * 1024 * 1024;
const MIME_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Advertisement uploads are not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "An image file is required." }, { status: 400 });
  }
  if (!MIME_TO_EXTENSION[file.type]) {
    return NextResponse.json({ error: "Only JPG, PNG, and WebP images are accepted." }, { status: 400 });
  }
  if (file.size < 1 || file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Image size must be between 1 byte and 5 MB." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = MIME_TO_EXTENSION[file.type];
  const storagePath = `${userData.user.id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("advertisement-media")
    .upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: "Image upload failed." }, { status: 400 });
  }

  const { data: publicUrl } = supabase.storage
    .from("advertisement-media")
    .getPublicUrl(storagePath);

  return NextResponse.json({
    mediaUrl: publicUrl.publicUrl,
    storagePath,
  });
}
