import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";

// GET: Get recent files for current user
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const recentFiles = (db.recentFiles || [])
    .filter((r: any) => r.userId === session.userId)
    .sort((a: any, b: any) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
    .slice(0, 10); // Last 10

  // Enrich with file data
  const enriched = recentFiles.map((r: any) => {
    const file = db.files.find((f) => f.id === r.fileId);
    const subject = file ? db.subjects.find((s) => s.id === file.subjectId) : null;
    return {
      ...r,
      fileName: file?.originalName || "File tidak ditemukan",
      fileSize: file?.size || 0,
      mimeType: file?.mimeType || "",
      subjectName: subject?.name || "",
      isDeleted: file?.isDeleted || false,
    };
  }).filter((r: any) => !r.isDeleted);

  return NextResponse.json(enriched);
}

// POST: Record a file open / update reading position
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { fileId, lastPage } = await request.json();

    if (!fileId) {
      return NextResponse.json({ error: "File ID wajib diisi" }, { status: 400 });
    }

    const db = readDb();

    // Check file exists
    const file = db.files.find((f) => f.id === fileId && !f.isDeleted);
    if (!file) {
      return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
    }

    // Find existing recent entry or create new
    const existingIdx = (db.recentFiles || []).findIndex(
      (r: any) => r.fileId === fileId && r.userId === session.userId
    );

    if (existingIdx !== -1) {
      db.recentFiles[existingIdx].openedAt = new Date().toISOString();
      if (lastPage !== undefined) {
        db.recentFiles[existingIdx].lastPage = lastPage;
      }
    } else {
      if (!db.recentFiles) db.recentFiles = [];
      db.recentFiles.push({
        id: Date.now().toString(),
        fileId,
        userId: session.userId,
        lastPage: lastPage || 1,
        openedAt: new Date().toISOString(),
      });
    }

    // Keep only last 50 recent entries per user
    const userRecent = db.recentFiles.filter((r: any) => r.userId === session.userId);
    if (userRecent.length > 50) {
      const sorted = userRecent.sort((a: any, b: any) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
      const toRemove = sorted.slice(50);
      const removeIds = new Set(toRemove.map((r: any) => r.id));
      db.recentFiles = db.recentFiles.filter((r: any) => r.userId !== session.userId || !removeIds.has(r.id));
    }

    writeDb(db);

    return NextResponse.json({ message: "Recent file recorded" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
