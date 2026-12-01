import { NextResponse } from "next/server";

// Razorpay integration is disabled until production keys are configured.
export async function POST() {
  return NextResponse.json(
    { error: "Promotion payment verification is temporarily unavailable." },
    { status: 503 },
  );
}
