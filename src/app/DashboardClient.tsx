"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BottomNav from "./components/BottomNav";

const DAYS_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default function DashboardClient({
  initialSemesters,
  initialSchedules,
  pendingTasksCount,
}: {
  initialSemesters: any[];
  initialSchedules: any[];
  pendingTasksCount: number;
}) {
  const [semesters, setSemesters] = useState(initialSemesters);
  const [newSemesterName, setNewSemesterName] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [activeSemesterForSubject, setActiveSemesterForSubject] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [recentFiles, setRecentFiles] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/recent")
      .then((res) => res.json())
      .then((data) => { if (Array.isArray(data)) setRecentFiles(data); })
      .catch(() => {});
  }, []);

  const currentDayIndex = new Date().getDay();
  const currentDayName = DAYS_ID[currentDayIndex];

  const todaySchedules = initialSchedules.filter((s) => s.dayOfWeek === currentDayName);

  const activeSemesters = semesters.filter((s) => !s.isArchived);
  const archivedSemesters = semesters.filter((s) => s.isArchived);

  const handleAddSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSemesterName.trim()) return;

    const res = await fetch("/api/semesters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newSemesterName }),
    });

    if (res.ok) {
      const data = await res.json();
      setSemesters([...semesters, { ...data, subjects: [] }]);
      setNewSemesterName("");
      router.refresh();
    }
  };

  const handleToggleArchive = async (semesterId: string, currentArchivedStatus: boolean) => {
    const res = await fetch("/api/semesters", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: semesterId, isArchived: !currentArchivedStatus }),
    });

    if (res.ok) {
      setSemesters(
        semesters.map((s) => (s.id === semesterId ? { ...s, isArchived: !currentArchivedStatus } : s))
      );
      router.refresh();
    }
  };

  const handleAddSubject = async (e: React.FormEvent, semesterId: string) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;

    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newSubjectName, semesterId }),
    });

    if (res.ok) {
      const data = await res.json();
      setSemesters(
        semesters.map((s) => {
          if (s.id === semesterId) {
            return { ...s, subjects: [...s.subjects, data] };
          }
          return s;
        })
      );
      setNewSubjectName("");
      setActiveSemesterForSubject(null);
      router.refresh();
    }
  };

  return (
    <div>
      {/* Top Banner Alert & Search */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
        <input
          type="text"
          className="input-field"
          style={{ marginBottom: 0, flex: 1 }}
          placeholder="🔍 Cari tugas / materi berdasarkan nama file... (Tekan Enter)"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const query = e.currentTarget.value;
              if (query.length > 0) {
                window.location.href = `/search?q=${encodeURIComponent(query)}`;
              }
            }
          }}
        />
        <Link href="/tasks" style={{ textDecoration: "none" }}>
          <button className="btn" style={{ width: "auto", backgroundColor: pendingTasksCount > 0 ? "#ef4444" : "var(--primary-color)" }}>
            📋 {pendingTasksCount} Tugas Belum Selesai
          </button>
        </Link>
        <Link href="/notes" style={{ textDecoration: "none" }}>
          <button className="btn" style={{ width: "auto", backgroundColor: "#8b5cf6" }}>
            📝 Catatan
          </button>
        </Link>
      </div>

      {/* Widget File Terakhir Dibuka (Memory) */}
      {recentFiles.length > 0 && (
        <div className="glass-panel" style={{ marginBottom: "28px", borderLeft: "4px solid #10b981" }}>
          <h3 style={{ margin: "0 0 12px 0", color: "#10b981" }}>🧠 Terakhir Dibuka (Continue Reading)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "10px" }}>
            {recentFiles.slice(0, 6).map((r: any) => (
              <a
                key={r.id}
                href={`/api/files/download/${r.fileId}?action=preview`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: "none",
                  background: "rgba(16, 185, 129, 0.1)",
                  border: "1px solid rgba(16, 185, 129, 0.25)",
                  padding: "12px",
                  borderRadius: "8px",
                  color: "white",
                  display: "block",
                  transition: "background 0.2s",
                }}
                onMouseOver={(e) => (e.currentTarget.style.background = "rgba(16, 185, 129, 0.2)")}
                onMouseOut={(e) => (e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)")}
              >
                <strong style={{ display: "block", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  📄 {r.fileName}
                </strong>
                <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px" }}>
                  {r.subjectName && <span>📚 {r.subjectName} • </span>}
                  {r.lastPage > 1 ? (
                    <span style={{ color: "#10b981" }}>Continue → Halaman {r.lastPage}</span>
                  ) : (
                    <span>Dibuka: {new Date(r.openedAt).toLocaleDateString("id-ID")}</span>
                  )}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Widget Pelajaran Hari Ini */}
      <div className="glass-panel" style={{ marginBottom: "28px", borderLeft: "4px solid #3b82f6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 style={{ margin: 0, color: "#60a5fa" }}>📌 Jadwal Pelajaran Hari Ini ({currentDayName})</h3>
          <Link href="/schedule" style={{ color: "#94a3b8", fontSize: "12px", textDecoration: "none" }}>
            Atur Jadwal →
          </Link>
        </div>

        {todaySchedules.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>
            Tidak ada jadwal pelajaran untuk hari {currentDayName}. Selamat bersantai atau cek tugas di halaman Tugas! ☕
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "12px" }}>
            {todaySchedules.map((s) => (
              <Link href={`/subject/${s.subjectId}`} key={s.id} style={{ textDecoration: "none" }}>
                <div
                  style={{
                    background: "rgba(59, 130, 246, 0.15)",
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                    padding: "12px",
                    borderRadius: "8px",
                    color: "white",
                  }}
                >
                  <strong style={{ display: "block" }}>{s.subject?.name}</strong>
                  <span style={{ fontSize: "11px", color: "#94a3b8" }}>{s.subject?.semester?.name}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Tambah Semester Baru */}
      <div className="glass-panel" style={{ marginBottom: "32px" }}>
        <h3 style={{ marginTop: 0 }}>+ Tambah Semester Baru</h3>
        <form onSubmit={handleAddSemester} style={{ display: "flex", gap: "12px" }}>
          <input
            type="text"
            className="input-field"
            style={{ marginBottom: 0 }}
            placeholder="Contoh: Semester 1 (TKJ)"
            value={newSemesterName}
            onChange={(e) => setNewSemesterName(e.target.value)}
          />
          <button type="submit" className="btn" style={{ width: "auto" }}>
            Tambah
          </button>
        </form>
      </div>

      {/* Daftar Semester Aktif */}
      <div style={{ marginBottom: "32px" }}>
        <h3 style={{ marginBottom: "16px" }}>📂 Semester Aktif</h3>
        {activeSemesters.length === 0 ? (
          <div style={{ textAlign: "center", color: "#94a3b8", padding: "40px" }} className="glass-panel">
            Belum ada semester aktif. Silakan buat semester di atas.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {activeSemesters.map((semester) => (
              <div key={semester.id} className="glass-panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--glass-border)", paddingBottom: "12px", marginBottom: "16px" }}>
                  <h3 style={{ margin: 0 }}>{semester.name}</h3>
                  <button
                    onClick={() => handleToggleArchive(semester.id, false)}
                    style={{ background: "none", border: "1px solid var(--glass-border)", color: "#94a3b8", fontSize: "12px", padding: "4px 8px", borderRadius: "4px", cursor: "pointer" }}
                  >
                    📦 Arsipkan
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                  {semester.subjects.map((subject: any) => (
                    <Link href={`/subject/${subject.id}`} key={subject.id} style={{ textDecoration: "none" }}>
                      <div
                        style={{
                          background: "rgba(255,255,255,0.05)",
                          padding: "16px",
                          borderRadius: "8px",
                          border: "1px solid var(--glass-border)",
                          transition: "background 0.2s",
                          cursor: "pointer",
                          color: "white",
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.1)")}
                        onMouseOut={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
                      >
                        <strong style={{ display: "block", marginBottom: "4px" }}>📚 {subject.name}</strong>
                        <span style={{ fontSize: "12px", color: "#94a3b8" }}>Buka Folder →</span>
                      </div>
                    </Link>
                  ))}
                </div>

                {activeSemesterForSubject === semester.id ? (
                  <form onSubmit={(e) => handleAddSubject(e, semester.id)} style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
                    <input
                      type="text"
                      className="input-field"
                      style={{ marginBottom: 0, padding: "8px 12px" }}
                      placeholder="Nama Mata Pelajaran"
                      autoFocus
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                    />
                    <button type="submit" className="btn" style={{ width: "auto", padding: "8px 16px" }}>
                      Simpan
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ width: "auto", padding: "8px 16px", backgroundColor: "transparent", border: "1px solid var(--glass-border)" }}
                      onClick={() => setActiveSemesterForSubject(null)}
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <button
                    className="btn"
                    style={{ width: "auto", padding: "8px 16px", backgroundColor: "rgba(255,255,255,0.1)", fontSize: "14px" }}
                    onClick={() => {
                      setActiveSemesterForSubject(semester.id);
                      setNewSubjectName("");
                    }}
                  >
                    + Tambah Mata Pelajaran
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section Arsip Semester */}
      {archivedSemesters.length > 0 && (
        <div className="glass-panel" style={{ opacity: 0.8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h4 style={{ margin: 0, color: "#94a3b8" }}>📦 Arsip Semester Lalu ({archivedSemesters.length})</h4>
            <button
              onClick={() => setShowArchived(!showArchived)}
              style={{ background: "none", border: "none", color: "#60a5fa", cursor: "pointer", fontSize: "13px" }}
            >
              {showArchived ? "Sembunyikan" : "Tampilkan"}
            </button>
          </div>

          {showArchived && (
            <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {archivedSemesters.map((semester) => (
                <div key={semester.id} style={{ background: "rgba(0,0,0,0.2)", padding: "12px", borderRadius: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{semester.name}</strong>
                    <span style={{ fontSize: "12px", color: "#94a3b8", marginLeft: "12px" }}>({semester.subjects.length} Mapel)</span>
                  </div>
                  <button
                    onClick={() => handleToggleArchive(semester.id, true)}
                    style={{ background: "none", border: "1px solid var(--glass-border)", color: "#60a5fa", fontSize: "12px", padding: "4px 8px", borderRadius: "4px", cursor: "pointer" }}
                  >
                    Kembalikan ke Aktif
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
