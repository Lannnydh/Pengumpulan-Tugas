import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const db = readDb();
    const linkIndex = db.links.findIndex((l) => l.id === id);
    if (linkIndex === -1) return NextResponse.json({ error: "Link tidak ditemukan" }, { status: 404 });

    const link = db.links[linkIndex];
    const subject = db.subjects.find((s) => s.id === link.subjectId);
    const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;

    if (!semester || semester.userId !== session.userId) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    db.links.splice(linkIndex, 1);
    writeDb(db);

    return NextResponse.json({ message: "Link dihapus" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
