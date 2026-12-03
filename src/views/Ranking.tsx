import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import {
  BANDERAS_COLEGIO,
  avisoDePromocion,
  compararMerito,
  etiquetaAnio,
  etiquetaPromocion,
  fmtCurso,
  fmtNota,
  nombreBandera,
  rolDeBandera,
} from "../lib/promedio.ts";

type AlumnoRanking = {
  id: string;
  dni: string;
  nombre: string;
  anioActual: number;
  divisionActual: string;
  periodoActual: number;
  promedioGeneral: number | null;
  sumaPromedios: number;
  inasistenciasTotal: number;
  aniosCargados: number[];
};

export function Ranking({ irAlumno }: { irAlumno: (id: string) => void }) {
  const alumnos = useQuery(api.grades.listar);
  const escuela = useQuery(api.escuela.ver);
  const [promocion, setPromocion] = useState<number | "todas" | null>(null);

  if (alumnos === undefined) return <p className="nota">Cargando el orden de mérito…</p>;

  const promociones = [...new Set(alumnos.map((alumno) => alumno.promocion))].sort((a, b) => b - a);
  const elegida = promocion ?? promociones[0] ?? "todas";
  const deLaPromo = alumnos.filter((alumno) => elegida === "todas" || alumno.promocion === elegida);
  const usadas = (escuela?.banderas ?? BANDERAS_COLEGIO).map((nombre) => nombre.trim()).filter(Boolean);
  const aviso = avisoDePromocion(alumnos, elegida);
  const ordenados = deLaPromo.slice().sort((a, b) => {
    if (a.aniosCargados.length !== b.aniosCargados.length) {
      return b.aniosCargados.length - a.aniosCargados.length;
    }
    return compararMerito(a, b);
  });

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>Abanderados y escoltas</h1>
          <p className="nota">
            Promoción {elegida === "todas" ? "de todos los cursos" : elegida}. Abanderados y escoltas salen del promedio de toda la promoción.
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
                  {etiquetaPromocion(alumnos, anio)}
                </option>
              ))}
            </select>
          </label>
          <button className="boton-suave" type="button" onClick={() => window.print()}>
            <Icono nombre="imprimir" />
            Imprimir
          </button>
        </div>
      </header>

      {aviso ? <p className="aviso-cohorte">{aviso}</p> : null}

      <details className="formula">
        <summary>Cómo se calcula</summary>
        <p>
          De cada materia se toma la calificación definitiva. Si no está, se usa febrero,
          después diciembre y, si tampoco está, la calificación final. El promedio del año
          es el promedio de esas notas. El promedio general es el promedio de los cuatro años
          y la suma es la suma de esos cuatro promedios. Primero van
          quienes tienen más años cargados. Si empatan, queda arriba quien tiene menos
          inasistencias. Educación Física cuenta, salvo que la destildes en la ficha.
        </p>
      </details>

      {deLaPromo.length === 0 ? (
        <section className="tarjeta">
          <h2>Todavía no hay alumnos</h2>
          <p className="nota">Cargá los boletines en PDF para armar la promoción.</p>
        </section>
      ) : (
        <section className="turno-bloque">
          <div className="banderas">
            {usadas.map((nombre, indice) => (
              <Bandera
                key={indice}
                nombre={nombre}
                alumnos={ordenados.slice(indice * 3, indice * 3 + 3)}
                irAlumno={irAlumno}
              />
            ))}
          </div>
          <Tabla alumnos={ordenados} banderas={usadas} irAlumno={irAlumno} />
        </section>
      )}
    </>
  );
}

function Bandera({
  nombre,
  alumnos,
  irAlumno,
}: {
  nombre: string;
  alumnos: AlumnoRanking[];
  irAlumno: (id: string) => void;
}) {
  const lugares = [
    { rol: "Abanderado/a", alumno: alumnos[0] },
    { rol: "Primera escolta", alumno: alumnos[1] },
    { rol: "Segunda escolta", alumno: alumnos[2] },
  ];
  return (
    <article className="bandera">
      <h3><Icono nombre="bandera" /> {nombre}</h3>
      {lugares.map((lugar) => (
        <div className={lugar.rol === "Abanderado/a" ? "lugar destacado" : "lugar"} key={lugar.rol}>
          <span className="puesto">{lugar.rol}</span>
          {lugar.alumno ? (
            <>
              <button className="nombre-plano" type="button" onClick={() => irAlumno(lugar.alumno.id)}>
                {lugar.alumno.nombre}
              </button>
              <span className="nota">
                {fmtNota(lugar.alumno.promedioGeneral)} · {fmtNota(lugar.alumno.inasistenciasTotal)} inasistencias
              </span>
            </>
          ) : (
            <span className="nota">Todavía no hay alumno para este lugar.</span>
          )}
        </div>
      ))}
    </article>
  );
}

function Tabla({
  alumnos,
  banderas,
  irAlumno,
}: {
  alumnos: AlumnoRanking[];
  banderas: string[];
  irAlumno: (id: string) => void;
}) {
  return (
    <div className="tabla-caja">
      <table>
        <thead>
          <tr>
            <th>Puesto</th>
            <th>Bandera</th>
            <th>Alumno</th>
            <th>Promedio</th>
            <th>Suma</th>
            <th>Inasistencias</th>
            <th>Años</th>
            <th>Curso</th>
          </tr>
        </thead>
        <tbody>
          {alumnos.map((alumno, indice) => {
            const rol = rolDeBandera(indice, banderas.length);
            const bandera = nombreBandera(indice, banderas);
            const faltan = [1, 2, 3, 4].filter((anio) => !alumno.aniosCargados.includes(anio));
            return (
              <tr key={alumno.id} onClick={() => irAlumno(alumno.id)}>
                <td>{indice + 1}</td>
                <td>{rol ? `${bandera} · ${rol}` : "—"}</td>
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
                <td>{fmtCurso(alumno.anioActual, alumno.divisionActual)} · {alumno.periodoActual}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
