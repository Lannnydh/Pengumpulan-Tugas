import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { redirect } from "next/navigation";
import SubjectClient from "./SubjectClient";
import Navbar from "@/app/components/Navbar";

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const db = readDb();

  const subject = db.subjects.find((s) => s.id === id);
  if (!subject) return <div style={{ padding: 24 }}>Mata Pelajaran tidak ditemukan</div>;

  const semester = db.semesters.find((sem) => sem.id === subject.semesterId);
  if (!semester || semester.userId !== session.userId) return <div style={{ padding: 24 }}>Akses ditolak</div>;

  const files = db.files.filter(
    (f) => f.subjectId === id && !f.isDeleted && f.uploaderId === session.userId
  );
  const links = db.links.filter((l) => l.subjectId === id);

  const subjectData = {
    ...subject,
    semester,
    files,
    links,
  };

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ margin: 0 }}>📚 {semester.name} - {subject.name}</h2>
      </div>

      <SubjectClient initialSubject={subjectData} />
    </main>
  );
}
