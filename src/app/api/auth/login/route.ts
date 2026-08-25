import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import bcrypt from "bcryptjs";
import { setSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Username dan password harus diisi" }, { status: 400 });
    }

    const db = readDb();
    const user = db.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
      return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
    }

    await setSession(user.id, user.username);

    // Record session device
    const userAgent = request.headers.get("user-agent") || "Unknown";
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";

    const sessionEntry = {
      id: Date.now().toString(),
      userId: user.id,
      token: Date.now().toString(),
      deviceName: userAgent.substring(0, 80),
      ipAddress: ip,
      lastActive: new Date().toISOString(),
    };
    db.sessions.push(sessionEntry);

    // Activity log
    db.activityLogs.push({
      id: Date.now().toString() + "-login",
      userId: user.id,
      action: "LOGIN",
      details: `Login dari perangkat: ${userAgent.substring(0, 60)}`,
      timestamp: new Date().toISOString(),
    });

    writeDb(db);

    return NextResponse.json({
      message: "Login berhasil",
      user: { id: user.id, username: user.username },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server" }, { status: 500 });
  }
}
