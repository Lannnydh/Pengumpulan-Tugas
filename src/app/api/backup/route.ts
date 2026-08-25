import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { readDb, writeDb, DatabaseSchema } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  try {
    const db = readDb();
    const jsonStr = JSON.stringify(db, null, 2);

    const todayStr = new Date().toISOString().split('T')[0];
    const fileName = `taskhub-backup-${todayStr}.json`;

    return new NextResponse(jsonStr, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    return new NextResponse("Server error", { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const importedData = (await request.json()) as DatabaseSchema;

    if (!importedData.users || !importedData.semesters || !importedData.subjects || !importedData.files) {
      return NextResponse.json({ error: "Format file JSON backup tidak valid" }, { status: 400 });
    }

    writeDb(importedData);

    return NextResponse.json({ message: "Data backup berhasil di-restore!" });
  } catch (error) {
    return NextResponse.json({ error: "Gagal memproses file JSON backup" }, { status: 500 });
  }
}
