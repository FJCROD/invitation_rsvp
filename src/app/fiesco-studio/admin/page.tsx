import type { Metadata } from "next";
import FiescoAdmin from "@/components/fiesco/FiescoAdmin";

export const metadata: Metadata = {
  title: "Panel del negocio · Fiesco Studio",
  robots: { index: false, follow: false },
};

export default function FiescoAdminPage() {
  return <FiescoAdmin />;
}
