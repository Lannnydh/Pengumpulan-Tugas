import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = readDb();
    const userFiles = db.files.filter((f) => f.uploaderId === session.userId && !f.isDeleted);

    let totalSize = 0;
    let pdfSize = 0;
    let pdfCount = 0;
    let imageSize = 0;
    let imageCount = 0;
    let docSize = 0;
    let docCount = 0;
    let archiveSize = 0;
    let archiveCount = 0;
    let otherSize = 0;
    let otherCount = 0;

    userFiles.forEach((f) => {
      totalSize += f.size;
      const ext = f.originalName.split('.').pop()?.toLowerCase() || '';

      if (ext === 'pdf') {
        pdfSize += f.size;
        pdfCount++;
      } else if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
        imageSize += f.size;
        imageCount++;
      } else if (['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'].includes(ext)) {
        docSize += f.size;
        docCount++;
      } else if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        archiveSize += f.size;
        archiveCount++;
      } else {
        otherSize += f.size;
        otherCount++;
      }
    });

    // Top 10 largest files
    const largestFiles = [...userFiles]
      .sort((a, b) => b.size - a.size)
      .slice(0, 10)
      .map((f) => {
        const subject = db.subjects.find((s) => s.id === f.subjectId);
        const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
        return {
          ...f,
          subjectName: subject?.name || 'Unknown',
          semesterName: semester?.name || 'Unknown',
        };
      });

    // Duplicate content candidates
    const checksumMap: { [key: string]: typeof userFiles } = {};
    userFiles.forEach((f) => {
      if (!checksumMap[f.checksum]) checksumMap[f.checksum] = [];
      checksumMap[f.checksum].push(f);
    });

    const duplicates: { checksum: string; files: any[] }[] = [];
    Object.keys(checksumMap).forEach((cs) => {
      if (checksumMap[cs].length > 1) {
        duplicates.push({ checksum: cs, files: checksumMap[cs] });
      }
    });

    return NextResponse.json({
      totalSize,
      totalFiles: userFiles.length,
      breakdown: {
        pdf: { size: pdfSize, count: pdfCount },
        image: { size: imageSize, count: imageCount },
        doc: { size: docSize, count: docCount },
        archive: { size: archiveSize, count: archiveCount },
        other: { size: otherSize, count: otherCount },
      },
      largestFiles,
      duplicates,
    });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
