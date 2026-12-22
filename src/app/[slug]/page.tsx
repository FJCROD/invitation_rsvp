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
    return {
      title: "Barbería no encontrada",
      description: "Esta barbería no existe en AsuFran Studio AI.",
      robots: { index: false, follow: false },
      openGraph: {
        title: "Barbería no encontrada",
        description: "Esta barbería no existe en AsuFran Studio AI.",
        type: "website",
        locale: "es_MX",
        siteName: "AsuFran Studio AI",
      },
      twitter: { card: "summary", title: "Barbería no encontrada" },
    };
  }

  if (business.estado_servicio === "suspendido") {
    const title = `${business.nombre} · Temporalmente no disponible`;
    const description = "Esta página está temporalmente no disponible.";

    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description,
        type: "website",
        locale: "es_MX",
        siteName: "AsuFran Studio AI",
        url: `/${slug}`,
        ...(business.logo_url ? { images: [{ url: business.logo_url }] } : {}),
      },
      twitter: { card: "summary", title, description },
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
      siteName: "AsuFran Studio AI",
      url: `/${slug}`,
      ...(business.logo_url ? { images: [{ url: business.logo_url }] } : {}),
    },
    twitter: {
      card: "summary",
      title: business.nombre,
      description,
      ...(business.logo_url ? { images: [business.logo_url] } : {}),
    },
  };
}

export default async function BarberiaPage({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  if (!business) notFound();
  return <FiescoPublic slug={slug} initialBusiness={business} />;
}
