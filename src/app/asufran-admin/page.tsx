import type { Metadata } from "next";
import AsuFranAdmin from "@/components/asufran/AsuFranAdmin";

export const metadata: Metadata = {
  title: "Panel AsuFran · Negocios",
  description: "Alta y control de negocios de AsuFran Studio AI.",
  robots: { index: false, follow: false },
};

export default function AsuFranAdminPage() {
  return <AsuFranAdmin />;
}
