import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery, useConvexAuth } from "convex/react";
import { useState } from "react";
import { api } from "../convex/_generated/api";
import { Icono, type NombreIcono } from "./components/Icono.tsx";
import { Alumno } from "./views/Alumno.tsx";
import { Alumnos } from "./views/Alumnos.tsx";
import { Banderas } from "./views/Banderas.tsx";
import { Cuenta } from "./views/Cuenta.tsx";
import { Importar } from "./views/Importar.tsx";
import { Ingreso } from "./views/Ingreso.tsx";
import { Ranking } from "./views/Ranking.tsx";

export type Vista =
  | { nombre: "ranking" }
  | { nombre: "banderas" }
  | { nombre: "alumnos" }
  | { nombre: "alumno"; id: string }
  | { nombre: "importar" }
  | { nombre: "cuenta" };

const ITEMS: {
  nombre: "ranking" | "banderas" | "alumnos" | "importar" | "cuenta";
  titulo: string;
  icono: NombreIcono;
}[] = [
  { nombre: "ranking", titulo: "Abanderados", icono: "medalla" },
  { nombre: "banderas", titulo: "Banderas", icono: "bandera" },
  { nombre: "alumnos", titulo: "Alumnos", icono: "personas" },
  { nombre: "importar", titulo: "Cargar boletines", icono: "subir" },
  { nombre: "cuenta", titulo: "Cuenta", icono: "usuario" },
];

export default function App() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [vista, setVista] = useState<Vista>({ nombre: "ranking" });
  if (isLoading) return <p className="cargando">Abriendo la calculadora…</p>;
  if (!isAuthenticated) return <Ingreso />;
  return <Shell vista={vista} setVista={setVista} />;
}

function Shell({
  vista,
  setVista,
}: {
  vista: Vista;
  setVista: (vista: Vista) => void;
}) {
  const escuela = useQuery(api.escuela.ver);
  const usuario = useQuery(api.users.loggedInUser);
  const { signOut } = useAuthActions();
  const irAlumno = (id: string) => setVista({ nombre: "alumno", id });

  return (
    <div className="shell">
      <aside className="lado">
        <div className="marca">
          <svg width="36" height="36" viewBox="0 0 48 48" aria-hidden="true">
            <path d="M14 8v32" stroke="#e7d3a1" strokeWidth="2" strokeLinecap="round" />
            <path d="M16 12h20l-4 7 4 7H16z" fill="#f6f1e7" />
          </svg>
          <div>
            <strong>{escuela?.nombre ?? "Promedios"}</strong>
            <span>{escuela ? `${escuela.localidad}` : "Secundario"}</span>
          </div>
        </div>
        <nav>
          {ITEMS.map((item) => (
            <button
              key={item.nombre}
              type="button"
              aria-current={vista.nombre === item.nombre ? "page" : undefined}
              onClick={() => setVista({ nombre: item.nombre })}
            >
              <Icono nombre={item.icono} />
              {item.titulo}
            </button>
          ))}
        </nav>
        <div className="lado-pie">
          <small>{usuario?.username ? `Sesión de ${usuario.username}` : "Sesión activa"}</small>
          <button className="salir" type="button" onClick={() => void signOut()}>
            <Icono nombre="salir" />
            Salir
          </button>
        </div>
      </aside>
      <main className="contenido">
        {vista.nombre === "ranking" && <Ranking irAlumno={irAlumno} />}
        {vista.nombre === "banderas" && <Banderas />}
        {vista.nombre === "alumnos" && <Alumnos irAlumno={irAlumno} />}
        {vista.nombre === "alumno" && (
          <Alumno
            id={vista.id}
            volver={() => setVista({ nombre: "alumnos" })}
          />
        )}
        {vista.nombre === "importar" && <Importar />}
        {vista.nombre === "cuenta" && <Cuenta />}
      </main>
    </div>
  );
}
