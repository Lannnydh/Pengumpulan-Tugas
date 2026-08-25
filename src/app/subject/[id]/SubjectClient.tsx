"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/app/components/BottomNav";

export default function SubjectClient({ initialSubject }: { initialSubject: any }) {
  const [files, setFiles] = useState(initialSubject.files);
  const [links, setLinks] = useState(initialSubject.links);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [sortBy, setSortBy] = useState<"NEWEST" | "SIZE_DESC" | "SIZE_ASC" | "NAME">("NEWEST");
  const [relatedFileId, setRelatedFileId] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);

  // Bulk selection states
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [lastDeletedFile, setLastDeletedFile] = useState<any | null>(null);
  const [undoToastMsg, setUndoToastMsg] = useState("");

  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const router = useRouter();

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!fileList || fileList.length === 0) return;

    setIsUploading(true);
    setUploadMsg(`Mengunggah ${fileList.length} file...`);

    let uploadedCount = 0;
    const newUploadedFiles: any[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const formData = new FormData();
      formData.append("file", file);
      formData.append("subjectId", initialSubject.id);
      if (relatedFileId) {
        formData.append("relatedFileId", relatedFileId);
      }

      try {
        const res = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (res.ok) {
          uploadedCount++;
          newUploadedFiles.push(data.file);
        }
      } catch (e) {
        console.error(e);
      }
    }

    setUploadMsg(`Berhasil mengunggah ${uploadedCount} file!`);
    setFiles([...newUploadedFiles, ...files]);
    setRelatedFileId("");
    setIsUploading(false);
    router.refresh();

    setTimeout(() => setUploadMsg(""), 5000);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    const targetFile = files.find((f: any) => f.id === fileId);
    if (!targetFile) return;

    const res = await fetch(`/api/files/${fileId}`, { method: "DELETE" });
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Gagal menghapus file");
      return;
    }

    setFiles(files.filter((f: any) => f.id !== fileId));
    setLastDeletedFile(targetFile);
    setUndoToastMsg(`File "${targetFile.originalName}" dipindahkan ke Tong Sampah.`);

    setTimeout(() => {
      setUndoToastMsg("");
      setLastDeletedFile(null);
    }, 6000);

    router.refresh();
  };

  const handleUndoDelete = async () => {
    if (!lastDeletedFile) return;

    const res = await fetch(`/api/recycle-bin/${lastDeletedFile.id}`, { method: "PATCH" });
    if (res.ok) {
      setFiles([lastDeletedFile, ...files]);
      setUndoToastMsg("");
      setLastDeletedFile(null);
      router.refresh();
    }
  };

  // Bulk Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedFileIds(sortedFiles.map((f: any) => f.id));
    } else {
      setSelectedFileIds([]);
    }
  };

  const handleToggleSelectFile = (fileId: string) => {
    if (selectedFileIds.includes(fileId)) {
      setSelectedFileIds(selectedFileIds.filter((id) => id !== fileId));
    } else {
      setSelectedFileIds([...selectedFileIds, fileId]);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedFileIds.length === 0) return;
    if (!confirm(`Hapus ${selectedFileIds.length} file yang dipilih masal?`)) return;

    const res = await fetch("/api/files/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DELETE", fileIds: selectedFileIds }),
    });

    if (res.ok) {
      setFiles(files.filter((f: any) => !selectedFileIds.includes(f.id)));
      setSelectedFileIds([]);
      router.refresh();
    }
  };

  const handleToggleLock = async (fileId: string, currentLockedStatus: boolean) => {
    const res = await fetch(`/api/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isLocked: !currentLockedStatus }),
    });

    if (res.ok) {
      setFiles(
        files.map((f: any) => (f.id === fileId ? { ...f, isLocked: !currentLockedStatus } : f))
      );
    }
  };

  const handleToggleOffline = async (fileId: string, currentOfflineStatus: boolean) => {
    const nextStatus = !currentOfflineStatus;
    const res = await fetch(`/api/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOfflineAvailable: nextStatus }),
    });

    if (res.ok) {
      setFiles(
        files.map((f: any) => (f.id === fileId ? { ...f, isOfflineAvailable: nextStatus } : f))
      );

      // Notify service worker to cache/uncache
      if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
        const url = `/api/files/download/${fileId}?offline=true`;
        navigator.serviceWorker.controller.postMessage({
          type: nextStatus ? "CACHE_FILE" : "UNCACHE_FILE",
          url,
        });
      }
    }
  };

  const handleRename = async (fileId: string, currentName: string) => {
    const newName = prompt("Masukkan nama baru:", currentName);
    if (!newName || newName === currentName) return;

    const res = await fetch(`/api/files/${fileId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newName }),
    });

    if (res.ok) {
      setFiles(files.map((f: any) => (f.id === fileId ? { ...f, originalName: newName } : f)));
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkTitle || !newLinkUrl) return;

    let formattedUrl = newLinkUrl;
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = "https://" + formattedUrl;
    }

    const res = await fetch("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newLinkTitle, url: formattedUrl, subjectId: initialSubject.id }),
    });

    if (res.ok) {
      const data = await res.json();
      setLinks([data, ...links]);
      setNewLinkTitle("");
      setNewLinkUrl("");
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    if (!confirm("Hapus link ini?")) return;

    const res = await fetch(`/api/links/${linkId}`, { method: "DELETE" });
    if (res.ok) {
      setLinks(links.filter((l: any) => l.id !== linkId));
    }
  };

  const handleDownloadZip = () => {
    window.location.href = `/api/files/download-zip?subjectId=${initialSubject.id}`;
  };

  // Sort files
  const sortedFiles = [...files].sort((a: any, b: any) => {
    if (sortBy === "NEWEST") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sortBy === "SIZE_DESC") return b.size - a.size;
    if (sortBy === "SIZE_ASC") return a.size - b.size;
    if (sortBy === "NAME") return a.originalName.localeCompare(b.originalName);
    return 0;
  });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "24px" }}>
      {/* Kiri: Daftar File */}
      <div>
        <div className="glass-panel" style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
            <h3 style={{ margin: 0 }}>Tugas & Materi (File)</h3>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              {/* Button Download ZIP */}
              {files.length > 0 && (
                <button
                  onClick={handleDownloadZip}
                  className="btn"
                  style={{ width: "auto", padding: "6px 12px", fontSize: "12px", backgroundColor: "#10b981" }}
                >
                  ⬇️ Download Semua (ZIP)
                </button>
              )}

              {/* Sort Controls */}
              <select
                className="input-field"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                style={{ marginBottom: 0, padding: "4px 8px", fontSize: "12px" }}
              >
                <option value="NEWEST">⏰ Terbaru</option>
                <option value="SIZE_DESC">📦 Ukuran (Terbesar)</option>
                <option value="SIZE_ASC">📦 Ukuran (Terkecil)</option>
                <option value="NAME">🔤 Nama (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Bulk Action Header Control */}
          {sortedFiles.length > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.05)", padding: "8px 12px", borderRadius: "6px", marginBottom: "12px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={selectedFileIds.length === sortedFiles.length && sortedFiles.length > 0}
                  onChange={handleSelectAll}
                />
                <span>Pilih Semua ({selectedFileIds.length}/{sortedFiles.length} terpilih)</span>
              </label>

              {selectedFileIds.length > 0 && (
                <button
                  onClick={handleBulkDelete}
                  className="btn"
                  style={{ padding: "4px 10px", fontSize: "12px", width: "auto", backgroundColor: "var(--danger-color)" }}
                >
                  🗑️ Hapus ({selectedFileIds.length}) File Terpilih
                </button>
              )}
            </div>
          )}

          {/* Area Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            style={{
              border: isDragging ? "2px dashed #60a5fa" : "2px dashed var(--glass-border)",
              backgroundColor: isDragging ? "rgba(96, 165, 250, 0.15)" : "rgba(15, 23, 42, 0.5)",
              padding: "20px",
              borderRadius: "12px",
              textAlign: "center",
              marginBottom: "16px",
              transition: "all 0.2s",
            }}
          >
            <span style={{ fontSize: "32px", display: "block", marginBottom: "8px" }}>📎</span>
            <strong style={{ display: "block", fontSize: "14px", marginBottom: "4px" }}>
              Tarik & Lepas (Drag & Drop) File Ke Sini
            </strong>
            <p style={{ fontSize: "12px", color: "#94a3b8", margin: "0 0 12px 0" }}>
              Bisa memilih 10–20 file sekaligus dari PC/HP kamu.
            </p>

            <div style={{ display: "flex", justifyContent: "center", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              <label
                className="btn"
                style={{ display: "inline-block", width: "auto", cursor: "pointer", opacity: isUploading ? 0.7 : 1 }}
              >
                {isUploading ? "Mengunggah..." : "📤 Pilih File (Bisa Banyak)"}
                <input
                  type="file"
                  multiple
                  style={{ display: "none" }}
                  onChange={(e) => e.target.files && handleUploadFiles(e.target.files)}
                  disabled={isUploading}
                />
              </label>

              {files.length > 0 && (
                <select
                  className="input-field"
                  value={relatedFileId}
                  onChange={(e) => setRelatedFileId(e.target.value)}
                  style={{ marginBottom: 0, padding: "6px 10px", fontSize: "12px", width: "auto" }}
                >
                  <option value="">-- Kaitkan ke Materi (opsional) --</option>
                  {files.map((f: any) => (
                    <option key={f.id} value={f.id}>
                      🔗 {f.originalName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {uploadMsg && (
              <div style={{ fontSize: "13px", color: uploadMsg.includes("Gagal") ? "var(--danger-color)" : "#60a5fa", marginTop: "12px" }}>
                {uploadMsg}
              </div>
            )}
          </div>

          {/* List Files */}
          {sortedFiles.length === 0 ? (
            <p style={{ color: "#94a3b8", textAlign: "center", padding: "20px" }}>Belum ada file di mata pelajaran ini.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {sortedFiles.map((file: any) => {
                const relatedFile = files.find((f: any) => f.id === file.relatedFileId);
                const ext = file.originalName.split(".").pop()?.toUpperCase() || "FILE";
                const isSelected = selectedFileIds.includes(file.id);

                return (
                  <div
                    key={file.id}
                    style={{
                      display: "flex",
                      justify: "space-between",
                      alignItems: "center",
                      padding: "12px 16px",
                      background: isSelected ? "rgba(96, 165, 250, 0.15)" : "rgba(255,255,255,0.05)",
                      borderRadius: "8px",
                      borderLeft: file.isLocked ? "3px solid #f59e0b" : "1px solid var(--glass-border)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", overflow: "hidden" }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelectFile(file.id)}
                        style={{ cursor: "pointer", width: "16px", height: "16px" }}
                      />
                      <span style={{ fontSize: "24px" }}>
                        {["PNG", "JPG", "JPEG"].includes(ext) ? "🖼️" : ext === "PDF" ? "📕" : "📄"}
                      </span>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <strong style={{ display: "block" }}>{file.originalName}</strong>
                          {file.isLocked && (
                            <span style={{ fontSize: "10px", background: "rgba(245, 158, 11, 0.2)", color: "#fbbf24", padding: "1px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                              🔒 TERKUNCI
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", gap: "12px", marginTop: "2px" }}>
                          <span>[{ext}]</span>
                          <span>{(file.size / 1024).toFixed(1)} KB</span>
                          <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                          {relatedFile && (
                            <span style={{ color: "#60a5fa" }}>🔗 Terkait: {relatedFile.originalName}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                      <a
                        href={`/api/files/download/${file.id}?action=preview`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn"
                        style={{ padding: "6px 10px", fontSize: "12px", width: "auto", backgroundColor: "var(--primary-hover)" }}
                      >
                        Lihat
                      </a>
                      <a
                        href={`/api/files/download/${file.id}?action=download`}
                        className="btn"
                        style={{ padding: "6px 10px", fontSize: "12px", width: "auto", backgroundColor: "var(--success-color)" }}
                      >
                        Unduh
                      </a>
                      <button
                        onClick={() => handleToggleOffline(file.id, !!file.isOfflineAvailable)}
                        className="btn"
                        style={{
                          padding: "6px 10px",
                          fontSize: "12px",
                          width: "auto",
                          backgroundColor: file.isOfflineAvailable ? "#10b981" : "rgba(255,255,255,0.1)",
                        }}
                        title={file.isOfflineAvailable ? "Tersedia Offline" : "Jadikan Tersedia Offline"}
                      >
                        {file.isOfflineAvailable ? "⭐ Offline" : "☆ Offline"}
                      </button>
                      <button
                        onClick={() => handleToggleLock(file.id, !!file.isLocked)}
                        className="btn"
                        style={{
                          padding: "6px 10px",
                          fontSize: "12px",
                          width: "auto",
                          backgroundColor: file.isLocked ? "#f59e0b" : "rgba(255,255,255,0.1)",
                        }}
                        title={file.isLocked ? "Buka Kunci File" : "Kunci File agar aman"}
                      >
                        {file.isLocked ? "🔒" : "🔓"}
                      </button>
                      <button
                        onClick={() => handleRename(file.id, file.originalName)}
                        className="btn"
                        style={{ padding: "6px 10px", fontSize: "12px", width: "auto", backgroundColor: "#f59e0b" }}
                      >
                        Ubah Nama
                      </button>
                      <button
                        onClick={() => handleDeleteFile(file.id)}
                        className="btn"
                        disabled={file.isLocked}
                        style={{
                          padding: "6px 10px",
                          fontSize: "12px",
                          width: "auto",
                          backgroundColor: file.isLocked ? "rgba(255,255,255,0.1)" : "var(--danger-color)",
                          cursor: file.isLocked ? "not-allowed" : "pointer",
                        }}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Kanan: Daftar Link */}
      <div className="glass-panel" style={{ height: "fit-content" }}>
        <h3 style={{ marginTop: 0 }}>🔗 Link Penting</h3>
        <form onSubmit={handleAddLink} style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
          <input
            type="text"
            className="input-field"
            placeholder="Judul (misal: Youtube Tutorial)"
            style={{ marginBottom: 0 }}
            value={newLinkTitle}
            onChange={(e) => setNewLinkTitle(e.target.value)}
            required
          />
          <input
            type="text"
            className="input-field"
            placeholder="URL (misal: youtube.com/...)"
            style={{ marginBottom: 0 }}
            value={newLinkUrl}
            onChange={(e) => setNewLinkUrl(e.target.value)}
            required
          />
          <button type="submit" className="btn" style={{ padding: "8px" }}>
            + Tambah Link
          </button>
        </form>

        {links.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: "14px" }}>Belum ada link tersimpan.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {links.map((link: any) => (
              <div
                key={link.id}
                style={{
                  background: "rgba(255,255,255,0.05)",
                  padding: "12px",
                  borderRadius: "8px",
                  display: "flex",
                  justify: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ overflow: "hidden" }}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "var(--primary-color)",
                      textDecoration: "none",
                      fontWeight: "bold",
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {link.title}
                  </a>
                </div>
                <button
                  onClick={() => handleDeleteLink(link.id)}
                  style={{ background: "transparent", border: "none", color: "var(--danger-color)", cursor: "pointer", fontSize: "16px" }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Undo Toast Notification */}
      {undoToastMsg && (
        <div
          style={{
            position: "fixed",
            bottom: "80px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "#1e293b",
            color: "#f8fafc",
            border: "1px solid #3b82f6",
            padding: "12px 20px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            gap: "16px",
            zIndex: 3000,
          }}
        >
          <span style={{ fontSize: "14px" }}>{undoToastMsg}</span>
          <button
            onClick={handleUndoDelete}
            className="btn"
            style={{ width: "auto", padding: "4px 12px", fontSize: "12px", backgroundColor: "#3b82f6" }}
          >
            ↺ Batal (Undo)
          </button>
        </div>
      )}

      <BottomNav />
    </div>
  );
}
