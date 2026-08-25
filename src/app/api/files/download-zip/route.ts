import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { createZipBuffer } from "@/lib/zip";
import { join } from "path";
import { readFile } from "fs/promises";
import { existsSync } from "fs";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subjectId");

  if (!subjectId) return new NextResponse("Subject ID dibutuhkan", { status: 400 });

  try {
    const db = readDb();
    const subject = db.subjects.find((s) => s.id === subjectId);
    if (!subject) return new NextResponse("Subject tidak ditemukan", { status: 404 });

    const files = db.files.filter(
      (f) => f.subjectId === subjectId && f.uploaderId === session.userId && !f.isDeleted
    );

    if (files.length === 0) {
      return new NextResponse("Tidak ada file untuk di-download dalam paket ini", { status: 400 });
    }

    const zipFiles: { name: string; content: Buffer }[] = [];

    for (const f of files) {
      const filePath = join(process.cwd(), "uploads", f.storedName);
      if (existsSync(filePath)) {
        const content = await readFile(filePath);
        zipFiles.push({ name: f.originalName, content });
      }
    }

    if (zipFiles.length === 0) {
      return new NextResponse("File fisik tidak ditemukan", { status: 404 });
    }

    const zipBuffer = createZipBuffer(zipFiles);
    const safeName = subject.name.replace(/[^a-zA-Z0-9_-]/g, "_");
    const zipFileName = `Paket_Tugas_${safeName}.zip`;

    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${zipFileName}"`,
      },
    });
  } catch (error) {
    return new NextResponse("Server error", { status: 500 });
  }
}
