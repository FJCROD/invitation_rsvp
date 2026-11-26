/**
 * Contenido de la página principal de FranAsu Studio AI.
 * Cambia aquí los textos y los datos de contacto.
 * Después: git add . → git commit → git push (Vercel redespliega).
 */
export const STUDIO = {
  name: "FranAsu Studio AI",
  /** Parte de la marca que se resalta con color */
  nameAccent: "Studio AI",
  nameMain: "FranAsu",

  headline: "Ideas digitales que funcionan por ti",
  subheadline:
    "Creamos invitaciones digitales, páginas web y herramientas con inteligencia artificial para que tu evento o negocio se vea profesional y ahorre tiempo.",

  services: [
    {
      icon: "calendar",
      title: "Invitaciones digitales",
      text: "Bodas, XV años y eventos con diseño a la medida, música, cuenta regresiva y mapa.",
    },
    {
      icon: "check",
      title: "Confirmación de asistencia",
      text: "Formularios que guardan cada registro y envían la confirmación por WhatsApp.",
    },
    {
      icon: "globe",
      title: "Páginas web",
      text: "Sitios rápidos, modernos y listos para publicar, con tu contenido editable.",
    },
    {
      icon: "bot",
      title: "Automatización con IA",
      text: "Asistentes y flujos de trabajo que se encargan de las tareas repetitivas.",
    },
  ],

  contactTitle: "Platiquemos de tu proyecto",
  contactText: "Cuéntanos qué necesitas y te respondemos con una propuesta.",

  /** Déjalos vacíos ("") para ocultar el botón correspondiente */
  contact: {
    /** Solo dígitos con lada de país, ej. "5219511234567" */
    whatsapp: "",
    email: "",
    instagram: "", // usuario sin @, ej. "franasustudio"
  },

  footerNote: "Hecho en México",
};

export type StudioIcon = "calendar" | "check" | "globe" | "bot";
