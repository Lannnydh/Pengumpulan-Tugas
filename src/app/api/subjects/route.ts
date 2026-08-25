import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { name, semesterId } = await request.json();
    if (!name || !semesterId) return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });

    const db = readDb();
    const semester = db.semesters.find((s) => s.id === semesterId && s.userId === session.userId);
    if (!semester) return NextResponse.json({ error: "Semester tidak ditemukan" }, { status: 404 });

    const newSubject = {
      id: crypto.randomUUID(),
      name,
      semesterId,
      createdAt: new Date().toISOString(),
    };

    db.subjects.push(newSubject);
    writeDb(db);

    return NextResponse.json(newSubject);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
