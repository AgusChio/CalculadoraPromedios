import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import { mensajeAuth, mensajeError } from "../lib/texto.ts";

export function Cuenta() {
  const usuario = useQuery(api.users.loggedInUser);
  const escuela = useQuery(api.escuela.ver);
  const cambiar = useMutation(api.auth.changePassword);
  const guardarEscuela = useMutation(api.escuela.guardar);
  const vaciar = useMutation(api.grades.vaciar);
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [cerrarOtras, setCerrarOtras] = useState(false);
  const [nombre, setNombre] = useState("");
  const [localidad, setLocalidad] = useState("");
  const [numero, setNumero] = useState("");
  const [base, setBase] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  if (escuela && base !== `${escuela.nombre}|${escuela.localidad}|${escuela.numero}`) {
    setBase(`${escuela.nombre}|${escuela.localidad}|${escuela.numero}`);
    setNombre(escuela.nombre);
    setLocalidad(escuela.localidad);
    setNumero(escuela.numero);
  }

  async function guardarClave(evento: FormEvent) {
    evento.preventDefault();
    setAviso(null);
    setOcupado(true);
    try {
      const resultado = await cambiar({
        currentPassword: actual,
        newPassword: nueva,
        signOutOtherSessions: cerrarOtras,
      });
      if (resultado.success) {
        setActual("");
        setNueva("");
        setAviso("La contraseña quedó cambiada.");
      } else {
        setAviso(mensajeAuth(resultado.userError));
      }
    } catch (causa) {
      setAviso(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function guardarDatos(evento: FormEvent) {
    evento.preventDefault();
    setAviso(null);
    try {
      await guardarEscuela({ nombre, localidad, numero });
      setAviso("Los datos de la escuela quedaron guardados.");
    } catch (causa) {
      setAviso(mensajeError(causa));
    }
  }

  async function borrarTodo() {
    const escrito = window.prompt("Esto borra los alumnos de esta cuenta. Escribí BORRAR para confirmar.");
    if (escrito !== "BORRAR") return;
    setOcupado(true);
    try {
      let quedan = true;
      while (quedan) {
        const respuesta = await vaciar({ confirmacion: "BORRAR" });
        quedan = respuesta.quedan;
      }
      setAviso("Se borraron los alumnos. Las cuentas de acceso siguen.");
    } catch (causa) {
      setAviso(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>Cuenta</h1>
          <p className="nota">Usuario {usuario?.username || "…"}. La contraseña se guarda cifrada.</p>
        </div>
      </header>
      {aviso && <p className="tarjeta">{aviso}</p>}
      <form className="tarjeta" onSubmit={(evento) => void guardarDatos(evento)}>
        <h2><Icono nombre="escuela" /> Escuela</h2>
        <div className="filtros">
          <label>
            Nombre
            <input value={nombre} onChange={(evento) => setNombre(evento.target.value)} required />
          </label>
          <label>
            Localidad
            <input value={localidad} onChange={(evento) => setLocalidad(evento.target.value)} />
          </label>
          <label>
            Número
            <input value={numero} onChange={(evento) => setNumero(evento.target.value)} />
          </label>
        </div>
        <button className="boton" type="submit"><Icono nombre="guardar" /> Guardar escuela</button>
      </form>
      <form className="tarjeta" onSubmit={(evento) => void guardarClave(evento)}>
        <h2><Icono nombre="candado" /> Cambiar contraseña</h2>
        <input
          id="username"
          name="username"
          autoComplete="username"
          value={usuario?.username ?? ""}
          readOnly
          hidden
        />
        <label>
          Contraseña actual
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={actual}
            onChange={(evento) => setActual(evento.target.value)}
            required
          />
        </label>
        <label>
          Contraseña nueva
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={DEFAULT_MIN_PASSWORD_LENGTH}
            value={nueva}
            onChange={(evento) => setNueva(evento.target.value)}
            required
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={cerrarOtras}
            onChange={(evento) => setCerrarOtras(evento.target.checked)}
          />
          Cerrar las otras sesiones
        </label>
        <button className="boton" type="submit" disabled={ocupado}><Icono nombre="candado" /> Cambiar contraseña</button>
      </form>
      <section className="tarjeta">
        <h2><Icono nombre="basura" /> Vaciar alumnos</h2>
        <p className="nota">Borra las fichas y los boletines de esta cuenta. No borra el usuario de acceso ni lo cargado en otra cuenta.</p>
        <button className="boton-peligro" type="button" disabled={ocupado} onClick={() => void borrarTodo()}>
          <Icono nombre="basura" />
          Borrar los alumnos de esta cuenta
        </button>
      </section>
    </>
  );
}
