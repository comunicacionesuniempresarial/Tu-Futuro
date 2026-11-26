import crypto from "crypto";
import { auth } from "@/lib/auth";
import { getActiveAdminRole, type AdminRole } from "@/lib/supabase";

export async function getAdminRole(): Promise<AdminRole | null> {
  const session = await auth();
  const user = session?.user as { id?: string; email?: string; role?: string } | undefined;
  if (!user?.id) return null;
  // Legacy environment accounts use their email as the JWT subject.
  if (user.id === user.email) return user.role === "super_admin" ? "super_admin" : null;
  return getActiveAdminRole(user.id).catch(() => null);
}

export function hashAdminPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { password_salt: salt, password_hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}
