import { getInvitationData } from "@/lib/data";
import { InvitationShell } from "@/components/InvitationShell";
import { Hero } from "@/components/Hero";
import { Venues } from "@/components/Venues";
import { Itinerary } from "@/components/Itinerary";
import { DressCode } from "@/components/DressCode";
import { Gallery } from "@/components/Gallery";
import { Hotels } from "@/components/Hotels";
import { Gifts } from "@/components/Gifts";
import { Rsvp } from "@/components/Rsvp";
import { Footer } from "@/components/Footer";
// src/app/boda_AminePedro/page.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nuestra Boda · 09 · 01 · 2027",
  description: "Estás invitado a celebrar con nosotros. 9 de enero de 2027.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Nuestra Boda · 09 · 01 · 2027",
    description: "Estás invitado a celebrar con nosotros.",
    type: "website",
    locale: "es_MX",
  },
  twitter: {
    card: "summary",
    title: "Nuestra Boda · 09 · 01 · 2027",
    description: "Estás invitado a celebrar con nosotros.",
  },
};

// ISR: la página se regenera como máximo cada 60 s con los datos de Supabase
export const revalidate = 60;

export default async function Home() {
  const { settings, itinerary, gallery, hotels, gifts } = await getInvitationData();

  return (
    <InvitationShell settings={settings}>
      <main>
        <Hero settings={settings} />
        <Venues settings={settings} />
        <Itinerary items={itinerary} />
        <DressCode settings={settings} />
        {settings.show_gallery && <Gallery photos={gallery} />}
        {settings.show_hotels && <Hotels hotels={hotels} />}
        {settings.show_gifts && <Gifts registries={gifts} />}
        <Rsvp settings={settings} />
      </main>
      <Footer settings={settings} />
    </InvitationShell>
  );
}
