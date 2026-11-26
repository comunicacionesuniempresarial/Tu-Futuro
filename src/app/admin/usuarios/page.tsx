"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = { id: string; email: string; nombre: string; role: "super_admin" | "advisor"; activo: boolean; created_at: string };

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ nombre: "", email: "", password: "", role: "advisor" as User["role"] });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [canManage, setCanManage] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/admin/users", { signal: controller.signal });
        if (response.status === 401) {
          router.replace("/admin/login?callbackUrl=%2Fadmin%2Fusuarios");
          return;
        }
        if (!response.ok) throw new Error((await response.json()).error);
        const { users } = await response.json();
        setUsers(users);
        setCanManage(true);
      } catch (error) {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "No se pudieron cargar los usuarios.");
        }
      }
    })();
    return () => controller.abort();
  }, [router]);

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo crear el usuario.");
      setUsers((current) => [data.user, ...current]);
      setForm({ nombre: "", email: "", password: "", role: "advisor" });
      setMessage("Usuario creado correctamente.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear el usuario.");
    } finally {
      setPending(false);
    }
  };

  const toggle = async (user: User) => {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: user.id, activo: !user.activo }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar el usuario.");
      setUsers((current) => current.map((entry) => entry.id === user.id ? data.user : entry));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el usuario.");
    } finally {
      setPending(false);
    }
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <div><h1 className="font-display text-3xl font-bold text-slate-900">Usuarios del panel</h1><p className="mt-1 text-sm text-slate-500">Gestiona accesos y roles de admisiones.</p></div>
    {message && <p role="status" className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">{message}</p>}
    {canManage && <form onSubmit={create} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
      <input required placeholder="Nombre" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm" />
      <input required type="email" placeholder="Correo" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm" />
      <input required minLength={10} type="password" placeholder="Contraseña (10+ caracteres)" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="rounded-xl border border-slate-200 p-3 text-sm" />
      <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value as User["role"] })} className="rounded-xl border border-slate-200 p-3 text-sm"><option value="advisor">Asesor — consulta, edición y exportación</option><option value="super_admin">Super admin</option></select>
      <button disabled={pending} className="rounded-xl bg-[#22D3EE] px-4 py-3 text-sm font-bold text-white hover:bg-[#06b6d4] disabled:opacity-60">Crear usuario</button>
    </form>}
    {canManage && <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-4">Usuario</th><th className="p-4">Rol</th><th className="p-4">Estado</th><th className="p-4">Acción</th></tr></thead><tbody>{users.map(user => <tr key={user.id} className="border-t border-slate-100"><td className="p-4"><div className="font-semibold text-slate-900">{user.nombre}</div><div className="text-slate-500">{user.email}</div></td><td className="p-4">{user.role === "super_admin" ? "Super admin" : "Asesor"}</td><td className="p-4">{user.activo ? "Activo" : "Desactivado"}</td><td className="p-4"><button disabled={pending} onClick={() => void toggle(user)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:border-[#22D3EE] disabled:opacity-60">{user.activo ? "Desactivar" : "Activar"}</button></td></tr>)}</tbody></table></div>}
  </div>;
}
