import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const body = await request.json();
    const db = readDb();
    const file = db.files.find((f) => f.id === id);
    if (!file || file.uploaderId !== session.userId) {
      return NextResponse.json({ error: "File tidak ditemukan atau akses ditolak" }, { status: 404 });
    }

    if (body.newName !== undefined) file.originalName = body.newName;
    if (body.isLocked !== undefined) file.isLocked = body.isLocked;
    if (body.isOfflineAvailable !== undefined) file.isOfflineAvailable = body.isOfflineAvailable;

    writeDb(db);

    return NextResponse.json(file);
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
    const file = db.files.find((f) => f.id === id);
    if (!file || file.uploaderId !== session.userId) {
      return NextResponse.json({ error: "File tidak ditemukan atau akses ditolak" }, { status: 404 });
    }

    if (file.isLocked) {
      return NextResponse.json({ error: "File ini dalam keadaan TERKUNCI 🔒. Buka kunci terlebih dahulu sebelum menghapus!" }, { status: 400 });
    }

    file.isDeleted = true;
    file.deletedAt = new Date().toISOString();
    writeDb(db);

    return NextResponse.json({ message: "File dipindahkan ke tempat sampah" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
