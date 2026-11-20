import { Church, MapPin, Clock, Wine } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import type { WeddingSettings } from "@/lib/types";

interface CardProps {
  icon: React.ReactNode;
  label: string;
  name: string;
  time: string;
  address: string;
  mapsUrl: string;
  delay?: number;
}

function VenueCard({ icon, label, name, time, address, mapsUrl, delay }: CardProps) {
  return (
    <Reveal delay={delay} className="h-full">
      <article className="flex h-full flex-col items-center border border-sand bg-champagne px-8 py-12 text-center md:px-10 md:py-14">
        <span className="mb-6 text-coffee">{icon}</span>
        <p className="eyebrow mb-4">{label}</p>
        <h3 className="font-display text-3xl font-light italic leading-tight text-coffee md:text-4xl">{name}</h3>
        <div className="my-7 h-px w-12 bg-sand" />
        {time ? (
          <p className="mb-4 flex items-center gap-2 text-sm tracking-wide text-coffee">
            <Clock size={14} className="text-olive" aria-hidden="true" />
            {time}
          </p>
        ) : null}
        <p className="mb-8 max-w-xs text-[0.92rem] font-light leading-relaxed text-coffee/80">{address}</p>
        {mapsUrl ? (
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-auto">
            <MapPin size={14} aria-hidden="true" />
            Ver en Google Maps
          </a>
        ) : null}
      </article>
    </Reveal>
  );
}

export function Venues({ settings }: { settings: WeddingSettings }) {
  return (
    <Section id="lugares">
      <SectionHeading
        eyebrow="Dónde y cuándo"
        title="Ceremonia y celebración"
        intro="Acompáñanos en la parroquia y después en la recepción, donde brindaremos juntos."
      />
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        <VenueCard
          icon={<Church size={28} strokeWidth={1.1} aria-hidden="true" />}
          label="Ceremonia religiosa"
          name={settings.church_name}
          time={settings.church_time}
          address={settings.church_address}
          mapsUrl={settings.church_maps_url}
        />
        <VenueCard
          icon={<Wine size={28} strokeWidth={1.1} aria-hidden="true" />}
          label="Recepción"
          name={settings.venue_name}
          time={settings.venue_time}
          address={settings.venue_address}
          mapsUrl={settings.venue_maps_url}
          delay={0.15}
        />
      </div>
    </Section>
  );
}
