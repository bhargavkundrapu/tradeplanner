import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/session";
import { db } from "@/db";
import { tradeScreenshots } from "@/db/schema";
import crypto from "crypto";
import { put } from "@vercel/blob";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tradeId = searchParams.get("tradeId");
    const type = searchParams.get("type"); // BEFORE or AFTER

    if (!tradeId || !type) {
      return new NextResponse("Missing parameters: tradeId and type are required.", { status: 400 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return new NextResponse("No file provided in form data.", { status: 400 });
    }

    const filename = `${tradeId}-${type}-${Date.now()}-${file.name}`;
    let imageUrl = "";
    let key = "";

    // If BLOB_READ_WRITE_TOKEN is set, use Vercel Blob
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(filename, file, {
        access: "private", // private access
        addRandomSuffix: true,
      });
      imageUrl = blob.url;
      key = blob.pathname;
    } else {
      // Local fallback: convert to base64 for testing purposes
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = buffer.toString("base64");
      imageUrl = `data:${file.type};base64,${base64}`;
      key = `local_${filename}`;
      console.log("Uploaded screenshot using local base64 fallback.");
    }

    // Save screenshot path in database
    const screenshotId = crypto.randomUUID();
    await db.insert(tradeScreenshots).values({
      id: screenshotId,
      tradeId,
      type,
      imageUrl,
      key,
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      id: screenshotId,
      url: imageUrl,
    });
  } catch (err: any) {
    console.error("Screenshot upload error:", err);
    return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
  }
}
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
