import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";

// GET: List all sessions for current user
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const userSessions = db.sessions.filter((s) => s.userId === session.userId);

  return NextResponse.json(userSessions);
}

// DELETE: Logout from other devices (delete other sessions)
export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const targetSessionId = searchParams.get("id");
    const logoutAll = searchParams.get("all");

    const db = readDb();

    if (logoutAll === "true") {
      // Keep only current session
      db.sessions = db.sessions.filter(
        (s) => !(s.userId === session.userId && s.token !== session.token)
      );

      db.activityLogs.push({
        id: Date.now().toString() + "-logout-all",
        userId: session.userId,
        action: "LOGOUT_ALL_DEVICES",
        details: "Logout dari semua perangkat lain",
        timestamp: new Date().toISOString(),
      });
    } else if (targetSessionId) {
      const idx = db.sessions.findIndex(
        (s) => s.id === targetSessionId && s.userId === session.userId
      );
      if (idx !== -1) {
        db.sessions.splice(idx, 1);
      }

      db.activityLogs.push({
        id: Date.now().toString() + "-logout",
        userId: session.userId,
        action: "LOGOUT_DEVICE",
        details: `Logout dari perangkat sesi #${targetSessionId}`,
        timestamp: new Date().toISOString(),
      });
    }

    writeDb(db);

    return NextResponse.json({ message: "Berhasil logout dari perangkat" });
  } catch (error) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
