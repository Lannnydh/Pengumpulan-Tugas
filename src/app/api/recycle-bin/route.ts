import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { join } from 'path';
import { unlinkSync, existsSync } from 'fs';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = readDb();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const expiredFiles = db.files.filter(
      (f) =>
        f.uploaderId === session.userId &&
        f.isDeleted &&
        f.deletedAt &&
        new Date(f.deletedAt) < thirtyDaysAgo
    );

    for (const file of expiredFiles) {
      const samePhysicalCount = db.files.filter((f) => f.storedName === file.storedName).length;
      if (samePhysicalCount === 1) {
        const filePath = join(process.cwd(), 'uploads', file.storedName);
        if (existsSync(filePath)) unlinkSync(filePath);
      }
    }

    db.files = db.files.filter((f) => !expiredFiles.some((ef) => ef.id === f.id));
    writeDb(db);

    const remainingDeleted = db.files
      .filter((f) => f.uploaderId === session.userId && f.isDeleted)
      .map((f) => {
        const subject = db.subjects.find((s) => s.id === f.subjectId);
        return {
          ...f,
          subject: subject ? { name: subject.name } : null,
        };
      });

    return NextResponse.json(remainingDeleted);
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
