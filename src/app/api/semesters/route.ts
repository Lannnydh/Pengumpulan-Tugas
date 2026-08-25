import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import crypto from "crypto";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = readDb();
    const semesters = db.semesters
      .filter((s) => s.userId === session.userId)
      .map((s) => ({
        ...s,
        subjects: db.subjects.filter((sub) => sub.semesterId === s.id),
      }));

    return NextResponse.json(semesters);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { name } = await request.json();
    if (!name) return NextResponse.json({ error: "Nama semester dibutuhkan" }, { status: 400 });

    const db = readDb();
    const newSemester = {
      id: crypto.randomUUID(),
      name,
      userId: session.userId,
      isArchived: false,
      createdAt: new Date().toISOString(),
    };

    db.semesters.push(newSemester);
    writeDb(db);

    return NextResponse.json(newSemester);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id, isArchived } = await request.json();
    if (!id) return NextResponse.json({ error: "ID dibutuhkan" }, { status: 400 });

    const db = readDb();
    const semester = db.semesters.find((s) => s.id === id && s.userId === session.userId);
    if (!semester) return NextResponse.json({ error: "Semester tidak ditemukan" }, { status: 404 });

    semester.isArchived = isArchived;
    writeDb(db);

    return NextResponse.json(semester);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
