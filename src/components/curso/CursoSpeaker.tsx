import { COURSE } from "@/lib/curso";

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#1F8580]">{title}</h3>
      <ul className="mt-3 space-y-3">
        {items.map((t) => (
          <li key={t} className="flex gap-3 text-[0.92rem] leading-relaxed text-[#1B2B5E]/85">
            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2BA6A0]" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CursoSpeaker() {
  const s = COURSE.speaker;
  const initials = s.name
    .split(" ")
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <section className="bg-[#F1F9F9] px-6 py-20 md:py-28" aria-label="Ponente">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.25em] text-[#1F8580]">Impartido por</p>
          <div className="mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#1B2B5E] text-2xl font-extrabold text-white">
            {initials}
          </div>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1B2B5E] md:text-4xl">{s.name}</h2>
          <p className="mt-2 inline-block rounded-full bg-white px-5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#1F8580] shadow-sm">
            {s.title}
          </p>
        </div>

        <div className="mt-12 grid gap-10 rounded-3xl bg-white p-7 shadow-sm md:grid-cols-3 md:gap-8 md:p-10">
          <Block title="Formación académica" items={s.education} />
          <Block title="Experiencia profesional" items={s.experience} />
          <Block title="Publicaciones" items={s.publications} />
        </div>
      </div>
    </section>
  );
}
