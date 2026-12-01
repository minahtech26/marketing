import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function validHttpsUrl(value: unknown): value is string | null {
  if (value === null || value === undefined || value === "") return true;
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function validUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function validPlatformUrl(type: string, value: string | null): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (type === "youtube") {
      return ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"].includes(host);
    }
    if (type === "instagram") {
      return ["instagram.com", "www.instagram.com"].includes(host);
    }
    if (type === "facebook") {
      return ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.watch"].includes(host);
    }
  } catch {
    return false;
  }
  return false;
}

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Advertisement publishing is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const type = typeof body.type === "string" ? body.type : "";
  if (!["image", "youtube", "instagram", "facebook"].includes(type)) {
    return NextResponse.json({ error: "Choose a supported advertisement type." }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (title.length < 1 || title.length > 180) {
    return NextResponse.json({ error: "Title must contain 1 to 180 characters." }, { status: 400 });
  }
  if (description.length > 5000) {
    return NextResponse.json({ error: "Description is too long." }, { status: 400 });
  }

  const destinationUrl = validHttpsUrl(body.destinationUrl) ? body.destinationUrl || null : undefined;
  if (destinationUrl === undefined) {
    return NextResponse.json({ error: "Destination URL must use HTTPS." }, { status: 400 });
  }
  const businessId = body.businessId === null || body.businessId === "" ? null : body.businessId;
  const categoryId = body.categoryId === null || body.categoryId === "" ? null : body.categoryId;
  if (businessId !== null && !validUuid(businessId)) {
    return NextResponse.json({ error: "Invalid business profile." }, { status: 400 });
  }
  if (categoryId !== null && !validUuid(categoryId)) {
    return NextResponse.json({ error: "Invalid category." }, { status: 400 });
  }

  const mediaUrl = typeof body.mediaUrl === "string" && body.mediaUrl ? body.mediaUrl : null;
  const thumbnailUrl = typeof body.thumbnailUrl === "string" && body.thumbnailUrl ? body.thumbnailUrl : null;
  if (type === "image" && !mediaUrl) {
    return NextResponse.json({ error: "Upload a banner image." }, { status: 400 });
  }
  if (type !== "image" && !validPlatformUrl(type, mediaUrl)) {
    return NextResponse.json({ error: "Enter a valid supported social video URL." }, { status: 400 });
  }
  if (thumbnailUrl) {
    try {
      if (new URL(thumbnailUrl).protocol !== "https:") throw new Error();
    } catch {
      return NextResponse.json({ error: "Thumbnail URL must use HTTPS." }, { status: 400 });
    }
  }

  const { data: advertisementId, error } = await supabase.rpc("create_or_update_advertisement", {
    p_advertisement_id: null,
    p_business_id: businessId,
    p_category_id: categoryId,
    p_title: title,
    p_description: description,
    p_advertisement_type: type,
    p_destination_url: destinationUrl,
    p_media_url: mediaUrl,
    p_thumbnail_url: thumbnailUrl,
    p_platform: type === "image" ? "upload" : type,
    p_submit: body.submit === true,
  });

  if (error) {
    return NextResponse.json({ error: "Advertisement could not be saved." }, { status: 400 });
  }

  return NextResponse.json({
    id: advertisementId,
    status: body.submit === true ? "pending_review" : "draft",
  }, { status: 201 });
}
