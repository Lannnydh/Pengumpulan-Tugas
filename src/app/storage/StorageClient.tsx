"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function StorageClient() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchStorage = async () => {
    setLoading(true);
    const res = await fetch("/api/storage");
    if (res.ok) {
      const resData = await res.json();
      setData(resData);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStorage();
  }, []);

  const handleDeleteFile = async (fileId: string) => {
    if (!confirm("Pindahkan file ini ke tong sampah?")) return;
    const res = await fetch(`/api/files/${fileId}`, { method: "DELETE" });
    if (res.ok) {
      fetchStorage();
      router.refresh();
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  if (loading) return <div style={{ color: "#94a3b8" }}>Memuat statistik penyimpanan...</div>;
  if (!data) return <div style={{ color: "#ef4444" }}>Gagal memuat data storage.</div>;

  const totalCap = 10 * 1024 * 1024 * 1024; // 10 GB Kuota Visual
  const usedPercent = Math.min(100, Math.max(1, (data.totalSize / totalCap) * 100));

  return (
    <div>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: 0 }}>📈 Analisis Storage & Clean-Up Tool</h2>
        <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>
          Pantau penggunaan ruang penyimpanan disk dan bersihkan file raksasa/duplikat.
        </p>
      </div>

      {/* Progress Bar Storage */}
      <div className="glass-panel" style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 style={{ margin: 0 }}>📊 Penggunaan Ruang Penyimpanan</h3>
          <span style={{ fontSize: "14px", fontWeight: "bold", color: "#60a5fa" }}>
            {formatSize(data.totalSize)} / 10 GB ({usedPercent.toFixed(1)}%)
          </span>
        </div>

        {/* Progress Bar Container */}
        <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: "8px", height: "16px", overflow: "hidden", display: "flex" }}>
          <div style={{ width: `${(data.breakdown.pdf.size / totalCap) * 100}%`, backgroundColor: "#ef4444" }} title={`PDF: ${formatSize(data.breakdown.pdf.size)}`} />
          <div style={{ width: `${(data.breakdown.image.size / totalCap) * 100}%`, backgroundColor: "#10b981" }} title={`Gambar: ${formatSize(data.breakdown.image.size)}`} />
          <div style={{ width: `${(data.breakdown.doc.size / totalCap) * 100}%`, backgroundColor: "#3b82f6" }} title={`Dokumen: ${formatSize(data.breakdown.doc.size)}`} />
          <div style={{ width: `${(data.breakdown.archive.size / totalCap) * 100}%`, backgroundColor: "#f59e0b" }} title={`ZIP/Arsip: ${formatSize(data.breakdown.archive.size)}`} />
          <div style={{ width: `${(data.breakdown.other.size / totalCap) * 100}%`, backgroundColor: "#8b5cf6" }} title={`Lainnya: ${formatSize(data.breakdown.other.size)}`} />
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", marginTop: "16px", fontSize: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#ef4444" }} />
            <span>PDF: {formatSize(data.breakdown.pdf.size)} ({data.breakdown.pdf.count} file)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#10b981" }} />
            <span>Gambar: {formatSize(data.breakdown.image.size)} ({data.breakdown.image.count} file)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#3b82f6" }} />
            <span>Dokumen: {formatSize(data.breakdown.doc.size)} ({data.breakdown.doc.count} file)</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#f59e0b" }} />
            <span>Arsip ZIP: {formatSize(data.breakdown.archive.size)} ({data.breakdown.archive.count} file)</span>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        
        {/* Top 10 File Terbesar */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, marginBottom: "16px" }}>📦 10 File Terbesar (Storage Eater)</h3>
          {data.largestFiles.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Belum ada file tersimpan.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {data.largestFiles.map((file: any) => (
                <div
                  key={file.id}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    padding: "10px",
                    borderRadius: "6px",
                    display: "flex",
                    justify: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ overflow: "hidden" }}>
                    <strong style={{ display: "block", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {file.originalName}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                      {file.semesterName} / {file.subjectName} • <strong style={{ color: "#f87171" }}>{formatSize(file.size)}</strong>
                    </span>
                  </div>

                  <button
                    onClick={() => handleDeleteFile(file.id)}
                    className="btn"
                    style={{ padding: "4px 8px", fontSize: "11px", width: "auto", backgroundColor: "var(--danger-color)" }}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* File Duplikat untuk Dibersihkan */}
        <div className="glass-panel">
          <h3 style={{ marginTop: 0, marginBottom: "16px" }}>🧹 Rekomendasi Pembersihan Duplikat</h3>
          {data.duplicates.length === 0 ? (
            <p style={{ color: "#10b981", fontSize: "13px" }}>✅ Bersih! Tidak ada file duplikat terdeteksi.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {data.duplicates.map((dupGroup: any, idx: number) => (
                <div key={idx} style={{ background: "rgba(245, 158, 11, 0.1)", border: "1px solid rgba(245, 158, 11, 0.3)", padding: "10px", borderRadius: "6px" }}>
                  <span style={{ fontSize: "12px", fontWeight: "bold", color: "#fbbf24" }}>
                    ⚠️ {dupGroup.files.length} File dengan isi 100% identik:
                  </span>
                  <div style={{ marginTop: "6px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    {dupGroup.files.map((f: any) => (
                      <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px" }}>
                        <span>📄 {f.originalName} ({formatSize(f.size)})</span>
                        <button
                          onClick={() => handleDeleteFile(f.id)}
                          style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "12px" }}
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
