"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
      <h1 className="font-display text-4xl font-light italic text-coffee">Algo no salió como esperábamos</h1>
      <p className="mt-4 text-sm font-light text-coffee/75">Intenta recargar la invitación.</p>
      <button type="button" onClick={reset} className="btn-primary mt-10">Reintentar</button>
    </main>
  );
}
