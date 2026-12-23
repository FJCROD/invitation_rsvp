"use client";

/**
 * Panel maestro de AsuFran (/asufran-admin): solo para Francisco.
 * Alta de negocios, lista, estado de renta (activo/gracia/suspendido/
 * cancelado) y vinculación del correo admin de cada negocio.
 * La seguridad real vive en Supabase: platform_admins + RPCs que
 * verifican is_platform_admin(). Sin estar en esa tabla no se ve nada.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { isValidBusinessSlug } from "@/lib/fiesco/types";

type Biz = {
  id: string;
  nombre: string;
  slug: string;
  whatsapp: string | null;
  direccion: string | null;
  estado_servicio: "activo" | "gracia" | "suspendido" | "cancelado";
  activo: boolean;
  fecha_proximo_pago: string | null;
  ultimo_pago_en: string | null;
  suspendido_desde: string | null;
  motivo_suspension: string | null;
  created_at: string;
  citas: number;
  barberos: number;
  servicios: number;
  admins: string | null;
};

const inputCls =
  "min-h-[48px] w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-neutral-950 focus:ring-2 focus:ring-[#C6A15B] sm:text-sm";
const labelCls =
  "mb-1.5 block text-xs font-semibold uppercase tracking-[0.14em] text-neutral-500";
const btnCls =
  "inline-flex min-h-[48px] items-center justify-center rounded-full bg-neutral-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40";
const btnGhost =
  "inline-flex min-h-[44px] items-center justify-center rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-950 disabled:cursor-not-allowed disabled:opacity-40";

const ESTADO_BADGE: Record<Biz["estado_servicio"], string> = {
  activo: "bg-emerald-100 text-emerald-800",
  gracia: "bg-amber-100 text-amber-800",
  suspendido: "bg-red-100 text-red-800",
  cancelado: "bg-neutral-200 text-neutral-600",
};

function slugify(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
}

export default function AsuFranAdmin() {
  const supabase = getSupabase();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isMaster, setIsMaster] = useState<boolean | null>(null);
  const [businesses, setBusinesses] = useState<Biz[]>([]);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [form, setForm] = useState({
    nombre: "",
    slug: "",
    whatsapp: "",
    direccion: "",
    frase: "",
    admin_email: "",
    estado: "activo",
    fecha_proximo_pago: "",
    con_base: true,
  });
  const [linkEmail, setLinkEmail] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    setUserEmail(user?.email ?? null);
    setUserId(user?.id ?? null);
    if (!user) {
      setIsMaster(null);
      return;
    }
    const { data: master } = await supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    setIsMaster(Boolean(master));
    if (master) {
      const { data, error } = await supabase.rpc("admin_list_businesses");
      if (error) setMsg({ ok: false, text: error.message });
      else setBusinesses((data ?? []) as Biz[]);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.nombre.toLowerCase().includes(q) ||
        b.slug.includes(q) ||
        (b.admins ?? "").toLowerCase().includes(q),
    );
  }, [businesses, search]);

  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, okText: string) {
    setBusy(true);
    setMsg(null);
    const { error } = await fn();
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error.message });
      return false;
    }
    setMsg({ ok: true, text: okText });
    await load();
    return true;
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-5 text-center text-white">
        <p className="max-w-md text-sm text-neutral-300">
          Falta configurar Supabase (NEXT_PUBLIC_SUPABASE_URL y
          NEXT_PUBLIC_SUPABASE_ANON_KEY) para usar el panel AsuFran.
        </p>
      </main>
    );
  }

  if (!userEmail) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-5 py-16 text-white">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.35em] text-[#C6A15B]">
          AsuFran Studio AI
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold">Panel de negocios</h1>
        <p className="mt-2 max-w-sm text-center text-sm text-neutral-400">
          Solo para ti: alta de barberías, estado de renta y administradores.
        </p>
        <form
          className="mt-8 w-full max-w-sm space-y-4 rounded-3xl bg-white p-6 text-neutral-900 shadow-xl"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMsg(null);
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            setBusy(false);
            if (error) setMsg({ ok: false, text: "Correo o contraseña incorrectos." });
            else await load();
          }}
        >
          <div>
            <label className={labelCls} htmlFor="a-email">Correo</label>
            <input id="a-email" type="email" required className={inputCls} value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div>
            <label className={labelCls} htmlFor="a-pass">Contraseña</label>
            <input id="a-pass" type="password" required className={inputCls} value={password}
              onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {msg && !msg.ok && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{msg.text}</p>
          )}
          <button className={`${btnCls} w-full`} disabled={busy}>
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </main>
    );
  }

  if (isMaster === false) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-5 py-16 text-center text-white">
        <h1 className="font-display text-4xl font-semibold">Este correo no es maestro</h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-300">
          Entraste como {userEmail}, pero ese usuario no está en{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5">platform_admins</code>.
          Corre esto una sola vez en el SQL Editor de Supabase y recarga:
        </p>
        <pre className="mt-5 max-w-full overflow-x-auto rounded-2xl bg-white/10 px-5 py-4 text-left text-xs leading-6 text-neutral-100">
{`insert into public.platform_admins (user_id)
select id from auth.users where email = '${userEmail}';`}
        </pre>
        <p className="mt-3 text-xs text-neutral-500">Tu ID de usuario: {userId}</p>
        <button
          className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-neutral-600 px-6 py-2.5 text-sm font-semibold transition hover:border-white"
          onClick={async () => { await supabase.auth.signOut(); await load(); }}
        >
          Salir
        </button>
      </main>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <main className="min-h-screen bg-neutral-50 font-body text-neutral-900">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/95 text-white backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div>
            <p className="font-display text-2xl font-semibold leading-none">AsuFran</p>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.25em] text-[#C6A15B]">
              Panel de negocios
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm text-neutral-300">
            <span className="hidden sm:inline">{userEmail}</span>
            <button
              className="inline-flex min-h-[44px] items-center rounded-full border border-neutral-600 px-4 py-2 font-semibold text-white transition hover:border-white"
              onClick={async () => { await supabase.auth.signOut(); setBusinesses([]); await load(); }}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        {msg && (
          <p role="status" className={`rounded-2xl px-5 py-4 text-sm font-medium ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
            {msg.text}
          </p>
        )}

        {/* Alta de negocio */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="font-display text-3xl font-semibold">Dar de alta un negocio</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Crea su página en <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-semibold">/slug</code> y
            su panel en <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-semibold">/slug/admin</code>.
            El correo del negocio debe existir antes en Supabase Auth para vincularlo;
            si no, créalo ahí y vincúlalo abajo en su tarjeta.
          </p>
          <form
            className="mt-6 grid gap-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!isValidBusinessSlug(form.slug)) {
                setMsg({ ok: false, text: "Slug no válido o reservado: minúsculas, números y guiones." });
                return;
              }
              const ok = await run(
                async () => {
                  const { data, error } = await supabase.rpc("admin_create_business", {
                    p_nombre: form.nombre.trim(),
                    p_slug: form.slug.trim(),
                    p_whatsapp: form.whatsapp.trim() || null,
                    p_direccion: form.direccion.trim() || null,
                    p_frase: form.frase.trim() || null,
                    p_admin_email: form.admin_email.trim() || null,
                    p_estado: form.estado,
                    p_fecha_proximo_pago: form.fecha_proximo_pago || null,
                    p_con_base: form.con_base,
                  });
                  if (!error && data?.[0] && form.admin_email.trim() && !data[0].admin_vinculado) {
                    return { error: { message: `Negocio creado, pero ${form.admin_email} aún no existe en Supabase Auth: créalo en Authentication > Users y vincúlalo en su tarjeta.` } };
                  }
                  return { error };
                },
                `Negocio creado: ${origin}/${form.slug} · panel ${origin}/${form.slug}/admin`,
              );
              if (ok) setForm({ nombre: "", slug: "", whatsapp: "", direccion: "", frase: "", admin_email: "", estado: "activo", fecha_proximo_pago: "", con_base: true });
            }}
          >
            <div>
              <label className={labelCls} htmlFor="n-nombre">Nombre del negocio</label>
              <input id="n-nombre" required className={inputCls} value={form.nombre}
                placeholder="Fiesco Studio"
                onChange={(e) => setForm({ ...form, nombre: e.target.value, slug: slugify(e.target.value) })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="n-slug">Slug (dirección)</label>
              <input id="n-slug" required className={inputCls} value={form.slug}
                placeholder="fiesco-studio"
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} />
              <p className="mt-1 text-xs text-neutral-400">{origin}/{form.slug || "slug"}</p>
            </div>
            <div>
              <label className={labelCls} htmlFor="n-wa">WhatsApp del negocio</label>
              <input id="n-wa" className={inputCls} value={form.whatsapp} placeholder="55 1234 5678"
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="n-admin">Correo admin del negocio</label>
              <input id="n-admin" type="email" className={inputCls} value={form.admin_email}
                placeholder="dueno@barberia.com"
                onChange={(e) => setForm({ ...form, admin_email: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="n-dir">Dirección</label>
              <input id="n-dir" className={inputCls} value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="n-frase">Frase de portada</label>
              <input id="n-frase" className={inputCls} value={form.frase}
                placeholder="Cortes · Barba · Experiencia"
                onChange={(e) => setForm({ ...form, frase: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="n-estado">Estado inicial</label>
              <select id="n-estado" className={inputCls} value={form.estado}
                onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                <option value="activo">Activo</option>
                <option value="gracia">En gracia (piloto / por pagar)</option>
                <option value="suspendido">Suspendido</option>
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="n-pago">Fecha próximo pago</label>
              <input id="n-pago" type="date" className={inputCls} value={form.fecha_proximo_pago}
                onChange={(e) => setForm({ ...form, fecha_proximo_pago: e.target.value })} />
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-neutral-700 sm:col-span-2">
              <input type="checkbox" className="h-5 w-5 accent-neutral-950" checked={form.con_base}
                onChange={(e) => setForm({ ...form, con_base: e.target.checked })} />
              Crear base editable: horario Lun–Sáb 10:00–20:00, servicio “Corte” y “Barbero 1”
            </label>
            <div className="sm:col-span-2">
              <button className={btnCls} disabled={busy}>
                {busy ? "Creando…" : "Crear negocio"}
              </button>
            </div>
          </form>
        </section>

        {/* Lista */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-3xl font-semibold">
              Negocios ({businesses.length})
            </h2>
            <input className={`${inputCls} max-w-xs`} placeholder="Buscar nombre, slug o correo…"
              value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Buscar negocios" />
          </div>

          <div className="mt-6 space-y-4">
            {filtered.map((b) => (
              <article key={b.id} className="rounded-3xl border border-neutral-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-semibold">{b.nombre}</h3>
                    <p className="mt-0.5 text-sm text-neutral-500">
                      /{b.slug} · {b.citas} citas · {b.barberos} barberos · {b.servicios} servicios
                    </p>
                    <p className="text-sm text-neutral-500">
                      Admin: {b.admins ?? "sin vincular"}
                      {b.fecha_proximo_pago ? ` · próximo pago ${b.fecha_proximo_pago}` : ""}
                      {b.ultimo_pago_en ? ` · último pago ${b.ultimo_pago_en.slice(0, 10)}` : ""}
                    </p>
                    {b.estado_servicio === "suspendido" && b.motivo_suspension && (
                      <p className="text-sm text-red-600">Motivo interno: {b.motivo_suspension}</p>
                    )}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${ESTADO_BADGE[b.estado_servicio]}`}>
                    {b.estado_servicio}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a className={btnGhost} href={`/${b.slug}`} target="_blank" rel="noreferrer">Ver página</a>
                  <a className={btnGhost} href={`/${b.slug}/admin`} target="_blank" rel="noreferrer">Panel del negocio</a>
                  <button className={btnGhost} disabled={busy}
                    onClick={() => void navigator.clipboard?.writeText(`${origin}/${b.slug}`)}>
                    Copiar liga
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Renta:</span>
                  {(["activo", "gracia", "suspendido", "cancelado"] as const).map((estado) => (
                    <button key={estado} className={btnGhost} disabled={busy || b.estado_servicio === estado}
                      onClick={() =>
                        void run(
                          async () => supabase.rpc("admin_set_business_state", {
                            p_business_id: b.id,
                            p_estado: estado,
                            p_fecha_proximo_pago: null,
                            p_motivo: estado === "suspendido" ? "Pago no reflejado" : null,
                            p_registrar_pago: estado === "activo" && b.estado_servicio !== "activo",
                          }),
                          `${b.nombre} ahora está: ${estado}.`,
                        )
                      }>
                      {estado}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-neutral-100 pt-4">
                  <div className="min-w-[240px] flex-1">
                    <label className={labelCls} htmlFor={`link-${b.id}`}>Vincular correo admin</label>
                    <input id={`link-${b.id}`} type="email" className={inputCls}
                      placeholder="dueno@barberia.com"
                      value={linkEmail[b.id] ?? ""}
                      onChange={(e) => setLinkEmail({ ...linkEmail, [b.id]: e.target.value })} />
                  </div>
                  <button className={btnGhost} disabled={busy || !(linkEmail[b.id] ?? "").trim()}
                    onClick={() =>
                      void run(
                        async () => supabase.rpc("admin_link_business_admin", {
                          p_business_id: b.id,
                          p_email: (linkEmail[b.id] ?? "").trim(),
                        }),
                        `Admin vinculado a ${b.nombre}.`,
                      )
                    }>
                    Vincular
                  </button>
                </div>
              </article>
            ))}
            {filtered.length === 0 && (
              <p className="rounded-2xl border border-dashed border-neutral-300 px-5 py-8 text-center text-sm text-neutral-500">
                Todavía no hay negocios que coincidan. Da de alta el primero arriba.
              </p>
            )}
          </div>
        </section>

        <p className="pb-4 text-center text-xs text-neutral-400">
          Desarrollado por AsuFran Studio AI · Panel maestro
        </p>
      </div>
    </main>
  );
}
