import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "Administration is not configured." }, { status: 503 });
  }
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) return NextResponse.json({ error: "Authentication is required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const reportId = typeof body?.reportId === "string" ? body.reportId : "";
  const status = typeof body?.status === "string" ? body.status : "";
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) {
    return NextResponse.json({ error: "Invalid report." }, { status: 400 });
  }
  if (!["investigating", "resolved", "dismissed"].includes(status)) {
    return NextResponse.json({ error: "Invalid report status." }, { status: 400 });
  }
  const { error } = await supabase.rpc("admin_resolve_report", {
    p_report_id: reportId,
    p_status: status,
    p_resolution_note: typeof body.note === "string" ? body.note.trim().slice(0, 3000) : null,
  });
  if (error) {
    const forbidden = error.message.toLowerCase().includes("only administrators");
    return NextResponse.json({ error: forbidden ? "Administrator access is required." : "Report could not be updated." }, {
      status: forbidden ? 403 : 400,
    });
  }
  return NextResponse.json({ resolved: true, status });
}
