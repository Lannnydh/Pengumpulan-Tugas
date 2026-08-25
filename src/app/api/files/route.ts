import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb } from '@/lib/db';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get('subjectId');
  const search = searchParams.get('search');

  try {
    const db = readDb();
    let result = db.files.filter((f) => !f.isDeleted);

    if (subjectId) {
      result = result.filter((f) => f.subjectId === subjectId);
    }

    if (search) {
      result = result.filter(
        (f) =>
          f.uploaderId === session.userId &&
          f.originalName.toLowerCase().includes(search.toLowerCase())
      );
    }

    const enriched = result.map((f) => {
      const uploader = db.users.find((u) => u.id === f.uploaderId);
      return {
        ...f,
        uploader: { username: uploader?.username || "Unknown" },
      };
    });

    return NextResponse.json(enriched);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
