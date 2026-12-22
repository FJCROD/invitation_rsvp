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
  return {
    title: business ? `Panel del negocio · ${business.nombre}` : "Panel del negocio",
    robots: { index: false, follow: false },
  };
}

export default async function BarberiaAdminPage({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusinessMeta(slug);
  if (!business) notFound();
  return <FiescoAdmin slug={slug} initialBusiness={business} />;
}
