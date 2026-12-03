import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import {
  avisoDePromocion,
  compararMerito,
  etiquetaPromocion,
  fmtCurso,
  fmtNota,
} from "../lib/promedio.ts";

export function Alumnos({ irAlumno }: { irAlumno: (id: string) => void }) {
  const alumnos = useQuery(api.grades.listar);
  const [texto, setTexto] = useState("");
  const [promocion, setPromocion] = useState("todas");
  const [anio, setAnio] = useState("todos");
  const [porPromedio, setPorPromedio] = useState(false);

  const promociones = useMemo(() => {
    if (!alumnos) return [];
    return [...new Set(alumnos.map((alumno) => alumno.promocion))].sort((a, b) => b - a);
  }, [alumnos]);

  if (alumnos === undefined) return <p className="nota">Cargando alumnos…</p>;

  const aviso = avisoDePromocion(alumnos, promocion === "todas" ? "todas" : Number(promocion));

  const busqueda = texto.trim().toLocaleLowerCase("es");
  const lista = alumnos
    .filter((alumno) => {
      const coincide =
        alumno.nombre.toLocaleLowerCase("es").includes(busqueda) || alumno.dni.includes(busqueda);
      const promoOk = promocion === "todas" || String(alumno.promocion) === promocion;
      const anioOk = anio === "todos" || String(alumno.anioActual) === anio;
      return coincide && promoOk && anioOk;
    })
    .slice()
    .sort((a, b) => (porPromedio ? compararMerito(a, b) : a.nombre.localeCompare(b.nombre, "es")));

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>Alumnos</h1>
          <p className="nota">{lista.length} alumnos. El mismo DNI junta todos los años.</p>
        </div>
        <div className="filtros">
          <label>
            Buscar
            <span className="campo-icono">
              <Icono nombre="buscar" />
              <input
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                placeholder="Nombre o DNI"
              />
            </span>
          </label>
          <label>
            Promoción
            <select value={promocion} onChange={(evento) => setPromocion(evento.target.value)}>
              <option value="todas">Todas</option>
              {promociones.map((item) => (
                <option key={item} value={item}>
                  {etiquetaPromocion(alumnos, item)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Curso actual
            <select value={anio} onChange={(evento) => setAnio(evento.target.value)}>
              <option value="todos">Todos</option>
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <option key={item} value={item}>
                  {item}° año
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={porPromedio}
              onChange={(evento) => setPorPromedio(evento.target.checked)}
            />
            Ordenar por promedio
          </label>
        </div>
      </header>
      {aviso ? <p className="aviso-cohorte">{aviso}</p> : null}
      {lista.length === 0 ? (
        <section className="tarjeta">
          <h2>No hay alumnos para mostrar</h2>
          <p className="nota">Subí un boletín digital o cambiá los filtros.</p>
        </section>
      ) : (
        <div className="tabla-caja">
          <table>
            <thead>
              <tr>
                <th>Alumno</th>
                <th>Curso</th>
                <th>Promoción</th>
                <th>Promedio</th>
                <th>Suma</th>
                <th>Inasistencias</th>
                <th>Años</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((alumno) => (
                <tr key={alumno.id} onClick={() => irAlumno(alumno.id)}>
                  <td>
                    {alumno.nombre}
                    <div className="nota">DNI {alumno.dni}</div>
                  </td>
                  <td>{fmtCurso(alumno.anioActual, alumno.divisionActual)}</td>
                  <td>{alumno.promocion}</td>
                  <td>{fmtNota(alumno.promedioGeneral)}</td>
                  <td>{fmtNota(alumno.sumaPromedios)}</td>
                  <td>{fmtNota(alumno.inasistenciasTotal)}</td>
                  <td>{alumno.completo ? "1° a 4°" : alumno.aniosCargados.map((item) => `${item}°`).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
