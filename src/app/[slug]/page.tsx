import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FiescoPublic from "@/components/fiesco/FiescoPublic";
import { loadBusinessMeta } from "@/lib/fiesco/data";

// Cada barbería vive en /<slug> en el mismo sitio y la misma base.
// Las rutas estáticas de AsuFran (/, /curso, /boda_AminePedro) ganan
// sobre esta dinámica en Next; además los slugs reservados se rechazan
// en isValidBusinessSlug. Slug inexistente, activo=false o
// estado_servicio=cancelado -> 404; suspendido -> pantalla neutra noindex.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  if (!business) {
    return { title: "Barbería no encontrada", robots: { index: false, follow: false } };
  }
  if (business.estado_servicio === "suspendido") {
    return {
      title: `${business.nombre} · Temporalmente no disponible`,
      description: "Esta página está temporalmente no disponible.",
      robots: { index: false, follow: false },
    };
  }
  const description =
    business.frase ??
    `Agenda tu cita en línea en ${business.nombre}${business.direccion ? `, ${business.direccion}` : ""}.`;
  return {
    title: `${business.nombre} · Barbería y citas en línea`,
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title: business.nombre,
      description,
      type: "website",
      locale: "es_MX",
      ...(business.logo_url ? { images: [{ url: business.logo_url }] } : {}),
    },
  };
}

export default async function BarberiaPage({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  if (!business) notFound();
  return <FiescoPublic slug={slug} initialBusiness={business} />;
}
