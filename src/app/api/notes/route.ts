import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";

// GET: List notes for current user, optionally filtered by target
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const targetType = searchParams.get("targetType"); // TASK | SUBJECT | FILE | GENERAL
  const targetId = searchParams.get("targetId");

  const db = readDb();
  let notes = db.notes.filter((n) => n.userId === session.userId);

  if (targetType) {
    notes = notes.filter((n) => n.targetType === targetType);
  }
  if (targetId) {
    notes = notes.filter((n) => n.targetId === targetId);
  }

  // Enrich notes with target names
  const enriched = notes
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((note) => {
      let targetName = "";
      if (note.targetType === "TASK" && note.targetId) {
        const task = db.tasks.find((t) => t.id === note.targetId);
        targetName = task ? task.title : "Tugas tidak ditemukan";
      } else if (note.targetType === "SUBJECT" && note.targetId) {
        const subject = db.subjects.find((s) => s.id === note.targetId);
        targetName = subject ? subject.name : "Mapel tidak ditemukan";
      } else if (note.targetType === "FILE" && note.targetId) {
        const file = db.files.find((f) => f.id === note.targetId);
        targetName = file ? file.originalName : "File tidak ditemukan";
      }
      return { ...note, targetName };
    });

  return NextResponse.json(enriched);
}

// POST: Create a new note
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { content, targetType, targetId } = await request.json();

    if (!content || !content.trim()) {
      return NextResponse.json({ error: "Isi catatan tidak boleh kosong" }, { status: 400 });
    }

    const db = readDb();

    const newNote = {
      id: Date.now().toString(),
      userId: session.userId,
      content: content.trim(),
      targetType: targetType || "GENERAL",
      targetId: targetId || undefined,
      createdAt: new Date().toISOString(),
    };

    db.notes.push(newNote);

    // Activity log
    db.activityLogs.push({
      id: Date.now().toString() + "-note",
      userId: session.userId,
      action: "NOTE_CREATED",
      details: `Catatan baru: "${content.substring(0, 50)}..."`,
      timestamp: new Date().toISOString(),
    });

    writeDb(db);

    return NextResponse.json(newNote);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE: Delete a note
export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("id");

    if (!noteId) {
      return NextResponse.json({ error: "Note ID wajib diisi" }, { status: 400 });
    }

    const db = readDb();
    const idx = db.notes.findIndex((n) => n.id === noteId && n.userId === session.userId);
    if (idx === -1) {
      return NextResponse.json({ error: "Catatan tidak ditemukan" }, { status: 404 });
    }

    db.notes.splice(idx, 1);
    writeDb(db);

    return NextResponse.json({ message: "Catatan berhasil dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
