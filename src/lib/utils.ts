export interface DateParts {
  dd: string;
  mm: string;
  yyyy: string;
  long: string;
}

/** Formatea la fecha en la zona horaria del evento (idéntico en servidor y cliente). */
export function getDateParts(iso: string, timeZone: string): DateParts {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { dd: "--", mm: "--", yyyy: "----", long: "" };
  }
  const tz = safeTimeZone(timeZone);
  const parts = new Intl.DateTimeFormat("es-MX", {
    timeZone: tz,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);
  const pick = (t: string) => parts.find((p) => p.type === t)?.value ?? "";

  const long = new Intl.DateTimeFormat("es-MX", {
    timeZone: tz,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return { dd: pick("day"), mm: pick("month"), yyyy: pick("year"), long };
}

function safeTimeZone(tz: string): string {
  try {
    new Intl.DateTimeFormat("es-MX", { timeZone: tz });
    return tz;
  } catch {
    return "America/Mexico_City";
  }
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function whatsappLink(number: string, message: string): string | null {
  const digits = onlyDigits(number);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* continúa con el método alterno */
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
