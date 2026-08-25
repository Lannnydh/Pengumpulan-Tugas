import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import NotesClient from "./NotesClient";

export default async function NotesPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = readDb();

  const tasks = db.tasks.filter((t) => t.userId === session.userId);
  const semesters = db.semesters.filter((s) => s.userId === session.userId);
  const subjects = db.subjects
    .filter((sub) => {
      const sem = semesters.find((s) => s.id === sub.semesterId);
      return !!sem;
    })
    .map((sub) => {
      const sem = semesters.find((s) => s.id === sub.semesterId);
      return { ...sub, semesterName: sem?.name || "" };
    });
  const files = db.files.filter((f) => f.uploaderId === session.userId && !f.isDeleted);

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <NotesClient
        initialTasks={tasks}
        initialSubjects={subjects}
        initialFiles={files}
      />
    </main>
  );
}
