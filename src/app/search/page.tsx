import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; priority?: string; status?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const resolvedParams = await searchParams;
  const q = (resolvedParams.q || "").toLowerCase();
  const priorityFilter = resolvedParams.priority || "";
  const statusFilter = resolvedParams.status || "";

  const db = readDb();

  // 1. Tasks
  let tasks = db.tasks.filter((t) => t.userId === session.userId);
  if (q) {
    tasks = tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.teacherName && t.teacherName.toLowerCase().includes(q))
    );
  }
  if (priorityFilter) tasks = tasks.filter((t) => t.priority === priorityFilter);
  if (statusFilter) tasks = tasks.filter((t) => t.status === statusFilter);

  const enrichedTasks = tasks.map((t) => {
    const subject = db.subjects.find((s) => s.id === t.subjectId);
    const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
    return { ...t, subject: subject ? { ...subject, semester } : null };
  });

  // 2. Files
  const files = db.files
    .filter(
      (f) =>
        f.uploaderId === session.userId &&
        !f.isDeleted &&
        (q === "" || f.originalName.toLowerCase().includes(q))
    )
    .map((f) => {
      const subject = db.subjects.find((s) => s.id === f.subjectId);
      const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
      return { ...f, subject: subject ? { ...subject, semester } : null };
    });

  // 3. Subjects / Teachers
  const subjects = db.subjects
    .filter((sub) => {
      const sem = db.semesters.find((s) => s.id === sub.semesterId);
      if (!sem || sem.userId !== session.userId) return false;
      if (!q) return true;
      return (
        sub.name.toLowerCase().includes(q) ||
        (sub.teacherName && sub.teacherName.toLowerCase().includes(q))
      );
    })
    .map((sub) => {
      const sem = db.semesters.find((s) => s.id === sub.semesterId);
      return { ...sub, semesterName: sem?.name || "" };
    });

  // 4. Links
  const links = db.links
    .filter((l) => {
      const sub = db.subjects.find((s) => s.id === l.subjectId);
      const sem = sub ? db.semesters.find((s) => s.id === sub.semesterId) : null;
      if (!sem || sem.userId !== session.userId) return false;
      if (!q) return true;
      return l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q);
    })
    .map((l) => {
      const sub = db.subjects.find((s) => s.id === l.subjectId);
      return { ...l, subjectName: sub?.name || "" };
    });

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />

      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 4px 0" }}>🧠 Universal Search ("Otak Kedua Web")</h2>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: "14px" }}>
          Mencari di seluruh Tugas, Berkas, Mapel, Guru, dan Link. Kata kunci: <strong style={{ color: "#60a5fa" }}>"{q || "Semua"}"</strong>
        </p>
      </div>

      {/* Form Search & Multi-Filter */}
      <div className="glass-panel" style={{ marginBottom: "28px" }}>
        <form method="GET" action="/search" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: "12px", alignItems: "flex-end" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Cari Apapun (Nama File, Tugas, Guru...)</label>
            <input
              type="text"
              name="q"
              defaultValue={q}
              className="input-field"
              placeholder="Misal: Topologi, Pak Budi, Mikrotik..."
              style={{ marginBottom: 0 }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Prioritas</label>
            <select name="priority" defaultValue={priorityFilter} className="input-field" style={{ marginBottom: 0 }}>
              <option value="">Semua Prioritas</option>
              <option value="HIGH">🚨 Penting</option>
              <option value="MEDIUM">⚡ Sedang</option>
              <option value="LOW">🔹 Rendah</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Status Tugas</label>
            <select name="status" defaultValue={statusFilter} className="input-field" style={{ marginBottom: 0 }}>
              <option value="">Semua Status</option>
              <option value="PENDING">⏳ Belum Selesai</option>
              <option value="COMPLETED">✅ Sudah Selesai</option>
            </select>
          </div>

          <button type="submit" className="btn" style={{ width: "auto", height: "42px" }}>
            🔍 Cari
          </button>
        </form>
      </div>

      {/* Grouped Search Results */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* 📦 Tugas */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, color: "#60a5fa" }}>📦 Hasil Tugas ({enrichedTasks.length})</h3>
          {enrichedTasks.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada tugas yang cocok.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {enrichedTasks.map((t) => (
                <div key={t.id} style={{ background: "rgba(255,255,255,0.05)", padding: "12px", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ display: "block" }}>{t.title}</strong>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                      📚 {t.subject?.semester?.name} / {t.subject?.name} {t.teacherName ? `(Guru: ${t.teacherName})` : ""} • 📅 Deadline: {t.dueDate}
                    </span>
                  </div>
                  <Link href="/tasks" style={{ textDecoration: "none" }}>
                    <button className="btn" style={{ padding: "4px 10px", fontSize: "12px", width: "auto" }}>
                      Buka Tugas →
                    </button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 📄 Files */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, color: "#10b981" }}>📄 Hasil Berkas File ({files.length})</h3>
          {files.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada file yang cocok.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {files.map((file) => (
                <div key={file.id} style={{ 
                  display: "flex", justifyContent: "space-between", alignItems: "center", 
                  padding: "12px", background: "rgba(255,255,255,0.05)", borderRadius: "8px" 
                }}>
                  <div style={{ overflow: "hidden" }}>
                    <strong style={{ display: "block", marginBottom: "4px" }}>{file.originalName}</strong>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                      Lokasi: {file.subject?.semester?.name} / {file.subject?.name} • {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a href={`/api/files/download/${file.id}?action=preview`} target="_blank" rel="noopener noreferrer" className="btn" style={{ padding: "6px 10px", fontSize: "12px", width: "auto", backgroundColor: "var(--primary-hover)" }}>Lihat</a>
                    <a href={`/api/files/download/${file.id}?action=download`} className="btn" style={{ padding: "6px 10px", fontSize: "12px", width: "auto", backgroundColor: "var(--success-color)" }}>Unduh</a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 📚 Mata Pelajaran & Guru */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, color: "#f59e0b" }}>📚 Hasil Mata Pelajaran & Guru ({subjects.length})</h3>
          {subjects.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada mata pelajaran yang cocok.</p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
              {subjects.map((sub) => (
                <Link href={`/subject/${sub.id}`} key={sub.id} style={{ textDecoration: "none" }}>
                  <div style={{ background: "rgba(255,255,255,0.05)", padding: "12px", borderRadius: "8px", border: "1px solid var(--glass-border)", color: "white" }}>
                    <strong style={{ display: "block" }}>{sub.name}</strong>
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>{sub.semesterName} {sub.teacherName ? `• ${sub.teacherName}` : ""}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* 🔗 Link */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, color: "#8b5cf6" }}>🔗 Hasil Link Referensi ({links.length})</h3>
          {links.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada link yang cocok.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {links.map((l) => (
                <div key={l.id} style={{ background: "rgba(255,255,255,0.05)", padding: "10px 12px", borderRadius: "6px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong style={{ display: "block", fontSize: "14px" }}>{l.title}</strong>
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>Mapel: {l.subjectName}</span>
                  </div>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="btn" style={{ padding: "4px 10px", fontSize: "12px", width: "auto" }}>
                    Buka Link ↗
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      <BottomNav />
    </main>
  );
}
