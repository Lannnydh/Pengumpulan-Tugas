"use client";

import { useState, useEffect } from "react";
import PreSubmissionModal from "../components/PreSubmissionModal";
import BottomNav from "../components/BottomNav";

export default function TasksClient({ initialSubjects, initialFiles }: { initialSubjects: any[]; initialFiles: any[] }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"PENDING" | "COMPLETED">("PENDING");
  const [loading, setLoading] = useState(true);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [subjectId, setSubjectId] = useState(initialSubjects[0]?.id || "");
  const [teacherName, setTeacherName] = useState("");
  const [groupMembersStr, setGroupMembersStr] = useState("");
  const [requiredCount, setRequiredCount] = useState<number>(1);

  // Task Package Checklist State
  const [newChecklistText, setNewChecklistText] = useState<{ [taskId: string]: string }>({});

  // Link Form State for Tasks
  const [activeLinkTaskId, setActiveLinkTaskId] = useState<string | null>(null);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  // Pre-submission Modal State
  const [checkingTask, setCheckingTask] = useState<any | null>(null);

  const fetchTasksAndLinks = async () => {
    setLoading(true);
    const [taskRes, linkRes] = await Promise.all([
      fetch("/api/tasks"),
      fetch("/api/links"),
    ]);

    if (taskRes.ok) {
      const data = await taskRes.json();
      setTasks(data);
    }
    if (linkRes.ok) {
      const linkData = await linkRes.json();
      setLinks(linkData);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTasksAndLinks();
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate || !subjectId) return;

    const groupMembers = groupMembersStr.split(",").map((m) => m.trim()).filter(Boolean);

    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        dueDate,
        priority,
        subjectId,
        teacherName,
        groupMembers,
        requiredFileTypes: Array(requiredCount).fill("FILE"),
      }),
    });

    if (res.ok) {
      setTitle("");
      setDescription("");
      setDueDate("");
      setTeacherName("");
      setGroupMembersStr("");
      setShowAddForm(false);
      fetchTasksAndLinks();
    }
  };

  const handleAddChecklist = async (taskId: string) => {
    const text = newChecklistText[taskId];
    if (!text || !text.trim()) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const currentChecklists = task.checklists || [];
    const newChecklist = { id: Date.now().toString(), text, completed: false };
    const updatedChecklists = [...currentChecklists, newChecklist];

    // Calculate progress %
    const completedCount = updatedChecklists.filter((c: any) => c.completed).length;
    const progressPercent = Math.round((completedCount / updatedChecklists.length) * 100);

    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checklists: updatedChecklists, progressPercent }),
    });

    if (res.ok) {
      setNewChecklistText({ ...newChecklistText, [taskId]: "" });
      fetchTasksAndLinks();
    }
  };

  const handleToggleChecklist = async (taskId: string, checklistId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const updatedChecklists = (task.checklists || []).map((c: any) => {
      if (c.id === checklistId) {
        return { ...c, completed: !c.completed };
      }
      return c;
    });

    const completedCount = updatedChecklists.filter((c: any) => c.completed).length;
    const progressPercent = updatedChecklists.length > 0 ? Math.round((completedCount / updatedChecklists.length) * 100) : 0;

    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checklists: updatedChecklists, progressPercent }),
    });

    if (res.ok) {
      fetchTasksAndLinks();
    }
  };

  const handleAddLinkToTask = async (e: React.FormEvent, taskId: string, taskSubjectId: string) => {
    e.preventDefault();
    if (!linkTitle || !linkUrl) return;

    let formattedUrl = linkUrl;
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = "https://" + formattedUrl;
    }

    const res = await fetch("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: linkTitle, url: formattedUrl, subjectId: taskSubjectId, taskId }),
    });

    if (res.ok) {
      const data = await res.json();
      setLinks([...links, data]);
      setLinkTitle("");
      setLinkUrl("");
      setActiveLinkTaskId(null);
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    if (!confirm("Hapus link ini dari tugas?")) return;
    const res = await fetch(`/api/links/${linkId}`, { method: "DELETE" });
    if (res.ok) {
      setLinks(links.filter((l) => l.id !== linkId));
    }
  };

  const handleToggleTaskStatus = async (taskId: string, currentStatus: string) => {
    const newStatus = currentStatus === "PENDING" ? "COMPLETED" : "PENDING";
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });

    if (res.ok) {
      fetchTasksAndLinks();
    }
  };

  const handleTogglePin = async (taskId: string, currentPinned: boolean) => {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !currentPinned }),
    });

    if (res.ok) {
      setTasks(tasks.map((t) => (t.id === taskId ? { ...t, isPinned: !currentPinned } : t)));
    }
  };

  const handleEditDeadline = async (taskId: string, currentDueDate: string) => {
    const newDate = prompt("Ubah tanggal deadline (YYYY-MM-DD):", currentDueDate);
    if (!newDate || newDate === currentDueDate) return;

    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueDate: newDate }),
    });

    if (res.ok) {
      fetchTasksAndLinks();
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm("Hapus paket tugas ini?")) return;
    const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    if (res.ok) {
      setTasks(tasks.filter((t) => t.id !== taskId));
    }
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "YOUTUBE": return "📺 YouTube";
      case "DRIVE": return "📁 Google Drive";
      case "DOCS": return "📄 Google Docs";
      case "CLASSROOM": return "🏫 Classroom";
      default: return "🌐 Website";
    }
  };

  const pendingTasks = tasks.filter((t) => t.status === "PENDING");
  const completedTasks = tasks.filter((t) => t.status === "COMPLETED");

  const sortedPendingTasks = [...pendingTasks].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return a.dueDate.localeCompare(b.dueDate);
  });

  const displayedTasks = activeTab === "PENDING" ? sortedPendingTasks : completedTasks;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h2 style={{ margin: 0 }}>📦 Task Package Engine</h2>
          <p style={{ margin: "4px 0 0 0", color: "#94a3b8", fontSize: "14px" }}>
            Satu tugas = Wadah Terpadu (Progress %, Checklist, File, Anggota Kelompok, Catatan & Link).
          </p>
        </div>
        <button className="btn" style={{ width: "auto" }} onClick={() => setShowAddForm(!showAddForm)}>
          {showAddForm ? "✕ Batal" : "+ Buat Task Package Baru"}
        </button>
      </div>

      {/* Form Tambah Tugas */}
      {showAddForm && (
        <div className="glass-panel" style={{ marginBottom: "24px", borderLeft: "4px solid #60a5fa" }}>
          <h3 style={{ marginTop: 0 }}>Buat Task Package Baru</h3>
          <form onSubmit={handleAddTask}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Nama Tugas / Wadah *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Misal: 📦 Konfigurasi Router Mikrotik"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Mata Pelajaran *</label>
                <select
                  className="input-field"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  required
                >
                  {initialSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.semesterName} - {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Tanggal Deadline *</label>
                <input
                  type="date"
                  className="input-field"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Prioritas *</label>
                <select
                  className="input-field"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                >
                  <option value="LOW">🔹 Rendah</option>
                  <option value="MEDIUM">⚡ Sedang</option>
                  <option value="HIGH">🚨 Penting (Tinggi)</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Nama Guru / Pengajar</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Misal: Pak Budi"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Anggota Kelompok (pisahkan koma)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Misal: Maulana, Rian, Budi"
                  value={groupMembersStr}
                  onChange={(e) => setGroupMembersStr(e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Deskripsi / Catatan Khusus Guru</label>
              <textarea
                className="input-field"
                rows={2}
                placeholder="Misal: Pak Budi minta sertakan screenshot hasil winbox..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ marginBottom: 0 }}
              />
            </div>

            <button type="submit" className="btn" style={{ width: "auto" }}>
              Simpan Task Package
            </button>
          </form>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: "12px", borderBottom: "1px solid var(--glass-border)", paddingBottom: "12px", marginBottom: "20px" }}>
        <button
          onClick={() => setActiveTab("PENDING")}
          style={{
            background: activeTab === "PENDING" ? "var(--primary-color)" : "transparent",
            color: "white",
            border: "1px solid var(--glass-border)",
            padding: "8px 16px",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          ⏳ Task Belum Selesai ({pendingTasks.length})
        </button>
        <button
          onClick={() => setActiveTab("COMPLETED")}
          style={{
            background: activeTab === "COMPLETED" ? "var(--success-color)" : "transparent",
            color: "white",
            border: "1px solid var(--glass-border)",
            padding: "8px 16px",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          ✅ Riwayat Selesai ({completedTasks.length})
        </button>
      </div>

      {/* List Tasks as Task Packages */}
      {loading ? (
        <div style={{ color: "#94a3b8" }}>Memuat Task Package Engine...</div>
      ) : displayedTasks.length === 0 ? (
        <div className="glass-panel" style={{ color: "#94a3b8", textAlign: "center", padding: "40px" }}>
          {activeTab === "PENDING"
            ? "Hore! Tidak ada paket tugas yang tertunda saat ini. 🥳"
            : "Belum ada paket tugas yang dikumpulkan."}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {displayedTasks.map((task) => {
            const subjectFiles = initialFiles.filter((f) => f.subjectId === task.subjectId);
            const taskLinks = links.filter((l) => l.taskId === task.id);
            const checklists = task.checklists || [];
            const completedChecklists = checklists.filter((c: any) => c.completed).length;
            const progress = checklists.length > 0 ? Math.round((completedChecklists / checklists.length) * 100) : task.status === "COMPLETED" ? 100 : 0;

            return (
              <div
                key={task.id}
                className="glass-panel"
                style={{
                  padding: "20px",
                  borderLeft: task.isPinned
                    ? "4px solid #3b82f6"
                    : task.isOverdue
                    ? "4px solid #ef4444"
                    : task.isDueToday
                    ? "4px solid #f97316"
                    : "4px solid var(--glass-border)",
                  backgroundColor: task.isPinned ? "rgba(59, 130, 246, 0.08)" : undefined,
                }}
              >
                {/* Header Package */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: 1 }}>
                    <input
                      type="checkbox"
                      checked={task.status === "COMPLETED"}
                      onChange={() => handleToggleTaskStatus(task.id, task.status)}
                      style={{ marginTop: "6px", width: "20px", height: "20px", cursor: "pointer" }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: "18px", textDecoration: task.status === "COMPLETED" ? "line-through" : "none" }}>
                          📦 {task.title}
                        </h3>
                        {task.isPinned && (
                          <span style={{ fontSize: "10px", background: "rgba(59, 130, 246, 0.3)", color: "#60a5fa", padding: "1px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                            📌 PINNED
                          </span>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: "12px", marginTop: "6px" }}>
                        <span style={{ background: "rgba(255,255,255,0.1)", padding: "2px 8px", borderRadius: "4px" }}>
                          📚 {task.subject?.semester?.name} / {task.subject?.name} {task.teacherName ? `(Guru: ${task.teacherName})` : ""}
                        </span>

                        <span
                          onClick={() => handleEditDeadline(task.id, task.dueDate)}
                          title="Klik untuk ubah deadline"
                          style={{
                            background: task.isOverdue ? "rgba(239, 68, 68, 0.3)" : task.isDueToday ? "rgba(249, 115, 22, 0.3)" : "rgba(255,255,255,0.08)",
                            color: task.isOverdue ? "#f87171" : task.isDueToday ? "#fb923c" : "#94a3b8",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            cursor: "pointer",
                          }}
                        >
                          ⏰ Deadline: {task.dueDate} {task.isOverdue ? "⚠️ OVERDUE" : ""} ✏️
                        </span>

                        {task.groupMembers && task.groupMembers.length > 0 && (
                          <span style={{ background: "rgba(16, 185, 129, 0.15)", color: "#10b981", padding: "2px 8px", borderRadius: "4px" }}>
                            👥 Kelompok: {task.groupMembers.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <button
                      onClick={() => handleTogglePin(task.id, !!task.isPinned)}
                      style={{ background: task.isPinned ? "rgba(59, 130, 246, 0.3)" : "none", border: "1px solid var(--glass-border)", color: task.isPinned ? "#60a5fa" : "#94a3b8", padding: "4px 8px", borderRadius: "4px", fontSize: "12px", cursor: "pointer" }}
                    >
                      {task.isPinned ? "📌 Pinned" : "📌 Pin"}
                    </button>

                    {task.status === "PENDING" && (
                      <button
                        className="btn"
                        onClick={() => setCheckingTask(task)}
                        style={{ padding: "6px 12px", fontSize: "12px", width: "auto", backgroundColor: "#3b82f6" }}
                      >
                        🚀 Siap Dikumpulkan
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      style={{ background: "none", border: "none", color: "var(--danger-color)", cursor: "pointer", fontSize: "16px" }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Progress Bar Container */}
                <div style={{ marginTop: "14px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px", color: "#94a3b8" }}>
                    <span>📊 Progress Pengerjaan</span>
                    <strong style={{ color: "#60a5fa" }}>{progress}% ({completedChecklists}/{checklists.length} Checklist Selesai)</strong>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: "6px", height: "8px", overflow: "hidden" }}>
                    <div style={{ width: `${progress}%`, backgroundColor: progress === 100 ? "#10b981" : "#3b82f6", height: "100%", transition: "width 0.3s" }} />
                  </div>
                </div>

                {/* Body Wadah Task Package */}
                <div style={{ background: "rgba(15, 23, 42, 0.5)", padding: "14px", borderRadius: "8px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  
                  {/* Kiri: Interactive Checklist */}
                  <div>
                    <h4 style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#60a5fa" }}>✅ Checklist Pengerjaan</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
                      {checklists.map((c: any) => (
                        <label key={c.id} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                          <input
                            type="checkbox"
                            checked={c.completed}
                            onChange={() => handleToggleChecklist(task.id, c.id)}
                          />
                          <span style={{ textDecoration: c.completed ? "line-through" : "none", color: c.completed ? "#94a3b8" : "white" }}>
                            {c.text}
                          </span>
                        </label>
                      ))}
                    </div>

                    <div style={{ display: "flex", gap: "6px" }}>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="+ Tambah sub-tugas/checklist..."
                        value={newChecklistText[task.id] || ""}
                        onChange={(e) => setNewChecklistText({ ...newChecklistText, [task.id]: e.target.value })}
                        style={{ marginBottom: 0, padding: "4px 8px", fontSize: "12px" }}
                      />
                      <button
                        onClick={() => handleAddChecklist(task.id)}
                        className="btn"
                        style={{ width: "auto", padding: "4px 10px", fontSize: "12px" }}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Kanan: Link Collection */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <h4 style={{ margin: 0, fontSize: "13px", color: "#60a5fa" }}>🔗 Link & Referensi ({taskLinks.length})</h4>
                      <button
                        onClick={() => setActiveLinkTaskId(activeLinkTaskId === task.id ? null : task.id)}
                        style={{ background: "none", border: "none", color: "#60a5fa", fontSize: "11px", cursor: "pointer" }}
                      >
                        {activeLinkTaskId === task.id ? "✕ Batal" : "+ Link"}
                      </button>
                    </div>

                    {activeLinkTaskId === task.id && (
                      <form onSubmit={(e) => handleAddLinkToTask(e, task.id, task.subjectId)} style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "8px" }}>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="Judul (Drive/Docs/Classroom/YT)"
                          value={linkTitle}
                          onChange={(e) => setLinkTitle(e.target.value)}
                          required
                          style={{ marginBottom: 0, padding: "4px 8px", fontSize: "11px" }}
                        />
                        <input
                          type="text"
                          className="input-field"
                          placeholder="URL Link"
                          value={linkUrl}
                          onChange={(e) => setLinkUrl(e.target.value)}
                          required
                          style={{ marginBottom: 0, padding: "4px 8px", fontSize: "11px" }}
                        />
                        <button type="submit" className="btn" style={{ padding: "4px 8px", fontSize: "11px" }}>
                          Simpan Link
                        </button>
                      </form>
                    )}

                    {taskLinks.length === 0 ? (
                      <span style={{ fontSize: "11px", color: "#94a3b8" }}>Belum ada link tersimpan.</span>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                        {taskLinks.map((l) => (
                          <div key={l.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px" }}>
                            <span>{getCategoryIcon(l.category)} <a href={l.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa", textDecoration: "none" }}>{l.title}</a></span>
                            <button onClick={() => handleDeleteLink(l.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pre-submission Modal */}
      {checkingTask && (
        <PreSubmissionModal
          task={checkingTask}
          files={initialFiles.filter((f) => f.subjectId === checkingTask.subjectId)}
          onClose={() => setCheckingTask(null)}
          onComplete={() => {
            handleToggleTaskStatus(checkingTask.id, "PENDING");
            setCheckingTask(null);
          }}
        />
      )}

      <BottomNav />
    </div>
  );
}
