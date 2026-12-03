import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  divisionVisible,
  etiquetaAnio,
  fmtNota,
  notaUsada,
  origenNota,
  type Materia,
} from "../lib/promedio.ts";
import { Icono } from "../components/Icono.tsx";
import { mensajeError } from "../lib/texto.ts";
import { FormularioAnio } from "./FormularioAnio.tsx";

const COLUMNAS = [
  ["t1", "1°"],
  ["t2", "2°"],
  ["t3", "3°"],
  ["final", "Final"],
  ["diciembre", "Dic."],
  ["febrero", "Feb."],
  ["definitiva", "Def."],
] as const;

type MateriaTexto = {
  nombre: string;
  excluir: boolean;
  t1: string;
  t2: string;
  t3: string;
  final: string;
  diciembre: string;
  febrero: string;
  definitiva: string;
};

function textoNota(valor: number | null): string {
  if (valor == null) return "";
  return String(valor).replace(".", ",");
}

function leerNota(valor: string): number | null {
  const limpio = valor.trim().replace(",", ".");
  if (!limpio) return null;
  const numero = Number(limpio);
  if (!Number.isFinite(numero) || numero < 0 || numero > 10) return null;
  return numero;
}

export function Alumno({ id, volver }: { id: string; volver: () => void }) {
  const datos = useQuery(api.grades.obtener, { id: id as Id<"students"> });
  const actualizar = useMutation(api.grades.actualizarAlumno);
  const guardarAnio = useMutation(api.grades.guardarTrayectoria);
  const borrarAnio = useMutation(api.grades.borrarTrayectoria);
  const borrar = useMutation(api.grades.borrarAlumno);
  const [base, setBase] = useState("");
  const [nombre, setNombre] = useState("");
  const [dni, setDni] = useState("");
  const [nacimiento, setNacimiento] = useState("");
  const [telefono, setTelefono] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [division, setDivision] = useState("");
  const [faltas, setFaltas] = useState("0");
  const [materias, setMaterias] = useState<MateriaTexto[]>([]);

  if (datos === undefined) return <p className="nota">Cargando la ficha…</p>;
  if (datos === null) {
    return (
      <section className="tarjeta">
        <h1>Ese alumno no está</h1>
        <button className="boton-suave" type="button" onClick={volver}><Icono nombre="volver" /> Volver</button>
      </section>
    );
  }

  const firma = `${datos.alumno.id}|${datos.alumno.nacimiento}|${datos.alumno.domicilio}`;
  if (base !== firma) {
    setBase(firma);
    setNombre(datos.alumno.nombre);
    setDni(datos.alumno.dni);
    setNacimiento(datos.alumno.nacimiento);
    setTelefono(datos.alumno.telefono);
  }

  const alumno = datos.alumno;

  async function guardarFicha(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    try {
      await actualizar({
        id: alumno.id,
        nombre,
        dni,
        nacimiento,
        telefono,
        domicilio: alumno.domicilio,
        tutor: alumno.tutor,
      });
    } catch (causa) {
      setError(mensajeError(causa));
    }
  }

  function empezarEdicion(fila: {
    id: string;
    division: string;
    inasistencias: number;
    materias: Materia[];
  }) {
    setEditando(fila.id);
    setDivision(divisionVisible(fila.division));
    setFaltas(String(fila.inasistencias).replace(".", ","));
    setMaterias(
      fila.materias.map((materia) => ({
        nombre: materia.nombre,
        excluir: materia.excluir,
        t1: textoNota(materia.t1),
        t2: textoNota(materia.t2),
        t3: textoNota(materia.t3),
        final: textoNota(materia.final),
        diciembre: textoNota(materia.diciembre),
        febrero: textoNota(materia.febrero),
        definitiva: textoNota(materia.definitiva),
      })),
    );
  }

  function aMateria(fila: MateriaTexto): Materia {
    return {
      nombre: fila.nombre,
      excluir: fila.excluir,
      t1: leerNota(fila.t1),
      t2: leerNota(fila.t2),
      t3: leerNota(fila.t3),
      final: leerNota(fila.final),
      diciembre: leerNota(fila.diciembre),
      febrero: leerNota(fila.febrero),
      definitiva: leerNota(fila.definitiva),
    };
  }

  async function guardarEdicion() {
    if (!editando) return;
    const inasistencias = Number(faltas.replace(",", "."));
    if (!Number.isFinite(inasistencias) || inasistencias < 0) {
      setError("Las inasistencias no son un número válido.");
      return;
    }
    setError(null);
    try {
      await guardarAnio({
        id: editando as Id<"trayectorias">,
        division,
        turno: "",
        inasistencias,
        materias: materias.map(aMateria),
      });
      setEditando(null);
    } catch (causa) {
      setError(mensajeError(causa));
    }
  }

  return (
    <>
      <header className="cabeza">
        <div>
          <button className="boton-suave" type="button" onClick={volver}><Icono nombre="volver" /> Volver</button>
          <h1>{alumno.nombre}</h1>
          <p className="nota">
            Promoción {alumno.promocion}
            {alumno.completo ? " · tiene primero a cuarto" : " · trayectoria incompleta"}
            {alumno.orientacion ? ` · ${alumno.orientacion}` : ""}
          </p>
        </div>
      </header>
      <section className="grilla-numeros">
        <article className="tarjeta">
          <span className="nota">Promedio 1° a 4°</span>
          <strong className="numero">{fmtNota(alumno.promedioGeneral)}</strong>
        </article>
        <article className="tarjeta">
          <span className="nota">Suma de promedios</span>
          <strong className="numero">{fmtNota(alumno.sumaPromedios)}</strong>
        </article>
        <article className="tarjeta">
          <span className="nota">Inasistencias</span>
          <strong className="numero">{fmtNota(alumno.inasistenciasTotal)}</strong>
        </article>
        <article className="tarjeta">
          <span className="nota">Años cargados</span>
          <strong className="numero">{alumno.aniosCargados.map(etiquetaAnio).join(" ") || "—"}</strong>
        </article>
      </section>
      <form className="tarjeta" onSubmit={(evento) => void guardarFicha(evento)}>
        <h2>Ficha</h2>
        <div className="filtros">
          <label>
            Nombre
            <input value={nombre} onChange={(evento) => setNombre(evento.target.value)} required />
          </label>
          <label>
            DNI
            <input value={dni} onChange={(evento) => setDni(evento.target.value)} required />
          </label>
          <label>
            Nacimiento
            <input value={nacimiento} onChange={(evento) => setNacimiento(evento.target.value)} />
          </label>
          <label>
            Teléfono
            <input value={telefono} onChange={(evento) => setTelefono(evento.target.value)} />
          </label>
        </div>
        <div className="acciones">
          <button className="boton" type="submit"><Icono nombre="guardar" /> Guardar ficha</button>
          <button
            className="boton-peligro"
            type="button"
            onClick={() => {
              if (!window.confirm(`¿Borrar a ${alumno.nombre} y todos sus años?`)) return;
              void borrar({ id: alumno.id }).then(volver).catch((causa: unknown) => setError(mensajeError(causa)));
            }}
          >
            <Icono nombre="basura" />
            Borrar alumno
          </button>
        </div>
      </form>
      {error && <p className="alerta">{error}</p>}
      {datos.trayectorias.map((fila) => (
        <article className="anio" key={fila.id}>
          <div className="fila">
            <div>
              <h2>{etiquetaAnio(fila.anio)} {divisionVisible(fila.division)} · {fila.periodo}</h2>
              <p className="nota">
                Promedio {fmtNota(fila.promedio)} · {fmtNota(fila.inasistencias)} inasistencias
                {fila.promovido == null ? "" : fila.promovido ? ` · promovido a ${fila.promovidoA || "el año siguiente"}` : " · no promovido"}
              </p>
            </div>
            <div className="acciones">
              {editando === fila.id ? (
                <button className="boton" type="button" onClick={() => void guardarEdicion()}><Icono nombre="guardar" /> Guardar año</button>
              ) : (
                <button className="boton-suave" type="button" onClick={() => empezarEdicion(fila)}><Icono nombre="lapiz" /> Corregir notas</button>
              )}
              <button
                className="boton-peligro"
                type="button"
                onClick={() => {
                  if (!window.confirm(`¿Borrar ${etiquetaAnio(fila.anio)} de ${fila.periodo}?`)) return;
                  void borrarAnio({ id: fila.id }).then((respuesta) => {
                    if (!respuesta.quedaElAlumno) volver();
                  }).catch((causa: unknown) => setError(mensajeError(causa)));
                }}
              >
                <Icono nombre="basura" />
                Borrar año
              </button>
            </div>
          </div>
          {editando === fila.id ? (
            <div className="filtros">
              <label>
                División
                <input value={division} onChange={(evento) => setDivision(evento.target.value)} />
              </label>
              <label>
                Inasistencias
                <input value={faltas} onChange={(evento) => setFaltas(evento.target.value)} />
              </label>
            </div>
          ) : null}
          <div className="tabla-caja">
            <table>
              <thead>
                <tr>
                  <th>Materia</th>
                  {COLUMNAS.map(([, titulo]) => <th key={titulo}>{titulo}</th>)}
                  <th>Para el promedio</th>
                  {editando === fila.id && <th>Cuenta</th>}
                </tr>
              </thead>
              <tbody>
                {(editando === fila.id ? materias : fila.materias).map((materia, indice) => {
                  const definitiva = editando === fila.id ? aMateria(materia as MateriaTexto) : (materia as Materia);
                  return (
                  <tr key={`${definitiva.nombre}-${indice}`}>
                    <td>{definitiva.nombre}</td>
                    {COLUMNAS.map(([clave]) => (
                      <td key={clave}>
                        {editando === fila.id ? (
                          <input
                            value={(materia as MateriaTexto)[clave]}
                            inputMode="decimal"
                            onChange={(evento) => {
                              const copia = materias.slice();
                              const actual = copia[indice];
                              if (!actual) return;
                              copia[indice] = { ...actual, [clave]: evento.target.value };
                              setMaterias(copia);
                            }}
                          />
                        ) : (
                          fmtNota((materia as Materia)[clave])
                        )}
                      </td>
                    ))}
                    <td className="nota-usada">
                      {fmtNota(notaUsada(definitiva))}
                      <div className="nota">{origenNota(definitiva)}</div>
                    </td>
                    {editando === fila.id && (
                      <td>
                        <input
                          type="checkbox"
                          checked={!definitiva.excluir}
                          onChange={(evento) => {
                            const copia = materias.slice();
                            const actual = copia[indice];
                            if (!actual) return;
                            copia[indice] = { ...actual, excluir: !evento.target.checked };
                            setMaterias(copia);
                          }}
                        />
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>
      ))}
      <section className="tarjeta">
        <div className="fila">
          <h2>Agregar otro año</h2>
          <button className="boton-suave" type="button" onClick={() => setManual((valor) => !valor)}>
            <Icono nombre={manual ? "cerrar" : "mas"} />
            {manual ? "Ocultar" : "Cargar año"}
          </button>
        </div>
        {manual && (
          <FormularioAnio
            fijo={{ dni: alumno.dni, nombre: alumno.nombre }}
            alGuardar={() => setManual(false)}
          />
        )}
      </section>
    </>
  );
}
