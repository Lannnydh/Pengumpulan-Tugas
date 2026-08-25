"use client";

import { useState } from "react";

export default function QuickAddModal({
  subjects,
  onClose,
  onTaskCreated,
}: {
  subjects: any[];
  onClose: () => void;
  onTaskCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate || !subjectId) return;

    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, dueDate, priority, subjectId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Gagal membuat tugas");
      }

      onTaskCreated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
        padding: "20px",
      }}
    >
      <div className="glass-panel" style={{ maxWidth: "450px", width: "100%", borderLeft: "4px solid #60a5fa" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, color: "#60a5fa" }}>⚡ Quick Add Tugas Kilat</h3>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "#94a3b8", fontSize: "20px", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>

        {error && <p style={{ color: "#ef4444", fontSize: "13px", marginBottom: "12px" }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Nama Tugas *</label>
            <input
              type="text"
              className="input-field"
              placeholder="Misal: Laporan Router Mikrotik"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
              style={{ marginBottom: 0 }}
            />
          </div>

          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Mata Pelajaran *</label>
            <select
              className="input-field"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
              style={{ marginBottom: 0 }}
            >
              {subjects.length === 0 ? (
                <option value="">Belum ada mata pelajaran</option>
              ) : (
                subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.semesterName} - {sub.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Deadline *</label>
              <input
                type="date"
                className="input-field"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                style={{ marginBottom: 0 }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Prioritas</label>
              <select
                className="input-field"
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                style={{ marginBottom: 0 }}
              >
                <option value="LOW">🔹 Rendah</option>
                <option value="MEDIUM">⚡ Sedang</option>
                <option value="HIGH">🚨 Penting</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px" }}>
            <button
              type="submit"
              className="btn"
              disabled={isSubmitting || subjects.length === 0}
              style={{ flex: 1 }}
            >
              {isSubmitting ? "Menyimpan..." : "⚡ Simpan Instan"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn"
              style={{ width: "auto", backgroundColor: "transparent", border: "1px solid var(--glass-border)" }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
