import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { redirect } from "next/navigation";
import TasksClient from "./TasksClient";
import Navbar from "../components/Navbar";

export default async function TasksPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = readDb();
  
  const subjects = db.subjects.filter((sub) => {
    const sem = db.semesters.find((s) => s.id === sub.semesterId);
    return sem && sem.userId === session.userId;
  }).map((sub) => {
    const sem = db.semesters.find((s) => s.id === sub.semesterId);
    return { ...sub, semesterName: sem?.name || "" };
  });

  const files = db.files.filter((f) => f.uploaderId === session.userId && !f.isDeleted);

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <TasksClient initialSubjects={subjects} initialFiles={files} />
    </main>
  );
}
