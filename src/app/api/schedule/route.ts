import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import crypto from "crypto";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = readDb();
    const userSchedules = db.schedules
      .filter((s) => s.userId === session.userId)
      .map((s) => {
        const subject = db.subjects.find((sub) => sub.id === s.subjectId);
        const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
        return {
          ...s,
          subject: subject ? { ...subject, semester } : null,
        };
      });

    return NextResponse.json(userSchedules);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { dayOfWeek, subjectId } = await request.json();
    if (!dayOfWeek || !subjectId) {
      return NextResponse.json({ error: "Hari dan Mata Pelajaran wajib diisi" }, { status: 400 });
    }

    const db = readDb();
    const newSchedule = {
      id: crypto.randomUUID(),
      dayOfWeek,
      subjectId,
      userId: session.userId,
      createdAt: new Date().toISOString(),
    };

    db.schedules.push(newSchedule);
    writeDb(db);

    return NextResponse.json(newSchedule);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });

  try {
    const db = readDb();
    const index = db.schedules.findIndex((s) => s.id === id && s.userId === session.userId);
    if (index === -1) return NextResponse.json({ error: "Jadwal tidak ditemukan" }, { status: 404 });

    db.schedules.splice(index, 1);
    writeDb(db);

    return NextResponse.json({ message: "Jadwal dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
