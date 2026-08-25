"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RecycleBinClient() {
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/recycle-bin")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setFiles(data);
        setLoading(false);
      });
  }, []);

  const handleRestore = async (id: string) => {
    const res = await fetch(`/api/recycle-bin/${id}`, { method: "PATCH" });
    if (res.ok) {
      setFiles(files.filter(f => f.id !== id));
      router.refresh();
    }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!confirm("Hapus file ini secara permanen? Tidak bisa dikembalikan!")) return;
    
    const res = await fetch(`/api/recycle-bin/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFiles(files.filter(f => f.id !== id));
    }
  };

  if (loading) return <div>Memuat...</div>;

  if (files.length === 0) return <div className="glass-panel" style={{ color: '#94a3b8' }}>Tong sampah kosong.</div>;

  return (
    <div className="glass-panel">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {files.map((file) => (
          <div key={file.id} style={{ 
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
            padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' 
          }}>
            <div style={{ overflow: 'hidden' }}>
              <strong style={{ display: 'block', marginBottom: '4px' }}>{file.originalName}</strong>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                Dihapus: {new Date(file.deletedAt).toLocaleDateString()} • Asal: {file.subject?.name}
              </span>
            </div>
            
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => handleRestore(file.id)} className="btn" style={{ padding: '6px 10px', fontSize: '12px', width: 'auto', backgroundColor: 'var(--success-color)' }}>Kembalikan</button>
              <button onClick={() => handlePermanentDelete(file.id)} className="btn" style={{ padding: '6px 10px', fontSize: '12px', width: 'auto', backgroundColor: 'var(--danger-color)' }}>Hapus Permanen</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
