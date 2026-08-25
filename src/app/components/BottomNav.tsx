"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [uploadMsg, setUploadMsg] = useState("");

  const handleCameraCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    // Fetch subjects first to assign camera scan to first active subject
    try {
      const semRes = await fetch("/api/semesters");
      const semesters = await semRes.json();
      let targetSubjectId = "";
      if (Array.isArray(semesters) && semesters[0]?.subjects?.[0]) {
        targetSubjectId = semesters[0].subjects[0].id;
      }

      if (!targetSubjectId) {
        alert("Silakan buat Semester & Mata Pelajaran terlebih dahulu sebelum mengambil foto dokumen!");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("subjectId", targetSubjectId);

      setUploadMsg("Mengunggah foto dokumen...");

      const res = await fetch("/api/files/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        alert("✅ Foto dokumen berhasil diunggah dan disimpan!");
        router.refresh();
      } else {
        alert("Gagal mengunggah foto dokumen.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploadMsg("");
      e.target.value = "";
    }
  };

  const navItems = [
    { href: "/", label: "Beranda", icon: "🏠" },
    { href: "/tasks", label: "Tugas", icon: "📦" },
    { href: "/notes", label: "Catatan", icon: "📝" },
    { href: "/search", label: "Cari", icon: "🔍" },
    { href: "/settings", label: "Lainnya", icon: "⚙️" },
  ];

  return (
    <div
      className="mobile-bottom-nav"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderTop: "1px solid var(--glass-border)",
        display: "flex",
        justify: "space-around",
        alignItems: "center",
        padding: "8px 0",
        zIndex: 1500,
      }}
    >
      {navItems.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textDecoration: "none",
              color: isActive ? "#60a5fa" : "#94a3b8",
              fontSize: "11px",
              fontWeight: isActive ? "bold" : "normal",
            }}
          >
            <span style={{ fontSize: "20px" }}>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        );
      })}

      {/* Floating Camera Scan Button */}
      <label
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          cursor: "pointer",
          color: "#10b981",
          fontSize: "11px",
          fontWeight: "bold",
        }}
        title="Jepret Foto Dokumen / Tugas via Kamera HP"
      >
        <span
          style={{
            fontSize: "20px",
            backgroundColor: "rgba(16, 185, 129, 0.2)",
            border: "1px solid #10b981",
            borderRadius: "50%",
            width: "36px",
            height: "36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginTop: "-12px",
            boxShadow: "0 0 10px rgba(16, 185, 129, 0.4)",
          }}
        >
          📷
        </span>
        <span>Scan</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: "none" }}
          onChange={handleCameraCapture}
        />
      </label>
    </div>
  );
}
