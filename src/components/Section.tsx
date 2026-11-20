import { Reveal } from "./Reveal";

interface SectionProps {
  id?: string;
  tone?: "ivory" | "champagne";
  children: React.ReactNode;
  className?: string;
  /** Decoraciones absolutas (fuera del contenido animado para no romper el blend). */
  decor?: React.ReactNode;
}

export function Section({ id, tone = "ivory", children, className = "", decor }: SectionProps) {
  return (
    <section
      id={id}
      className={`relative overflow-hidden ${tone === "champagne" ? "bg-champagne" : "bg-ivory"} px-6 py-24 md:py-32`}
    >
      {decor}
      <div className={`relative z-10 mx-auto max-w-5xl ${className}`}>{children}</div>
    </section>
  );
}

interface HeadingProps {
  eyebrow: string;
  title: string;
  intro?: string;
}

export function SectionHeading({ eyebrow, title, intro }: HeadingProps) {
  return (
    <Reveal className="mx-auto mb-14 max-w-2xl text-center md:mb-20">
      <p className="eyebrow mb-5">{eyebrow}</p>
      <h2 className="font-display text-4xl font-light italic leading-tight tracking-wide text-coffee md:text-6xl">
        {title}
      </h2>
      <div className="mx-auto mt-8 h-px w-16 bg-sand" />
      {intro ? (
        <p className="mt-8 text-[0.95rem] font-light leading-relaxed text-coffee/80">{intro}</p>
      ) : null}
    </Reveal>
  );
}
