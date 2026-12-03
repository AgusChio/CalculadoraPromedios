import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { useSignInWithUsernamePassword, useSignUpWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import { mensajeAuth } from "../lib/texto.ts";

export function Ingreso() {
  const escuela = useQuery(api.escuela.ver);
  const necesitaCuenta = useQuery(api.users.needsSetup);
  const { signIn, pending: entrando } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: creando } = useSignUpWithUsernamePassword(api.auth);
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ocupado = entrando || creando;
  const alta = necesitaCuenta === true;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    const resultado = alta
      ? await signUp({ username: usuario, password: clave })
      : await signIn({ username: usuario, password: clave });
    if (resultado.status === "error") setError(mensajeAuth(resultado.userError));
  }

  return (
    <main className="ingreso">
      <section className="ingreso-lado">
        <div>
          <p>Escuela N° {escuela?.numero ?? "5078"}</p>
          <h2>{escuela?.nombre ?? "Colegio Secundario Fray Mamerto Esquiú"}</h2>
          <p>{escuela?.localidad ?? "Pichanal, Salta"}</p>
        </div>
        <p>
          Acá se guardan los boletines de primero a cuarto año, se suman los promedios
          y queda el orden para abanderado y escoltas.
        </p>
      </section>
      <section className="ingreso-form">
        <h1>{alta ? "Crear la cuenta" : "Entrar"}</h1>
        <p className="nota">
          {alta
            ? "La primera persona crea la cuenta de la escuela. Después el registro queda cerrado."
            : "Entrá con el usuario y la contraseña de la escuela para ver los promedios."}
        </p>
        <form className="formulario" onSubmit={(evento) => void enviar(evento)}>
          <label>
            Usuario
            <span className="campo-icono">
            <Icono nombre="usuario" />
            <input
              id="username"
              name="username"
              autoComplete="username"
              value={usuario}
              onChange={(evento) => setUsuario(evento.target.value)}
              required
              disabled={ocupado || necesitaCuenta === undefined}
            />
            </span>
          </label>
          <label>
            Contraseña
            <span className="campo-icono">
            <Icono nombre="candado" />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={alta ? "new-password" : "current-password"}
              minLength={alta ? DEFAULT_MIN_PASSWORD_LENGTH : undefined}
              value={clave}
              onChange={(evento) => setClave(evento.target.value)}
              required
              disabled={ocupado || necesitaCuenta === undefined}
            />
            </span>
          </label>
          {alta && (
            <p className="nota">Mínimo {DEFAULT_MIN_PASSWORD_LENGTH} caracteres, y que no sea una contraseña muy usada.</p>
          )}
          {error && <p className="alerta" role="alert">{error}</p>}
          <button className="boton" type="submit" disabled={ocupado || necesitaCuenta === undefined}>
            <Icono nombre={alta ? "usuario" : "entrar"} />
            {ocupado ? "Esperá…" : alta ? "Crear cuenta y entrar" : "Entrar"}
          </button>
        </form>
      </section>
    </main>
  );
}
