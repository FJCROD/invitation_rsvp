/**
 * Contenido de la página principal de AsuFran Studio AI.
 * Cambia aquí los textos y los datos de contacto.
 * Después: git add . → git commit → git push (Vercel redespliega).
 */
export const STUDIO = {
  name: "AsuFran Studio AI",
  /** Parte de la marca que se resalta con color */
  nameAccent: "Studio AI",
  nameMain: "AsuFran",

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
    whatsapp: "525618215965",
    email: "",
    instagram: "", // usuario sin @, ej. "AsuFranstudio"
  },

  /** Ejemplos reales — se muestran en la principal con liga a cada página */
  examples: [
    {
      title: "Boda Amine & Pedro",
      date: "9 de enero de 2027",
      tag: "Boda · RSVP en línea",
      text: "Ceremonia, recepción, dress code, mesa de regalos y confirmación de asistencia.",
      href: "/boda_AminePedro",
    },
    {
      title: "Curso-taller USAER 52",
      date: "2 de diciembre de 2026",
      tag: "Curso · Registro en línea",
      text: "Del diagnóstico a la práctica, con ponente, lugar y registro por formulario.",
      href: "/curso",
    },
  ],

  /** Paquetes de lanzamiento — edita precios y contenido aquí */
  packages: [
    {
      name: "Esencial",
      price: "$799",
      note: "Para eventos sencillos",
      features: [
        "Invitación digital a la medida",
        "Cuenta regresiva y mapa",
        "Confirmación de asistencia (RSVP)",
        "Lista de invitados en Supabase",
      ],
    },
    {
      name: "Completa",
      price: "$1,499",
      note: "La más pedida para bodas",
      features: [
        "Todo lo de Esencial",
        "Música, galería de fotos e itinerario",
        "Mesa de regalos y hoteles",
        "Dress code",
      ],
    },
    {
      name: "Premium",
      price: "$2,499",
      note: "Diseño 100% a tu medida",
      features: [
        "Todo lo de Completa",
        "Diseño personalizado y revisiones",
        "Soporte por WhatsApp el día del evento",
        "Entrega prioritaria",
      ],
    },
  ],

  footerNote: "Hecho en México",
};

export type StudioIcon = "calendar" | "check" | "globe" | "bot";
