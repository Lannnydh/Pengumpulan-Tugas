import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { action, fileIds, targetSubjectId, tag } = await request.json();

    if (!Array.isArray(fileIds) || fileIds.length === 0) {
      return NextResponse.json({ error: "Pilih minimal 1 file" }, { status: 400 });
    }

    const db = readDb();
    let affectedCount = 0;

    fileIds.forEach((id) => {
      const file = db.files.find((f) => f.id === id && f.uploaderId === session.userId);
      if (file) {
        if (action === "DELETE") {
          if (!file.isLocked) {
            file.isDeleted = true;
            file.deletedAt = new Date().toISOString();
            affectedCount++;
          }
        } else if (action === "MOVE" && targetSubjectId) {
          file.subjectId = targetSubjectId;
          affectedCount++;
        } else if (action === "TAG" && tag) {
          const currentTags = file.tags || [];
          if (!currentTags.includes(tag)) {
            file.tags = [...currentTags, tag];
            affectedCount++;
          }
        }
      }
    });

    writeDb(db);

    return NextResponse.json({ message: `Aksi masal (${action}) berhasil diproses pada ${affectedCount} file` });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
