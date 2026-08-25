import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const body = await request.json();
    const db = readDb();
    const task = db.tasks.find((t) => t.id === id && t.userId === session.userId);
    if (!task) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

    if (body.status !== undefined) {
      task.status = body.status;
      task.completedAt = body.status === "COMPLETED" ? new Date().toISOString() : null;
    }
    if (body.title !== undefined) task.title = body.title;
    if (body.description !== undefined) task.description = body.description;
    if (body.dueDate !== undefined) task.dueDate = body.dueDate;
    if (body.priority !== undefined) task.priority = body.priority;
    if (body.isPinned !== undefined) task.isPinned = body.isPinned;
    if (body.teacherName !== undefined) task.teacherName = body.teacherName;
    if (body.requiredFileTypes !== undefined) task.requiredFileTypes = body.requiredFileTypes;
    if (body.reminderDays !== undefined) task.reminderDays = body.reminderDays;

    writeDb(db);

    return NextResponse.json(task);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const db = readDb();
    const index = db.tasks.findIndex((t) => t.id === id && t.userId === session.userId);
    if (index === -1) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

    db.tasks.splice(index, 1);
    writeDb(db);

    return NextResponse.json({ message: "Tugas berhasil dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
