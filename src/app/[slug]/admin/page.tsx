import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FiescoAdmin from "@/components/fiesco/FiescoAdmin";
import { loadBusinessMeta } from "@/lib/fiesco/data";

// Panel de cada barbería en /<slug>/admin. El acceso exige sesión de
// Supabase Auth y perfil en ESE negocio (validado en el componente y RLS).
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  const title = business
    ? `Panel del negocio · ${business.nombre}`
    : "Panel del negocio";
  const description = business
    ? `Administra citas, servicios, barberos y horarios de ${business.nombre}.`
    : "Administra tu negocio en AsuFran Studio AI.";
  // openGraph/twitter propios: si no se ponen, Next hereda los del
  // layout raíz y al compartir la liga sale otra página.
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
      url: `/${slug}/admin`,
      ...(business?.logo_url ? { images: [{ url: business.logo_url }] } : {}),
    },
    twitter: {
      card: "summary",
      title,
      description,
      ...(business?.logo_url ? { images: [business.logo_url] } : {}),
    },
  };
}

export default async function BarberiaAdminPage({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  if (!business) notFound();
  return <FiescoAdmin slug={slug} initialBusiness={business} />;
}
