"use client";

import { useState, useEffect } from "react";
import BottomNav from "@/app/components/BottomNav";

export default function NotesClient({
  initialTasks,
  initialSubjects,
  initialFiles,
}: {
  initialTasks: any[];
  initialSubjects: any[];
  initialFiles: any[];
}) {
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>("");

  // Form state
  const [content, setContent] = useState("");
  const [targetType, setTargetType] = useState<string>("GENERAL");
  const [targetId, setTargetId] = useState("");

  const fetchNotes = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterType) params.set("targetType", filterType);

    const res = await fetch(`/api/notes?${params.toString()}`);
    if (res.ok) {
      setNotes(await res.json());
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchNotes();
  }, [filterType]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        targetType,
        targetId: targetId || undefined,
      }),
    });

    if (res.ok) {
      setContent("");
      setTargetId("");
      fetchNotes();
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm("Hapus catatan ini?")) return;
    const res = await fetch(`/api/notes?id=${noteId}`, { method: "DELETE" });
    if (res.ok) {
      setNotes(notes.filter((n) => n.id !== noteId));
    }
  };

  const getTargetIcon = (type?: string) => {
    switch (type) {
      case "TASK": return "📦";
      case "SUBJECT": return "📚";
      case "FILE": return "📄";
      default: return "💡";
    }
  };

  const getTargetOptions = () => {
    if (targetType === "TASK") return initialTasks.map((t) => ({ id: t.id, label: t.title }));
    if (targetType === "SUBJECT") return initialSubjects.map((s) => ({ id: s.id, label: `${s.semesterName || ""} - ${s.name}` }));
    if (targetType === "FILE") return initialFiles.map((f) => ({ id: f.id, label: f.originalName }));
    return [];
  };

  const filterTabs = [
    { key: "", label: "Semua Catatan" },
    { key: "GENERAL", label: "💡 Umum" },
    { key: "TASK", label: "📦 Tugas" },
    { key: "SUBJECT", label: "📚 Mapel" },
    { key: "FILE", label: "📄 File" },
  ];

  return (
    <div>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: 0 }}>📝 Catatan (Notes)</h2>
        <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>
          Tulis catatan penting dan kaitkan ke Tugas, Mata Pelajaran, atau File tertentu.
        </p>
      </div>

      {/* Form Tambah Catatan */}
      <div className="glass-panel" style={{ marginBottom: "24px", borderLeft: "4px solid #8b5cf6" }}>
        <h3 style={{ marginTop: 0 }}>+ Tambah Catatan Baru</h3>
        <form onSubmit={handleAddNote}>
          <textarea
            className="input-field"
            rows={3}
            placeholder="💡 Misal: Pak Budi bilang bagian konfigurasi harus pakai screenshot winbox..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            style={{ marginBottom: "12px" }}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "12px", alignItems: "flex-end" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Kaitkan ke:</label>
              <select
                className="input-field"
                value={targetType}
                onChange={(e) => {
                  setTargetType(e.target.value);
                  setTargetId("");
                }}
                style={{ marginBottom: 0 }}
              >
                <option value="GENERAL">💡 Catatan Umum</option>
                <option value="TASK">📦 Tugas</option>
                <option value="SUBJECT">📚 Mata Pelajaran</option>
                <option value="FILE">📄 File</option>
              </select>
            </div>

            {targetType !== "GENERAL" && (
              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Pilih Target:</label>
                <select
                  className="input-field"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  style={{ marginBottom: 0 }}
                >
                  <option value="">-- Pilih --</option>
                  {getTargetOptions().map((opt) => (
                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="btn" style={{ width: "auto", height: "42px" }}>
              Simpan Catatan
            </button>
          </div>
        </form>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterType(tab.key)}
            style={{
              background: filterType === tab.key ? "var(--primary-color)" : "rgba(255,255,255,0.05)",
              color: "white",
              border: "1px solid var(--glass-border)",
              padding: "8px 14px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: filterType === tab.key ? "bold" : "normal",
              fontSize: "13px",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notes List */}
      {loading ? (
        <div style={{ color: "#94a3b8" }}>Memuat catatan...</div>
      ) : notes.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: "center", padding: "40px", color: "#94a3b8" }}>
          Belum ada catatan. Tulis catatan pertamamu di atas! ✍️
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {notes.map((note) => (
            <div
              key={note.id}
              className="glass-panel"
              style={{
                padding: "16px 20px",
                borderLeft: `4px solid ${
                  note.targetType === "TASK" ? "#3b82f6"
                  : note.targetType === "SUBJECT" ? "#f59e0b"
                  : note.targetType === "FILE" ? "#10b981"
                  : "#8b5cf6"
                }`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: "0 0 8px 0", fontSize: "15px", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>
                    {note.content}
                  </p>
                  <div style={{ display: "flex", gap: "12px", fontSize: "12px", color: "#94a3b8", flexWrap: "wrap" }}>
                    <span>
                      {getTargetIcon(note.targetType)} {note.targetType === "GENERAL" ? "Catatan Umum" : note.targetName || note.targetType}
                    </span>
                    <span>🕐 {new Date(note.createdAt).toLocaleString("id-ID")}</span>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteNote(note.id)}
                  style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "16px", padding: "4px" }}
                  title="Hapus catatan"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <BottomNav />
    </div>
  );
}
