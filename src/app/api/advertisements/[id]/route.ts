import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function validUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: "Invalid advertisement." }, { status: 400 });

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Advertisement management is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  if (body.submit === true && (!body.title || !body.type)) {
    const { data: existing, error: fetchError } = await supabase
      .from("advertisements")
      .select("business_id,category_id,title,description,advertisement_type,destination_url,status,ad_media(media_url,thumbnail_url,platform)")
      .eq("id", id)
      .eq("advertiser_id", userData.user.id)
      .maybeSingle();
    if (fetchError || !existing) {
      return NextResponse.json({ error: "Advertisement not found." }, { status: 400 });
    }
    if (existing.status !== "rejected") {
      return NextResponse.json({ error: "Only rejected advertisements can be resubmitted." }, { status: 400 });
    }
    const media = Array.isArray(existing.ad_media) ? existing.ad_media[0] : null;
    const { data: advertisementId, error: resubmitError } = await supabase.rpc("create_or_update_advertisement", {
      p_advertisement_id: id,
      p_business_id: existing.business_id,
      p_category_id: existing.category_id,
      p_title: existing.title,
      p_description: existing.description ?? "",
      p_advertisement_type: existing.advertisement_type,
      p_destination_url: existing.destination_url,
      p_media_url: media?.media_url ?? null,
      p_thumbnail_url: media?.thumbnail_url ?? null,
      p_platform: media?.platform ?? (existing.advertisement_type === "image" ? "upload" : existing.advertisement_type),
      p_submit: true,
    });
    if (resubmitError) {
      return NextResponse.json({ error: "Advertisement could not be resubmitted." }, { status: 400 });
    }
    return NextResponse.json({ id: advertisementId, status: "pending_review" });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 1 || title.length > 180) {
    return NextResponse.json({ error: "Title must contain 1 to 180 characters." }, { status: 400 });
  }

  const type = ["image", "youtube", "instagram", "facebook"].includes(body.type)
    ? body.type
    : null;
  if (!type) return NextResponse.json({ error: "Invalid advertisement type." }, { status: 400 });

  let destinationUrl: string | null = null;
  if (typeof body.destinationUrl === "string" && body.destinationUrl.trim()) {
    try {
      const url = new URL(body.destinationUrl);
      if (url.protocol !== "https:") throw new Error();
      destinationUrl = url.toString();
    } catch {
      return NextResponse.json({ error: "Destination URL must use HTTPS." }, { status: 400 });
    }
  }

  const mediaUrl = typeof body.mediaUrl === "string" && body.mediaUrl ? body.mediaUrl : null;
  const { data: advertisementId, error } = await supabase.rpc("create_or_update_advertisement", {
    p_advertisement_id: id,
    p_business_id: body.businessId || null,
    p_category_id: body.categoryId || null,
    p_title: title,
    p_description: typeof body.description === "string" ? body.description.trim() : "",
    p_advertisement_type: type,
    p_destination_url: destinationUrl,
    p_media_url: mediaUrl,
    p_thumbnail_url: typeof body.thumbnailUrl === "string" ? body.thumbnailUrl : null,
    p_platform: type === "image" ? "upload" : type,
    p_submit: body.submit === true,
  });

  if (error) {
    return NextResponse.json({ error: "Advertisement could not be updated." }, { status: 400 });
  }

  return NextResponse.json({
    id: advertisementId,
    status: body.submit === true ? "pending_review" : "draft",
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: "Invalid advertisement." }, { status: 400 });

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Advertisement management is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const { error } = await supabase
    .from("advertisements")
    .delete()
    .eq("id", id)
    .eq("advertiser_id", userData.user.id);

  if (error) return NextResponse.json({ error: "Advertisement could not be deleted." }, { status: 400 });
  return NextResponse.json({ deleted: true });
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!validUuid(id)) return NextResponse.json({ error: "Invalid advertisement." }, { status: 400 });

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Advertisement management is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const { data: duplicateId, error } = await supabase.rpc("duplicate_advertisement", {
    p_advertisement_id: id,
  });
  if (error) return NextResponse.json({ error: "Advertisement could not be duplicated." }, { status: 400 });

  return NextResponse.json({ id: duplicateId }, { status: 201 });
}
