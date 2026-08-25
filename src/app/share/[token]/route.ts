import { readDb } from "@/lib/db";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const db = readDb();
  const shareLink = db.shareLinks.find((s) => s.token === token);

  if (!shareLink) {
    return new Response(
      `<!DOCTYPE html>
      <html><head><title>Link Tidak Valid</title>
      <style>body{font-family:system-ui;background:#0f172a;color:white;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
      .card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);padding:40px;border-radius:16px;text-align:center;max-width:400px}
      h1{color:#ef4444}p{color:#94a3b8}</style></head>
      <body><div class="card"><h1>❌ Link Tidak Valid</h1><p>Link berbagi ini tidak ditemukan atau sudah dicabut.</p></div></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Check expiry
  if (shareLink.expiresAt && new Date(shareLink.expiresAt) < new Date()) {
    return new Response(
      `<!DOCTYPE html>
      <html><head><title>Link Kadaluarsa</title>
      <style>body{font-family:system-ui;background:#0f172a;color:white;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
      .card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);padding:40px;border-radius:16px;text-align:center;max-width:400px}
      h1{color:#f59e0b}p{color:#94a3b8}</style></head>
      <body><div class="card"><h1>⏰ Link Kadaluarsa</h1><p>Link berbagi ini sudah melewati masa berlaku dan tidak bisa diakses lagi.</p>
      <p style="font-size:12px">Kadaluarsa: ${new Date(shareLink.expiresAt).toLocaleString("id-ID")}</p></div></body></html>`,
      { status: 410, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const file = db.files.find((f) => f.id === shareLink.fileId && !f.isDeleted);
  if (!file) {
    return new Response(
      `<!DOCTYPE html>
      <html><head><title>File Tidak Ditemukan</title>
      <style>body{font-family:system-ui;background:#0f172a;color:white;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
      .card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);padding:40px;border-radius:16px;text-align:center;max-width:400px}
      h1{color:#ef4444}p{color:#94a3b8}</style></head>
      <body><div class="card"><h1>📄 File Tidak Ditemukan</h1><p>File yang dibagikan sudah dihapus oleh pemiliknya.</p></div></body></html>`,
      { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  // Check if download requested
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "download") {
    const filePath = join(process.cwd(), "data", "uploads", file.storedName);
    if (!existsSync(filePath)) {
      return NextResponse.json({ error: "File fisik tidak ditemukan" }, { status: 404 });
    }

    const buffer = readFileSync(filePath);
    return new Response(buffer, {
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`,
      },
    });
  }

  // Render share page
  const ext = file.originalName.split(".").pop()?.toUpperCase() || "FILE";
  const sizeKB = (file.size / 1024).toFixed(1);
  const expiryText = shareLink.expiresAt
    ? `Berlaku sampai: ${new Date(shareLink.expiresAt).toLocaleString("id-ID")}`
    : "Tidak ada batas waktu";

  const subject = db.subjects.find((s) => s.id === file.subjectId);
  const semester = subject ? db.semesters.find((s) => s.id === subject.semesterId) : null;

  return new Response(
    `<!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>📄 ${file.originalName} — File Berbagi</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'Segoe UI', system-ui, sans-serif;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
          color: #f8fafc;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        .share-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          padding: 40px;
          max-width: 500px;
          width: 100%;
          text-align: center;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        }
        .file-icon { font-size: 64px; margin-bottom: 16px; }
        .file-name { font-size: 22px; font-weight: 700; margin-bottom: 8px; word-break: break-word; }
        .meta { color: #94a3b8; font-size: 13px; margin-bottom: 6px; }
        .badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin: 4px;
        }
        .badge-readonly { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
        .badge-expiry { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
        .download-btn {
          display: inline-block;
          margin-top: 24px;
          padding: 14px 32px;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          color: white;
          text-decoration: none;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .download-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
        }
        .footer { margin-top: 24px; font-size: 11px; color: #475569; }
      </style>
    </head>
    <body>
      <div class="share-card">
        <div class="file-icon">${["PNG", "JPG", "JPEG", "GIF"].includes(ext) ? "🖼️" : ext === "PDF" ? "📕" : ext === "PPTX" ? "📊" : "📄"}</div>
        <div class="file-name">${file.originalName}</div>
        <div class="meta">${ext} • ${sizeKB} KB • Diunggah ${new Date(file.createdAt).toLocaleDateString("id-ID")}</div>
        ${subject ? `<div class="meta">📚 ${semester?.name || ""} / ${subject.name}</div>` : ""}
        <div style="margin-top: 12px;">
          ${shareLink.isReadOnly ? '<span class="badge badge-readonly">👁️ Hanya Lihat & Download</span>' : ""}
          <span class="badge badge-expiry">⏰ ${expiryText}</span>
        </div>
        <a href="/share/${token}?action=download" class="download-btn">⬇️ Download File</a>
        <div class="footer">Dibagikan melalui Super Task Manager • Hanya penerima yang memiliki link ini yang dapat mengakses file.</div>
      </div>
    </body>
    </html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
