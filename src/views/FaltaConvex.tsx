export function FaltaConvex() {
  return (
    <main className="ingreso">
      <section className="ingreso-lado">
        <div className="marca">
          <strong>Promedios</strong>
        </div>
        <p>La calculadora guarda los alumnos en Convex. Falta conectar el proyecto.</p>
      </section>
      <section className="ingreso-form">
        <h1>Conectá Convex</h1>
        <p className="nota">
          En esta carpeta, abrí una terminal y ejecutá <code>npx convex dev</code>.
          Eso crea la base, deja la dirección en el proyecto y recién ahí esta pantalla
          pide usuario y contraseña.
        </p>
      </section>
    </main>
  );
}
