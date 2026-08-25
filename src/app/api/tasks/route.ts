import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb, TaskItem } from "@/lib/db";
import crypto from "crypto";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status"); // PENDING or COMPLETED
  const subjectId = searchParams.get("subjectId");

  try {
    const db = readDb();
    let tasks = db.tasks.filter((t) => t.userId === session.userId);

    if (status) {
      tasks = tasks.filter((t) => t.status === status);
    }
    if (subjectId) {
      tasks = tasks.filter((t) => t.subjectId === subjectId);
    }

    const todayStr = new Date().toISOString().split("T")[0];

    const enriched = tasks.map((t) => {
      const subject = db.subjects.find((s) => s.id === t.subjectId);
      const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
      
      const isOverdue = t.status === "PENDING" && t.dueDate < todayStr;
      const isDueToday = t.status === "PENDING" && t.dueDate === todayStr;
      
      // Due tomorrow or within 2 days
      const dueDateObj = new Date(t.dueDate);
      const todayObj = new Date();
      todayObj.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((dueDateObj.getTime() - todayObj.getTime()) / (1000 * 3600 * 24));
      const isDueSoon = t.status === "PENDING" && diffDays >= 0 && diffDays <= 2;

      return {
        ...t,
        subject: subject ? { ...subject, semester } : null,
        isOverdue,
        isDueToday,
        isDueSoon,
        diffDays,
      };
    });

    // Sort by due date (closest first)
    enriched.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    return NextResponse.json(enriched);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { title, description, dueDate, priority, subjectId } = await request.json();

    if (!title || !dueDate || !subjectId) {
      return NextResponse.json({ error: "Judul, deadline, dan mata pelajaran wajib diisi" }, { status: 400 });
    }

    const db = readDb();
    const newTask: TaskItem = {
      id: crypto.randomUUID(),
      title,
      description: description || "",
      dueDate,
      priority: priority || "MEDIUM",
      status: "PENDING",
      completedAt: null,
      subjectId,
      userId: session.userId,
      createdAt: new Date().toISOString(),
    };

    db.tasks.push(newTask);
    writeDb(db);

    return NextResponse.json(newTask);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
