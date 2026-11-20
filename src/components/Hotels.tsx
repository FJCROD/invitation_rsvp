import { BedDouble, ExternalLink, MapPin } from "lucide-react";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";
import type { HotelOption } from "@/lib/types";

export function Hotels({ hotels }: { hotels: HotelOption[] }) {
  if (!hotels.length) return null;

  return (
    <Section id="hospedaje">
      <SectionHeading
        eyebrow="Hospedaje"
        title="Dónde quedarte"
        intro="Si vienes de fuera, estas opciones cercanas cuentan con tarifa preferencial para nuestros invitados."
      />
      <div className="grid gap-6 md:grid-cols-2 md:gap-8">
        {hotels.map((hotel, i) => (
          <Reveal key={hotel.id} delay={(i % 2) * 0.12} className="h-full">
            <article className="flex h-full flex-col border border-sand bg-champagne p-8 md:p-10">
              <BedDouble size={24} strokeWidth={1.1} className="mb-5 text-olive" aria-hidden="true" />
              <h3 className="font-display text-3xl font-light italic leading-tight text-coffee">{hotel.name}</h3>
              {hotel.distance_text ? (
                <p className="eyebrow mt-3">{hotel.distance_text}</p>
              ) : null}
              <div className="my-6 h-px w-12 bg-sand" />
              {hotel.rate_or_code ? (
                <p className="font-display text-xl text-coffee">{hotel.rate_or_code}</p>
              ) : null}
              {hotel.phone_or_notes ? (
                <p className="mt-2 text-[0.88rem] font-light leading-relaxed text-coffee/75">{hotel.phone_or_notes}</p>
              ) : null}
              {(hotel.booking_url || hotel.maps_url) && (
                <div className="mt-8 flex flex-wrap gap-3 pt-2">
                  {hotel.booking_url ? (
                    <a href={hotel.booking_url} target="_blank" rel="noopener noreferrer" className="btn-primary !px-5 !py-3">
                      <ExternalLink size={13} aria-hidden="true" />
                      Reservar
                    </a>
                  ) : null}
                  {hotel.maps_url ? (
                    <a href={hotel.maps_url} target="_blank" rel="noopener noreferrer" className="btn-ghost !px-5 !py-3">
                      <MapPin size={13} aria-hidden="true" />
                      Ubicación
                    </a>
                  ) : null}
                </div>
              )}
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
