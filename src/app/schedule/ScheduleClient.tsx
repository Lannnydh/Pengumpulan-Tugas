"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export default function ScheduleClient({ initialSubjects }: { initialSubjects: any[] }) {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedDay, setSelectedDay] = useState<typeof DAYS[number]>("Senin");
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialSubjects[0]?.id || "");

  const fetchSchedules = async () => {
    setLoading(true);
    const res = await fetch("/api/schedule");
    if (res.ok) {
      const data = await res.json();
      setSchedules(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDay || !selectedSubjectId) return;

    const res = await fetch("/api/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dayOfWeek: selectedDay, subjectId: selectedSubjectId }),
    });

    if (res.ok) {
      fetchSchedules();
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    const res = await fetch(`/api/schedule?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setSchedules(schedules.filter((s) => s.id !== id));
    }
  };

  return (
    <div>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: 0 }}>📅 Pengaturan Jadwal Pelajaran Minggu Ini</h2>
        <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>
          Atur hari belajar untuk setiap mata pelajaran agar otomatis muncul di Dasbor harianmu.
        </p>
      </div>

      {/* Form Tambah Jadwal */}
      <div className="glass-panel" style={{ marginBottom: "28px" }}>
        <h3 style={{ marginTop: 0 }}>+ Tambah Mapel ke Jadwal Hari</h3>
        <form onSubmit={handleAddSchedule} style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: 1, minWidth: "150px" }}>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Pilih Hari</label>
            <select
              className="input-field"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value as any)}
              style={{ marginBottom: 0 }}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div style={{ flex: 2, minWidth: "200px" }}>
            <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Pilih Mata Pelajaran</label>
            <select
              className="input-field"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              style={{ marginBottom: 0 }}
            >
              {initialSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.semesterName} - {sub.name}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn" style={{ width: "auto", height: "42px" }}>
            + Tambahkan ke Jadwal
          </button>
        </form>
      </div>

      {/* Tampilan Grid Jadwal per Hari */}
      {loading ? (
        <div style={{ color: "#94a3b8" }}>Memuat jadwal...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
          {DAYS.map((day) => {
            const daySchedules = schedules.filter((s) => s.dayOfWeek === day);

            return (
              <div key={day} className="glass-panel" style={{ borderTop: "3px solid #60a5fa" }}>
                <h3 style={{ margin: "0 0 12px 0", borderBottom: "1px solid var(--glass-border)", paddingBottom: "8px" }}>
                  📌 {day}
                </h3>

                {daySchedules.length === 0 ? (
                  <p style={{ color: "#94a3b8", fontSize: "13px" }}>Tidak ada pelajaran.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {daySchedules.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: "rgba(255,255,255,0.05)",
                          padding: "10px 12px",
                          borderRadius: "6px",
                          display: "flex",
                          justify: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <strong style={{ display: "block", fontSize: "14px" }}>{item.subject?.name}</strong>
                          <span style={{ fontSize: "11px", color: "#94a3b8" }}>{item.subject?.semester?.name}</span>
                        </div>

                        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                          <Link href={`/subject/${item.subjectId}`} style={{ textDecoration: "none" }}>
                            <button
                              className="btn"
                              style={{ padding: "4px 8px", fontSize: "11px", width: "auto", backgroundColor: "#3b82f6" }}
                            >
                              Buka
                            </button>
                          </Link>
                          <button
                            onClick={() => handleDeleteSchedule(item.id)}
                            style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: "14px" }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
