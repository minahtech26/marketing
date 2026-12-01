import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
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
  const { data, error } = await supabase.rpc("mark_all_notifications_read");
  if (error) {
    return NextResponse.json({ error: "Notifications could not be updated." }, { status: 400 });
  }
  return NextResponse.json({ marked: Number(data) || 0 });
}
