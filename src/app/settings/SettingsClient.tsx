"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/app/components/BottomNav";

export default function SettingsClient({ username, allFiles }: { username: string; allFiles: any[] }) {
  const [importStatus, setImportStatus] = useState("");
  const [activeTab, setActiveTab] = useState<"backup" | "sessions" | "share" | "activity">("backup");

  // Session states
  const [sessions, setSessions] = useState<any[]>([]);

  // Share Link states
  const [shareLinks, setShareLinks] = useState<any[]>([]);
  const [shareFileId, setShareFileId] = useState("");
  const [shareExpiry, setShareExpiry] = useState("");
  const [shareReadOnly, setShareReadOnly] = useState(true);
  const [shareResult, setShareResult] = useState<any | null>(null);

  // Activity Log states
  const [activityLogs, setActivityLogs] = useState<any[]>([]);

  const router = useRouter();

  useEffect(() => {
    if (activeTab === "sessions") fetchSessions();
    if (activeTab === "share") fetchShareLinks();
    if (activeTab === "activity") fetchActivityLogs();
  }, [activeTab]);

  const fetchSessions = async () => {
    const res = await fetch("/api/auth/sessions");
    if (res.ok) setSessions(await res.json());
  };

  const fetchShareLinks = async () => {
    const res = await fetch("/api/share");
    if (res.ok) setShareLinks(await res.json());
  };

  const fetchActivityLogs = async () => {
    const res = await fetch("/api/activity");
    if (res.ok) setActivityLogs(await res.json());
  };

  // ========= Backup & Restore =========
  const handleExportBackup = () => {
    window.location.href = "/api/backup";
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const jsonContent = event.target?.result as string;
        const parsed = JSON.parse(jsonContent);
        if (!confirm("⚠️ Memulihkan backup akan menggantikan data yang ada saat ini. Lanjutkan?")) return;

        setImportStatus("Memproses restore data...");
        const res = await fetch("/api/backup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setImportStatus("✅ " + data.message);
        router.refresh();
      } catch (err: any) {
        setImportStatus("❌ Gagal: " + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // ========= Session Management =========
  const handleLogoutAllDevices = async () => {
    if (!confirm("Logout dari semua perangkat lain? Hanya sesi kamu saat ini yang akan tetap aktif.")) return;
    const res = await fetch("/api/auth/sessions?all=true", { method: "DELETE" });
    if (res.ok) {
      fetchSessions();
      alert("✅ Berhasil logout dari semua perangkat lain!");
    }
  };

  const handleLogoutDevice = async (sessionId: string) => {
    const res = await fetch(`/api/auth/sessions?id=${sessionId}`, { method: "DELETE" });
    if (res.ok) fetchSessions();
  };

  // ========= Share Link =========
  const handleCreateShareLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareFileId) return;

    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fileId: shareFileId,
        expiresAt: shareExpiry || null,
        isReadOnly: shareReadOnly,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setShareResult(data);
      setShareFileId("");
      setShareExpiry("");
      fetchShareLinks();
    }
  };

  const handleRevokeShare = async (shareId: string) => {
    if (!confirm("Cabut link berbagi ini? Orang yang memiliki link tidak akan bisa mengakses file lagi.")) return;
    const res = await fetch(`/api/share?id=${shareId}`, { method: "DELETE" });
    if (res.ok) {
      setShareLinks(shareLinks.filter((s) => s.id !== shareId));
    }
  };

  const getActionIcon = (action: string) => {
    if (action.includes("SHARE")) return "🔗";
    if (action.includes("LOGOUT")) return "🔒";
    if (action.includes("LOGIN")) return "🔑";
    if (action.includes("DELETE")) return "🗑️";
    if (action.includes("UPLOAD")) return "📤";
    return "📋";
  };

  const tabs = [
    { key: "backup", label: "🔄 Backup & Restore" },
    { key: "sessions", label: "📱 Perangkat & Sesi" },
    { key: "share", label: "🔗 Link Berbagi" },
    { key: "activity", label: "📜 Log Aktivitas" },
  ];

  return (
    <div>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: 0 }}>⚙️ Pengaturan & Keamanan</h2>
        <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>
          Cadangkan data, kelola perangkat login, bagikan file, dan lihat riwayat aktivitas.
        </p>
      </div>

      {/* Profile Card */}
      <div className="glass-panel" style={{ marginBottom: "24px" }}>
        <h3 style={{ marginTop: 0 }}>👤 Informasi Akun</h3>
        <p style={{ margin: "4px 0 0 0", fontSize: "14px" }}>
          Username: <strong style={{ color: "#60a5fa" }}>{username}</strong>
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              background: activeTab === tab.key ? "var(--primary-color)" : "rgba(255,255,255,0.05)",
              color: "white",
              border: "1px solid var(--glass-border)",
              padding: "10px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontWeight: activeTab === tab.key ? "bold" : "normal",
              fontSize: "13px",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* =============== Tab: Backup & Restore =============== */}
      {activeTab === "backup" && (
        <div className="glass-panel" style={{ marginBottom: "24px" }}>
          <h3 style={{ marginTop: 0 }}>🔄 Ekspor & Impor Data (Backup & Restore)</h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginTop: "16px" }}>
            <div style={{ background: "rgba(255,255,255,0.05)", padding: "16px", borderRadius: "8px" }}>
              <h4 style={{ margin: "0 0 8px 0" }}>📥 Ekspor Cadangan</h4>
              <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "16px" }}>
                Unduh seluruh data ke dalam 1 file JSON cadangan.
              </p>
              <button className="btn" onClick={handleExportBackup} style={{ backgroundColor: "#3b82f6" }}>
                Unduh File Backup (.json)
              </button>
            </div>

            <div style={{ background: "rgba(255,255,255,0.05)", padding: "16px", borderRadius: "8px" }}>
              <h4 style={{ margin: "0 0 8px 0" }}>📤 Pulihkan Cadangan</h4>
              <p style={{ fontSize: "13px", color: "#94a3b8", marginBottom: "16px" }}>
                Unggah file JSON cadangan untuk memulihkan data.
              </p>
              <label className="btn" style={{ display: "block", textAlign: "center", cursor: "pointer", backgroundColor: "#10b981" }}>
                Pilih File Backup (.json)
                <input type="file" accept=".json" style={{ display: "none" }} onChange={handleImportBackup} />
              </label>
            </div>
          </div>

          {importStatus && (
            <div style={{ marginTop: "16px", fontSize: "14px", fontWeight: "bold" }}>{importStatus}</div>
          )}
        </div>
      )}

      {/* =============== Tab: Device Sessions =============== */}
      {activeTab === "sessions" && (
        <div className="glass-panel" style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h3 style={{ margin: 0 }}>📱 Perangkat yang Sedang Login</h3>
            <button
              className="btn"
              onClick={handleLogoutAllDevices}
              style={{ width: "auto", padding: "8px 16px", fontSize: "12px", backgroundColor: "#ef4444" }}
            >
              🔒 Logout Semua Perangkat Lain
            </button>
          </div>

          {sessions.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada data sesi perangkat ditemukan.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {sessions.map((s) => (
                <div
                  key={s.id}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    padding: "14px 16px",
                    borderRadius: "8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ display: "block", fontSize: "14px" }}>
                      📱 {s.deviceName || "Perangkat Tidak Diketahui"}
                    </strong>
                    <span style={{ fontSize: "12px", color: "#94a3b8" }}>
                      IP: {s.ipAddress || "-"} • Terakhir aktif: {new Date(s.lastActive).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <button
                    onClick={() => handleLogoutDevice(s.id)}
                    className="btn"
                    style={{ width: "auto", padding: "6px 12px", fontSize: "12px", backgroundColor: "#ef4444" }}
                  >
                    Logout
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =============== Tab: Share Link Berdurasi =============== */}
      {activeTab === "share" && (
        <div className="glass-panel" style={{ marginBottom: "24px" }}>
          <h3 style={{ marginTop: 0 }}>🔗 Buat Link Berbagi File (Share)</h3>
          <p style={{ color: "#94a3b8", fontSize: "13px", marginBottom: "16px" }}>
            Buat link publik yang bisa diakses teman/guru tanpa login. Bisa atur masa berlaku (expiry) dan mode Read-Only.
          </p>

          <form onSubmit={handleCreateShareLink} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: "12px", alignItems: "flex-end", marginBottom: "20px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Pilih File *</label>
              <select
                className="input-field"
                value={shareFileId}
                onChange={(e) => setShareFileId(e.target.value)}
                required
                style={{ marginBottom: 0 }}
              >
                <option value="">-- Pilih File --</option>
                {allFiles.map((f: any) => (
                  <option key={f.id} value={f.id}>
                    {f.originalName} ({(f.size / 1024).toFixed(1)} KB)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Berlaku Sampai (Opsional)</label>
              <input
                type="datetime-local"
                className="input-field"
                value={shareExpiry}
                onChange={(e) => setShareExpiry(e.target.value)}
                style={{ marginBottom: 0 }}
              />
            </div>

            <div>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={shareReadOnly}
                  onChange={(e) => setShareReadOnly(e.target.checked)}
                />
                🔒 Read-Only (Hanya Lihat & Download)
              </label>
            </div>

            <button type="submit" className="btn" style={{ width: "auto", height: "42px" }}>
              Buat Link Berbagi
            </button>
          </form>

          {/* Share Result Toast */}
          {shareResult && (
            <div
              style={{
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid #10b981",
                padding: "16px",
                borderRadius: "10px",
                marginBottom: "20px",
              }}
            >
              <strong style={{ display: "block", marginBottom: "8px", color: "#10b981" }}>
                ✅ Link Berbagi Berhasil Dibuat!
              </strong>
              <p style={{ fontSize: "13px", marginBottom: "8px" }}>
                File: <strong>{shareResult.fileName}</strong>
              </p>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                  type="text"
                  className="input-field"
                  readOnly
                  value={`${typeof window !== "undefined" ? window.location.origin : ""}${shareResult.shareUrl}`}
                  style={{ marginBottom: 0, flex: 1 }}
                />
                <button
                  className="btn"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}${shareResult.shareUrl}`);
                    alert("Link berhasil disalin ke clipboard!");
                  }}
                  style={{ width: "auto", padding: "8px 16px", fontSize: "12px" }}
                >
                  📋 Salin
                </button>
              </div>
            </div>
          )}

          {/* List Existing Share Links */}
          <h4 style={{ marginBottom: "12px" }}>Link Berbagi Aktif ({shareLinks.length})</h4>
          {shareLinks.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Belum ada link berbagi yang dibuat.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {shareLinks.map((s) => (
                <div
                  key={s.id}
                  style={{
                    background: s.isExpired ? "rgba(239, 68, 68, 0.08)" : "rgba(255,255,255,0.05)",
                    padding: "14px 16px",
                    borderRadius: "8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderLeft: s.isExpired ? "3px solid #ef4444" : "3px solid #3b82f6",
                  }}
                >
                  <div>
                    <strong style={{ display: "block", fontSize: "14px" }}>
                      📄 {s.fileName}
                    </strong>
                    <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", gap: "12px", marginTop: "4px" }}>
                      {s.isReadOnly && <span style={{ color: "#60a5fa" }}>🔒 Read-Only</span>}
                      {s.expiresAt && (
                        <span style={{ color: s.isExpired ? "#ef4444" : "#fbbf24" }}>
                          ⏰ {s.isExpired ? "KADALUARSA" : `Berlaku s/d ${new Date(s.expiresAt).toLocaleString("id-ID")}`}
                        </span>
                      )}
                      {!s.expiresAt && <span>♾️ Tanpa Batas Waktu</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      className="btn"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/share/${s.token}`);
                        alert("Link disalin!");
                      }}
                      style={{ width: "auto", padding: "6px 10px", fontSize: "12px" }}
                    >
                      📋 Salin
                    </button>
                    <button
                      className="btn"
                      onClick={() => handleRevokeShare(s.id)}
                      style={{ width: "auto", padding: "6px 10px", fontSize: "12px", backgroundColor: "#ef4444" }}
                    >
                      🚫 Cabut
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =============== Tab: Activity Log =============== */}
      {activeTab === "activity" && (
        <div className="glass-panel" style={{ marginBottom: "24px" }}>
          <h3 style={{ marginTop: 0 }}>📜 Log Riwayat Aktivitas (50 Terakhir)</h3>

          {activityLogs.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Belum ada riwayat aktivitas tercatat.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {activityLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    padding: "12px 14px",
                    borderRadius: "6px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "18px" }}>{getActionIcon(log.action)}</span>
                    <div>
                      <strong style={{ display: "block", fontSize: "13px" }}>{log.action.replace(/_/g, " ")}</strong>
                      <span style={{ fontSize: "12px", color: "#94a3b8" }}>{log.details}</span>
                    </div>
                  </div>
                  <span style={{ fontSize: "11px", color: "#64748b", whiteSpace: "nowrap" }}>
                    {new Date(log.timestamp).toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* System Info */}
      <div className="glass-panel">
        <h3 style={{ marginTop: 0 }}>🛡️ Informasi Penyimpanan Sistem</h3>
        <ul style={{ fontSize: "13px", color: "#94a3b8", paddingLeft: "20px", lineHeight: "1.6" }}>
          <li>Seluruh data tersimpan secara lokal di folder: <code style={{ color: "#60a5fa" }}>data/db.json</code></li>
          <li>File fisik di folder: <code style={{ color: "#60a5fa" }}>data/uploads/</code></li>
          <li>Recycle bin otomatis menghapus file berumur lebih dari 30 hari.</li>
        </ul>
      </div>

      <BottomNav />
    </div>
  );
}
