import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import RecycleBinClient from "./RecycleBinClient";
import Navbar from "../components/Navbar";

export default async function RecycleBinPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main style={{ padding: "24px", maxWidth: "950px", margin: "0 auto" }}>
      <Navbar username={session.username} />
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ margin: "0 0 4px 0" }}>🗑️ Tong Sampah</h2>
        <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>
          File yang ada di sini akan terhapus permanen jika sudah melewati 30 hari.
        </p>
      </div>

      <RecycleBinClient />
    </main>
  );
}
