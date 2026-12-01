import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function POST(request: NextRequest) {
  const secret = process.env.NOTIFICATION_PROCESS_SECRET;
  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    request.headers.get("x-notification-secret");
  if (!secret || !provided || provided !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFICATION_FROM_EMAIL;
  if (!apiKey || !from) {
    return NextResponse.json({ error: "Transactional email is not configured." }, { status: 503 });
  }

  try {
    const service = createSupabaseServiceClient();
    const { data: jobs, error: jobsError } = await service
      .from("notification_email_jobs")
      .select("id,recipient_email,subject,body,attempts")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(20);
    if (jobsError) throw jobsError;

    const resend = new Resend(apiKey);
    const results = { sent: 0, failed: 0 };

    for (const job of jobs ?? []) {
      const { error: claimError } = await service
        .from("notification_email_jobs")
        .update({
          status: "processing",
          attempts: (job.attempts ?? 0) + 1,
        })
        .eq("id", job.id)
        .eq("status", "pending");
      if (claimError) continue;

      try {
        const { error: sendError } = await resend.emails.send({
          from,
          to: job.recipient_email,
          subject: job.subject,
          text: job.body,
        });
        if (sendError) throw new Error(sendError.message);

        await service
          .from("notification_email_jobs")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
            last_error: null,
          })
          .eq("id", job.id);
        results.sent += 1;
      } catch (caught) {
        await service
          .from("notification_email_jobs")
          .update({
            status: "failed",
            last_error: caught instanceof Error ? caught.message : "Email send failed.",
          })
          .eq("id", job.id);
        results.failed += 1;
      }
    }

    return NextResponse.json(results);
  } catch {
    return NextResponse.json({ error: "Email queue processing failed." }, { status: 500 });
  }
}
