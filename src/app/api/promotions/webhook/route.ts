import { NextResponse } from "next/server";

// Razorpay webhook integration is disabled until production keys are configured.
export async function POST() {
  return NextResponse.json(
    { error: "Razorpay webhooks are temporarily disabled." },
    { status: 503 },
  );
}
