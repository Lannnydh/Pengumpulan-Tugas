import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import crypto from "crypto";

// GET: List all share links for logged-in user
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const userShares = db.shareLinks.filter((s) => s.uploaderId === session.userId);

  const enriched = userShares.map((s) => {
    const file = db.files.find((f) => f.id === s.fileId);
    return {
      ...s,
      fileName: file?.originalName || "File tidak ditemukan",
      isExpired: s.expiresAt ? new Date(s.expiresAt) < new Date() : false,
    };
  });

  return NextResponse.json(enriched);
}

// POST: Create a new share link
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { fileId, expiresAt, isReadOnly } = await request.json();

    if (!fileId) {
      return NextResponse.json({ error: "File ID wajib diisi" }, { status: 400 });
    }

    const db = readDb();
    const file = db.files.find((f) => f.id === fileId && f.uploaderId === session.userId && !f.isDeleted);
    if (!file) {
      return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
    }

    const token = crypto.randomBytes(16).toString("hex");

    const newShareLink = {
      id: Date.now().toString(),
      token,
      fileId,
      uploaderId: session.userId,
      expiresAt: expiresAt || null,
      isReadOnly: isReadOnly !== false,
      createdAt: new Date().toISOString(),
    };

    db.shareLinks.push(newShareLink);

    // Activity log
    db.activityLogs.push({
      id: Date.now().toString() + "-share",
      userId: session.userId,
      action: "SHARE_CREATED",
      details: `Membuat link berbagi untuk "${file.originalName}" (Token: ${token.substring(0, 8)}...)`,
      timestamp: new Date().toISOString(),
    });

    writeDb(db);

    return NextResponse.json({
      ...newShareLink,
      fileName: file.originalName,
      shareUrl: `/share/${token}`,
    });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE: Revoke a share link
export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const shareId = searchParams.get("id");

    if (!shareId) {
      return NextResponse.json({ error: "Share ID wajib diisi" }, { status: 400 });
    }

    const db = readDb();
    const idx = db.shareLinks.findIndex((s) => s.id === shareId && s.uploaderId === session.userId);
    if (idx === -1) {
      return NextResponse.json({ error: "Share link tidak ditemukan" }, { status: 404 });
    }

    db.shareLinks.splice(idx, 1);
    writeDb(db);

    return NextResponse.json({ message: "Share link berhasil dicabut" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
