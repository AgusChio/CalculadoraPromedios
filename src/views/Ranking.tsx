import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import {
  compararMerito,
  distincion,
  etiquetaAnio,
  fmtCurso,
  fmtNota,
} from "../lib/promedio.ts";

export function Ranking({ irAlumno }: { irAlumno: (id: string) => void }) {
  const alumnos = useQuery(api.grades.listar);
  const [promocion, setPromocion] = useState<number | "todas" | null>(null);
  const [oficial, setOficial] = useState(true);

  if (alumnos === undefined) return <p className="nota">Cargando el orden de mérito…</p>;

  const promociones = [...new Set(alumnos.map((alumno) => alumno.promocion))].sort((a, b) => b - a);
  const elegida = promocion ?? promociones[0] ?? "todas";
  const deLaPromo = alumnos.filter((alumno) => elegida === "todas" || alumno.promocion === elegida);
  const lista = (oficial ? deLaPromo.filter((alumno) => alumno.completo) : deLaPromo)
    .slice()
    .sort((a, b) => {
      if (!oficial && a.aniosCargados.length !== b.aniosCargados.length) {
        return b.aniosCargados.length - a.aniosCargados.length;
      }
      return compararMerito(a, b);
    });
  const podio = lista.slice(0, 3);

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>{oficial ? "Abanderados y escoltas" : "Orden provisorio"}</h1>
          <p className="nota">
            Promoción {elegida === "todas" ? "de todos los cursos" : elegida}. El promedio general
            es el de primero a cuarto. Si empatan, queda arriba quien tiene menos inasistencias.
            {oficial
              ? ""
              : " En esta vista, primero van quienes tienen más años cargados."}
          </p>
        </div>
        <div className="filtros">
          <label>
            Promoción
            <select
              value={String(elegida)}
              onChange={(evento) => {
                const valor = evento.target.value;
                setPromocion(valor === "todas" ? "todas" : Number(valor));
              }}
            >
              <option value="todas">Todas</option>
              {promociones.map((anio) => (
                <option key={anio} value={anio}>
                  Promoción {anio}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={oficial}
              onChange={(evento) => setOficial(evento.target.checked)}
            />
            Solo con 1°, 2°, 3° y 4° cargados
          </label>
          <button className="boton-suave" type="button" onClick={() => window.print()}>
            Imprimir
          </button>
        </div>
      </header>

      <details className="formula">
        <summary>Cómo se calcula</summary>
        <p>
          De cada materia se toma la calificación definitiva. Si no está, se usa febrero,
          después diciembre y, si tampoco está, la calificación final. El promedio del año
          es el promedio de esas notas. El promedio general es el promedio de los cuatro años
          y la suma es la suma de esos cuatro promedios. La promoción es el año en que el
          alumno cursa cuarto. Educación Física cuenta, salvo que la destildes en la ficha.
        </p>
      </details>

      {lista.length === 0 ? (
        <section className="tarjeta">
          <h2>Todavía no hay un orden cerrado</h2>
          <p className="nota">
            {deLaPromo.length === 0
              ? "Cargá los boletines en PDF para armar la promoción."
              : "Hay alumnos en esta promoción, pero les falta algún año entre primero y cuarto. Destildá el filtro para ver el promedio parcial, o subí los boletines que faltan."}
          </p>
        </section>
      ) : (
        <>
          <section className="podio">
            {podio.map((alumno, indice) => {
              const puesto = indice + 1;
              const clase = puesto === 1 ? "primero" : puesto === 2 ? "segundo" : "tercero";
              return (
                <article key={alumno.id} className={clase}>
                  <span className="medalla">{puesto}</span>
                  <span className="puesto">{distincion(puesto, oficial) || `${puesto}° lugar`}</span>
                  <h2>{alumno.nombre}</h2>
                  <p className="numero">{fmtNota(alumno.promedioGeneral)}</p>
                  <p className="nota">
                    Suma {fmtNota(alumno.sumaPromedios)} · {fmtNota(alumno.inasistenciasTotal)} inasistencias
                  </p>
                  <p className="nota">
                    {fmtCurso(alumno.anioActual, alumno.divisionActual, alumno.turnoActual)} · {alumno.periodoActual}
                  </p>
                  <button className="boton-suave" type="button" onClick={() => irAlumno(alumno.id)}>
                    Ver boletines
                  </button>
                </article>
              );
            })}
          </section>
          <div className="tabla-caja">
            <table>
              <thead>
                <tr>
                  <th>Puesto</th>
                  <th>Distinción</th>
                  <th>Alumno</th>
                  <th>Promedio</th>
                  <th>Suma</th>
                  <th>Inasistencias</th>
                  <th>Años</th>
                  <th>Curso</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((alumno, indice) => {
                  const puesto = indice + 1;
                  const faltan = [1, 2, 3, 4].filter((anio) => !alumno.aniosCargados.includes(anio));
                  return (
                    <tr key={alumno.id} onClick={() => irAlumno(alumno.id)}>
                      <td>{puesto}</td>
                      <td>{distincion(puesto, oficial) || "—"}</td>
                      <td>
                        {alumno.nombre}
                        <div className="nota">DNI {alumno.dni}</div>
                      </td>
                      <td>{fmtNota(alumno.promedioGeneral)}</td>
                      <td>{fmtNota(alumno.sumaPromedios)}</td>
                      <td>{fmtNota(alumno.inasistenciasTotal)}</td>
                      <td>
                        <span className="chips">
                          {alumno.aniosCargados.map((anio) => (
                            <span className="chip" key={anio}>{etiquetaAnio(anio)}</span>
                          ))}
                          {faltan.map((anio) => (
                            <span className="chip falta" key={`f${anio}`}>falta {etiquetaAnio(anio)}</span>
                          ))}
                        </span>
                      </td>
                      <td>{fmtCurso(alumno.anioActual, alumno.divisionActual, alumno.turnoActual)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
