import { NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { join } from 'path';
import { readFile } from 'fs/promises';
import { existsSync } from 'fs';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action') || 'preview';

  try {
    const db = readDb();
    const file = db.files.find((f) => f.id === id);
    if (!file || file.isDeleted) {
      return new NextResponse("File tidak ditemukan", { status: 404 });
    }

    if (file.uploaderId !== session.userId) {
      return new NextResponse("Akses ditolak", { status: 403 });
    }

    const filePath = join(process.cwd(), 'uploads', file.storedName);
    if (!existsSync(filePath)) {
      return new NextResponse("File fisik tidak ditemukan di server", { status: 404 });
    }

    // Record to recent files (Memory feature)
    try {
      if (!db.recentFiles) db.recentFiles = [];
      const existingIdx = db.recentFiles.findIndex(
        (r: any) => r.fileId === id && r.userId === session.userId
      );
      if (existingIdx !== -1) {
        db.recentFiles[existingIdx].openedAt = new Date().toISOString();
      } else {
        db.recentFiles.push({
          id: Date.now().toString(),
          fileId: id,
          userId: session.userId,
          lastPage: 1,
          openedAt: new Date().toISOString(),
        });
      }
      writeDb(db);
    } catch (_) {}

    const buffer = await readFile(filePath);

    const headers = new Headers();
    headers.set('Content-Type', file.mimeType || 'application/octet-stream');
    
    if (action === 'download') {
      headers.set('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
    } else {
      headers.set('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
    }

    return new NextResponse(buffer, {
      headers,
      status: 200
    });
  } catch (error) {
    return new NextResponse("Server error", { status: 500 });
  }
}
