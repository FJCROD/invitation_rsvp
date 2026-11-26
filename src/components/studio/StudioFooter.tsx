import { Instagram, Mail, MessageCircle } from "lucide-react";
import { STUDIO } from "@/lib/studio";

export function StudioFooter() {
  const { whatsapp, email, instagram } = STUDIO.contact;
  const wa = whatsapp.replace(/\D/g, "");
  const ig = instagram.replace(/^@/, "").trim();

  return (
    <footer className="mt-auto bg-[#12151C] px-6 py-14 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
        <div>
          <p className="text-xl font-bold tracking-tight">
            {STUDIO.nameMain}
            <span className="ml-1.5 bg-gradient-to-r from-[#8F84FF] to-[#2DD4BF] bg-clip-text text-transparent">
              {STUDIO.nameAccent}
            </span>
          </p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">{STUDIO.headline}.</p>
        </div>

        <nav aria-label="Pie de página">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Secciones</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><a className="text-white/80 hover:text-white" href="#servicios">Servicios</a></li>
            <li><a className="text-white/80 hover:text-white" href="#contacto">Contacto</a></li>
          </ul>
        </nav>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">Contacto</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {wa.length >= 8 ? (
              <li>
                <a className="inline-flex items-center gap-2 text-white/80 hover:text-white" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </a>
              </li>
            ) : null}
            {email.trim() ? (
              <li>
                <a className="inline-flex items-center gap-2 text-white/80 hover:text-white" href={`mailto:${email.trim()}`}>
                  <Mail size={16} aria-hidden="true" /> {email.trim()}
                </a>
              </li>
            ) : null}
            {ig ? (
              <li>
                <a className="inline-flex items-center gap-2 text-white/80 hover:text-white" href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer">
                  <Instagram size={16} aria-hidden="true" /> @{ig}
                </a>
              </li>
            ) : null}
            {wa.length < 8 && !email.trim() && !ig ? (
              <li className="text-white/50">Muy pronto más formas de contacto.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} {STUDIO.name}. Todos los derechos reservados.</p>
        <p>{STUDIO.footerNote}</p>
      </div>
    </footer>
  );
}
