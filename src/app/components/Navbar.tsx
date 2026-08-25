"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import QuickAddModal from "./QuickAddModal";

export default function Navbar({ username }: { username?: string }) {
  const pathname = usePathname();
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [subjects, setSubjects] = useState<any[]>([]);

  useEffect(() => {
    // Fetch subjects for Quick Add modal dropdown
    fetch("/api/semesters")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const subs: any[] = [];
          data.forEach((sem: any) => {
            if (sem.subjects) {
              sem.subjects.forEach((sub: any) => {
                subs.push({ ...sub, semesterName: sem.name });
              });
            }
          });
          setSubjects(subs);
        }
      });
  }, []);

  const navItems = [
    { href: "/", label: "🏠 Beranda" },
    { href: "/tasks", label: "📋 Tugas & Deadline" },
    { href: "/schedule", label: "📅 Jadwal Pelajaran" },
    { href: "/storage", label: "📈 Storage & Cleanup" },
    { href: "/recycle-bin", label: "🗑️ Tong Sampah" },
    { href: "/settings", label: "⚙️ Backup" },
  ];

  return (
    <>
      <nav className="glass-panel" style={{ padding: "12px 24px", marginBottom: "24px", borderRadius: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <strong style={{ fontSize: "18px", background: "linear-gradient(to right, #60a5fa, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              TKJ TaskHub
            </strong>

            <button
              onClick={() => setShowQuickAdd(true)}
              className="btn"
              style={{
                width: "auto",
                padding: "4px 10px",
                fontSize: "12px",
                backgroundColor: "rgba(96, 165, 250, 0.2)",
                color: "#60a5fa",
                border: "1px solid rgba(96, 165, 250, 0.4)",
              }}
            >
              ⚡ Quick Add
            </button>

            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    color: isActive ? "#60a5fa" : "#94a3b8",
                    fontWeight: isActive ? "bold" : "normal",
                    textDecoration: "none",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    background: isActive ? "rgba(96, 165, 250, 0.15)" : "transparent",
                    transition: "all 0.2s",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {username && (
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "14px", color: "#e2e8f0" }}>👤 {username}</span>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="btn"
                  style={{
                    width: "auto",
                    backgroundColor: "rgba(239, 68, 68, 0.2)",
                    color: "#ef4444",
                    border: "1px solid rgba(239, 68, 68, 0.4)",
                    padding: "4px 12px",
                    fontSize: "13px",
                  }}
                >
                  Logout
                </button>
              </form>
            </div>
          )}
        </div>
      </nav>

      {showQuickAdd && (
        <QuickAddModal
          subjects={subjects}
          onClose={() => setShowQuickAdd(false)}
          onTaskCreated={() => {
            if (pathname === "/tasks" || pathname === "/") {
              window.location.reload();
            }
          }}
        />
      )}
    </>
  );
}
