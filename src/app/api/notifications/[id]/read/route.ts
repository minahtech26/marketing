import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid notification." }, { status: 400 });
  }
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Notifications are not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }
  const { data, error } = await supabase.rpc("mark_notification_read", {
    p_notification_id: id,
  });
  if (error) {
    return NextResponse.json({ error: "Notification could not be updated." }, { status: 400 });
  }
  return NextResponse.json({ read: data === true });
}
