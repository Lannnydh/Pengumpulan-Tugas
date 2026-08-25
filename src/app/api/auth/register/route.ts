import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import bcrypt from "bcryptjs";
import { setSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Username dan password harus diisi" }, { status: 400 });
    }

    const db = readDb();
    const existingUser = db.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );

    if (existingUser) {
      return NextResponse.json({ error: "Username sudah digunakan" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: crypto.randomUUID(),
      username,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    writeDb(db);

    await setSession(newUser.id, newUser.username);

    return NextResponse.json({
      message: "Registrasi berhasil",
      user: { id: newUser.id, username: newUser.username },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server" }, { status: 500 });
  }
}
