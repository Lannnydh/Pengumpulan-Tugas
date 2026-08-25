import { getSession } from "@/lib/auth";
import { readDb } from "@/lib/db";
import { redirect } from "next/navigation";
import SettingsClient from "./SettingsClient";
import Navbar from "../components/Navbar";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const db = readDb();
  const allFiles = db.files.filter((f) => f.uploaderId === session.userId && !f.isDeleted);

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <SettingsClient username={session.username} allFiles={allFiles} />
    </main>
  );
}
