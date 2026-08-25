import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { join } from 'path';
import { unlinkSync, existsSync } from 'fs';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const db = readDb();
    const file = db.files.find((f) => f.id === id);
    if (!file || file.uploaderId !== session.userId) return NextResponse.json({ error: "Akses ditolak" }, { status: 404 });

    file.isDeleted = false;
    file.deletedAt = null;
    writeDb(db);

    return NextResponse.json({ message: "File dikembalikan" });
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
    const fileIndex = db.files.findIndex((f) => f.id === id);
    if (fileIndex === -1) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });

    const file = db.files[fileIndex];
    if (file.uploaderId !== session.userId) return NextResponse.json({ error: "Akses ditolak" }, { status: 404 });

    const samePhysicalCount = db.files.filter((f) => f.storedName === file.storedName).length;
    if (samePhysicalCount === 1) {
      const filePath = join(process.cwd(), 'uploads', file.storedName);
      if (existsSync(filePath)) unlinkSync(filePath);
    }

    db.files.splice(fileIndex, 1);
    writeDb(db);

    return NextResponse.json({ message: "File dihapus permanen" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
