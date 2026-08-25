"use client";

import { useState } from "react";

export default function PreSubmissionModal({
  task,
  files,
  onClose,
  onComplete,
}: {
  task: any;
  files: any[];
  onClose: () => void;
  onComplete: () => void;
}) {
  const [selectedFileId, setSelectedFileId] = useState<string>(files[0]?.id || "");
  const [notes, setNotes] = useState("");

  const selectedFile = files.find((f) => f.id === selectedFileId);

  const todayStr = new Date().toISOString().split("T")[0];
  const isOverdue = task.dueDate < todayStr;
  const isDueToday = task.dueDate === todayStr;

  const hasFile = files.length > 0 && !!selectedFile;
  const fileExt = selectedFile ? selectedFile.originalName.split(".").pop()?.toLowerCase() : "";
  const isValidFormat = ["pdf", "docx", "doc", "zip", "rar", "png", "jpg", "jpeg"].includes(fileExt || "");

  const canSubmit = hasFile && isValidFormat;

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
        zIndex: 1000,
        padding: "20px",
      }}
    >
      <div className="glass-panel" style={{ maxWidth: "550px", width: "100%", maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ margin: 0, color: "#60a5fa" }}>🚀 Pre-Submission Checker</h3>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "#94a3b8", fontSize: "20px", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: "14px", color: "#94a3b8", marginBottom: "20px" }}>
          Mengecek kelayakan file sebelum dikumpulkan untuk tugas: <strong style={{ color: "white" }}>{task.title}</strong>
        </p>

        {/* Form Pilih File */}
        <div style={{ marginBottom: "20px" }}>
          <label style={{ display: "block", fontSize: "14px", marginBottom: "8px", fontWeight: "bold" }}>
            Pilih File Tugas yang Akan Dikumpulkan:
          </label>
          {files.length === 0 ? (
            <div style={{ padding: "12px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "8px", color: "#ef4444", fontSize: "13px" }}>
              ⚠️ Belum ada file yang diunggah untuk mata pelajaran ini. Silakan unggah file terlebih dahulu di halaman mata pelajaran!
            </div>
          ) : (
            <select
              className="input-field"
              value={selectedFileId}
              onChange={(e) => setSelectedFileId(e.target.value)}
              style={{ marginBottom: 0 }}
            >
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  📄 {f.originalName} ({(f.size / 1024).toFixed(1)} KB)
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Status Checklist Pengecekan */}
        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "16px", borderRadius: "8px", marginBottom: "20px" }}>
          <h4 style={{ margin: "0 0 12px 0", fontSize: "14px" }}>Checklist Kelayakan:</h4>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span>{hasFile ? "✅" : "❌"}</span>
              <span>File Tugas Dipilih: {hasFile ? selectedFile?.originalName : "Belum dipilih"}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span>{isValidFormat ? "✅" : "⚠️"}</span>
              <span>Format File: {fileExt ? fileExt.toUpperCase() : "-"} {isValidFormat ? "(Format valid)" : "(Periksa kembali format file)"}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span>{isOverdue ? "❌" : isDueToday ? "⏰" : "✅"}</span>
              <span>
                Status Deadline: {task.dueDate}{" "}
                {isOverdue ? "(SUDAH LEWAT DEADLINE)" : isDueToday ? "(DEADLINE HARI INI!)" : "(Masih aman)"}
              </span>
            </div>
          </div>
        </div>

        {/* Catatan Tambahan */}
        <div style={{ marginBottom: "20px" }}>
          <label style={{ display: "block", fontSize: "13px", marginBottom: "6px" }}>Catatan Pengumpulan (opsional):</label>
          <textarea
            className="input-field"
            rows={2}
            placeholder="Catatan kecil untuk ingatanmu (misal: Sudah dikirim via Classroom pkl 10:00)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ marginBottom: 0, resize: "vertical" }}
          />
        </div>

        {/* Tombol Aksi */}
        <div style={{ display: "flex", gap: "12px" }}>
          <button
            onClick={onComplete}
            disabled={!canSubmit}
            className="btn"
            style={{
              flex: 1,
              backgroundColor: canSubmit ? "var(--success-color)" : "rgba(255,255,255,0.1)",
              cursor: canSubmit ? "pointer" : "not-allowed",
            }}
          >
            ✅ Tandai Sudah Dikumpulkan
          </button>
          <button
            onClick={onClose}
            className="btn"
            style={{ width: "auto", backgroundColor: "transparent", border: "1px solid var(--glass-border)" }}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
