import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import crypto from 'crypto';

function detectCategory(url: string, categoryOverride?: string): "WEBSITE" | "DRIVE" | "YOUTUBE" | "DOCS" | "CLASSROOM" | "OTHER" {
  if (categoryOverride) return categoryOverride as any;
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YOUTUBE";
  if (lower.includes("drive.google.com")) return "DRIVE";
  if (lower.includes("docs.google.com") || lower.includes("sheets.google.com") || lower.includes("slides.google.com")) return "DOCS";
  if (lower.includes("classroom.google.com")) return "CLASSROOM";
  return "WEBSITE";
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get('taskId');
  const subjectId = searchParams.get('subjectId');

  try {
    const db = readDb();
    let links = db.links;

    if (taskId) {
      links = links.filter((l) => l.taskId === taskId);
    } else if (subjectId) {
      links = links.filter((l) => l.subjectId === subjectId);
    }

    return NextResponse.json(links);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { title, url, subjectId, taskId, category } = await request.json();
    if (!title || !url || !subjectId) return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });

    const detectedCat = detectCategory(url, category);

    const db = readDb();
    const newLink = {
      id: crypto.randomUUID(),
      title,
      url,
      subjectId,
      taskId: taskId || null,
      category: detectedCat,
      createdAt: new Date().toISOString(),
    };

    db.links.push(newLink);
    writeDb(db);

    return NextResponse.json(newLink);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
