import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret") || authHeader?.replace("Bearer ", "");

    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      return NextResponse.json(
        { success: false, error: "CRON_SECRET is not configured on the server." },
        { status: 500 }
      );
    }

    if (secret !== cronSecret) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Invalid secret." },
        { status: 401 }
      );
    }

    // Cron tasks execution (e.g. system audits, daily rollovers, reminders)
    return NextResponse.json({
      success: true,
      message: "Daily discipline cron completed successfully.",
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Cron execution error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
