import type { Metadata } from "next";
import FiescoPublic from "@/components/fiesco/FiescoPublic";

export const metadata: Metadata = {
  title: "Fiesco Studio · Barbería Premium en Cuautitlán Izcalli",
  description:
    "Cortes, barba y experiencia. Agenda tu cita en línea en Fiesco Studio, Cuautitlán Izcalli.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Fiesco Studio · Barbería Premium",
    description: "Cortes · Barba · Experiencia. Agenda tu cita en línea.",
    type: "website",
    locale: "es_MX",
  },
};

export default function FiescoStudioPage() {
  return <FiescoPublic />;
}
