import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/db';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import crypto from 'crypto';
import { existsSync } from 'fs';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const subjectId = formData.get('subjectId') as string | null;
    const relatedFileId = formData.get('relatedFileId') as string | null;

    if (!file || !subjectId) {
      return NextResponse.json({ error: "File dan Subject ID wajib ada" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Hash file for duplicate content detection
    const hashSum = crypto.createHash('sha256');
    hashSum.update(buffer);
    const checksum = hashSum.digest('hex');

    const db = readDb();
    const existingContentFile = db.files.find((f) => f.checksum === checksum);

    let storedName = '';
    let isDuplicateContent = false;

    if (existingContentFile) {
      storedName = existingContentFile.storedName; // Reuse physical file
      isDuplicateContent = true;
    } else {
      const bytes = crypto.randomBytes(16).toString('hex');
      const ext = file.name.split('.').pop() || 'bin';
      storedName = `${bytes}.${ext}`;
      
      const uploadDir = join(process.cwd(), 'uploads');
      if (!existsSync(uploadDir)) {
        await mkdir(uploadDir, { recursive: true });
      }
      
      const path = join(uploadDir, storedName);
      await writeFile(path, buffer);
    }

    // Auto-rename if file with same originalName exists in this subject
    let originalName = file.name;
    const sameNameCount = db.files.filter(
      (f) => f.subjectId === subjectId && f.originalName.startsWith(file.name.split('.')[0]) && !f.isDeleted
    ).length;

    if (sameNameCount > 0) {
      const parts = file.name.split('.');
      const ext = parts.length > 1 ? `.${parts.pop()}` : '';
      const baseName = parts.join('.');
      originalName = `${baseName} (${sameNameCount + 1})${ext}`;
    }

    const newFile = {
      id: crypto.randomUUID(),
      originalName,
      storedName,
      mimeType: file.type,
      size: file.size,
      checksum,
      isDeleted: false,
      deletedAt: null,
      subjectId,
      uploaderId: session.userId,
      relatedFileId: relatedFileId || null,
      createdAt: new Date().toISOString(),
    };

    db.files.push(newFile);
    writeDb(db);

    return NextResponse.json({ file: newFile, isDuplicateContent, originalNameChanged: originalName !== file.name });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
