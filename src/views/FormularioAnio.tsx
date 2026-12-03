import { useMutation } from "convex/react";
import { useState, type FormEvent } from "react";
import { api } from "../../convex/_generated/api";
import { materiasIniciales } from "../lib/materias.ts";
import type { Materia } from "../lib/promedio.ts";
import { mensajeError } from "../lib/texto.ts";

type Fila = { nombre: string; nota: string };

function notaDe(valor: string): number | null {
  const limpio = valor.trim().replace(",", ".");
  if (!limpio) return null;
  const numero = Number(limpio);
  if (!Number.isFinite(numero) || numero < 1 || numero > 10) return null;
  return numero;
}

export function FormularioAnio({
  fijo,
  alGuardar,
}: {
  fijo?: { dni: string; nombre: string };
  alGuardar?: () => void;
}) {
  const importar = useMutation(api.grades.importar);
  const [anio, setAnio] = useState(4);
  const [nombre, setNombre] = useState(fijo?.nombre ?? "");
  const [dni, setDni] = useState(fijo?.dni ?? "");
  const [division, setDivision] = useState("");
  const [turno, setTurno] = useState("Mañana");
  const [periodo, setPeriodo] = useState("2026");
  const [orientacion, setOrientacion] = useState("Bachiller en Ciencias Naturales");
  const [inasistencias, setInasistencias] = useState("0");
  const [materias, setMaterias] = useState<Fila[]>(
    materiasIniciales(4).map((item) => ({ nombre: item, nota: "" })),
  );
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  function cambiarAnio(valor: number) {
    setAnio(valor);
    setMaterias(materiasIniciales(valor).map((item) => ({ nombre: item, nota: "" })));
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    setError(null);
    const periodoNumero = Number(periodo);
    const faltas = Number(inasistencias.replace(",", "."));
    if (!Number.isInteger(periodoNumero) || periodoNumero < 1990) {
      setError("El período lectivo tiene que ser un año, por ejemplo 2025.");
      return;
    }
    if (!Number.isFinite(faltas) || faltas < 0) {
      setError("Las inasistencias no son un número válido.");
      return;
    }
    const cargadas: Materia[] = materias
      .filter((fila) => fila.nombre.trim())
      .map((fila) => ({
        nombre: fila.nombre.trim(),
        t1: null,
        t2: null,
        t3: null,
        final: null,
        diciembre: null,
        febrero: null,
        definitiva: notaDe(fila.nota),
        excluir: false,
      }));
    if (!cargadas.some((materia) => materia.definitiva != null)) {
      setError("Cargá al menos una nota entre 1 y 10.");
      return;
    }
    setOcupado(true);
    try {
      await importar({
        boletines: [
          {
            dni: (fijo?.dni ?? dni).replace(/\D/g, ""),
            nombre: (fijo?.nombre ?? nombre).trim(),
            nacimiento: "",
            telefono: "",
            domicilio: "",
            tutor: "",
            anio,
            division: division.trim(),
            turno,
            periodo: periodoNumero,
            ciclo: "",
            orientacion: orientacion.trim(),
            promovido: null,
            promovidoA: "",
            inasistencias: faltas,
            materias: cargadas,
            fuente: "Carga manual",
          },
        ],
      });
      setListo(true);
      alGuardar?.();
      setError(null);
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="formulario" onSubmit={(evento) => void guardar(evento)}>
      <div className="filtros">
        {!fijo && (
          <>
            <label>
              Apellido y nombre
              <input value={nombre} onChange={(evento) => setNombre(evento.target.value)} required />
            </label>
            <label>
              DNI
              <input value={dni} onChange={(evento) => setDni(evento.target.value)} required />
            </label>
          </>
        )}
        <label>
          Año
          <select value={anio} onChange={(evento) => cambiarAnio(Number(evento.target.value))}>
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <option key={item} value={item}>
                {item}° año
              </option>
            ))}
          </select>
        </label>
        <label>
          División
          <input value={division} onChange={(evento) => setDivision(evento.target.value)} placeholder="3ª M" />
        </label>
        <label>
          Turno
          <select value={turno} onChange={(evento) => setTurno(evento.target.value)}>
            <option>Mañana</option>
            <option>Tarde</option>
            <option>Noche</option>
          </select>
        </label>
        <label>
          Período lectivo
          <input value={periodo} onChange={(evento) => setPeriodo(evento.target.value)} required />
        </label>
        <label>
          Orientación
          <input value={orientacion} onChange={(evento) => setOrientacion(evento.target.value)} />
        </label>
        <label>
          Inasistencias
          <input value={inasistencias} onChange={(evento) => setInasistencias(evento.target.value)} />
        </label>
      </div>
      <div className="tabla-caja">
        <table>
          <thead>
            <tr>
              <th>Materia</th>
              <th>Nota definitiva</th>
            </tr>
          </thead>
          <tbody>
            {materias.map((fila, indice) => (
              <tr key={indice}>
                <td>
                  <input
                    value={fila.nombre}
                    onChange={(evento) => {
                      const copia = materias.slice();
                      copia[indice] = { ...fila, nombre: evento.target.value };
                      setMaterias(copia);
                    }}
                  />
                </td>
                <td>
                  <input
                    value={fila.nota}
                    inputMode="decimal"
                    placeholder="7,50"
                    onChange={(evento) => {
                      const copia = materias.slice();
                      copia[indice] = { ...fila, nota: evento.target.value };
                      setMaterias(copia);
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="acciones">
        <button
          className="boton-suave"
          type="button"
          onClick={() => setMaterias([...materias, { nombre: "", nota: "" }])}
        >
          Agregar materia
        </button>
        <button className="boton" type="submit" disabled={ocupado}>
          {ocupado ? "Guardando…" : "Guardar este año"}
        </button>
      </div>
      {error && <p className="alerta">{error}</p>}
      {listo && !error && <p className="nota">Año guardado. El promedio ya está en la ficha del alumno.</p>}
    </form>
  );
}
