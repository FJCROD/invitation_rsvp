import {
  Cake,
  Camera,
  Car,
  Church,
  GlassWater,
  Heart,
  Moon,
  Music,
  Sparkles,
  Sun,
  Users,
  Utensils,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import type { ItineraryItem } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  church: Church,
  car: Car,
  camera: Camera,
  wine: Wine,
  glass: GlassWater,
  utensils: Utensils,
  cake: Cake,
  music: Music,
  heart: Heart,
  sparkles: Sparkles,
  users: Users,
  sun: Sun,
  moon: Moon,
};

export function Itinerary({ items }: { items: ItineraryItem[] }) {
  if (!items.length) return null;

  return (
    <Section id="itinerario" tone="champagne">
      <SectionHeading eyebrow="El día" title="Itinerario" />
      <ol className="relative mx-auto max-w-2xl">
        {/* línea vertical */}
        <span className="absolute bottom-2 left-[4.25rem] top-2 w-px bg-sand md:left-[5.5rem]" aria-hidden="true" />
        {items.map((item, i) => {
          const Icon = ICONS[item.icon_name?.toLowerCase()] ?? Heart;
          return (
            <li key={item.id}>
              <Reveal delay={Math.min(i * 0.05, 0.3)} y={16}>
                <div className="relative flex items-start gap-0 py-6 md:py-7">
                  <p className="w-14 shrink-0 pt-1 text-right font-display text-xl tabular-nums text-coffee md:w-20 md:text-2xl">
                    {item.time_label}
                  </p>
                  <span className="relative z-10 mx-3 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-olive/60 bg-champagne text-olive md:mx-4">
                    <Icon size={14} strokeWidth={1.4} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 pl-2">
                    <h3 className="font-display text-2xl italic leading-tight text-coffee">{item.title}</h3>
                    {item.description ? (
                      <p className="mt-1.5 text-[0.9rem] font-light leading-relaxed text-coffee/75">
                        {item.description}
                      </p>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
