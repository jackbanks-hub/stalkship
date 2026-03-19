import { NextResponse } from "next/server";
import { findUserByIdentifier } from "@/lib/temp-auth";

export async function POST(req: Request) {
  const { identifier, password } = await req.json();

  const user = findUserByIdentifier(String(identifier ?? ""));
  if (!user || user.password !== String(password ?? "")) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const res = NextResponse.json({
    ok: true,
    user: { username: user.username, email: user.email },
  });

  // Used by middleware to guard dashboard route.
  res.cookies.set("stalkship_session", user.username, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  // Readable on client for temporary usage limit logic.
  res.cookies.set("stalkship_user", user.username, {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
  });

  return res;
}
