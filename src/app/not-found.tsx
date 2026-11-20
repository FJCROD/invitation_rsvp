export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
      <p className="eyebrow mb-4">404</p>
      <h1 className="font-display text-4xl font-light italic text-coffee">Esta página no existe</h1>
      <a href="/" className="btn-ghost mt-10">Volver a la invitación</a>
    </main>
  );
}
