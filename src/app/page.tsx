import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import DashboardClient from "./DashboardClient";
import Navbar from "./components/Navbar";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await getSession();
  
  if (!session) {
    redirect("/login");
  }

  const db = readDb();
  
  // Semesters for user
  const semesters = db.semesters
    .filter((s) => s.userId === session.userId)
    .map((s) => ({
      ...s,
      subjects: db.subjects.filter((sub) => sub.semesterId === s.id),
    }));

  // Schedules for user
  const schedules = db.schedules
    .filter((s) => s.userId === session.userId)
    .map((s) => {
      const subject = db.subjects.find((sub) => sub.id === s.subjectId);
      const semester = subject ? db.semesters.find((sem) => sem.id === subject.semesterId) : null;
      return {
        ...s,
        subject: subject ? { ...subject, semester } : null,
      };
    });

  // Tasks for user
  const todayStr = new Date().toISOString().split("T")[0];
  const pendingTasks = db.tasks.filter((t) => t.userId === session.userId && t.status === "PENDING");

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <DashboardClient
        initialSemesters={semesters}
        initialSchedules={schedules}
        pendingTasksCount={pendingTasks.length}
      />
    </main>
  );
}
