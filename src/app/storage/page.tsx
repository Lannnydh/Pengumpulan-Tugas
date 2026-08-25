import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import StorageClient from "./StorageClient";
import Navbar from "../components/Navbar";

export default async function StoragePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <StorageClient />
    </main>
  );
}
