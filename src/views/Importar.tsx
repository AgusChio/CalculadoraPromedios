import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import type { BoletinLeido, ResultadoPagina } from "../lib/boletin.ts";
import { leerPdf } from "../lib/pdf.ts";
import { etiquetaAnio, fmtNota } from "../lib/promedio.ts";
import { mensajeError, tandas } from "../lib/texto.ts";
import { FormularioAnio } from "./FormularioAnio.tsx";

export function Importar() {
  const importar = useMutation(api.grades.importar);
  const borrarCurso = useMutation(api.grades.borrarCurso);
  const alumnos = useQuery(api.grades.listar);
  const [paginas, setPaginas] = useState<ResultadoPagina[]>([]);
  const [progreso, setProgreso] = useState("");
  const [resultado, setResultado] = useState("");
  const [avisoCurso, setAvisoCurso] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [encima, setEncima] = useState(false);
  const [manual, setManual] = useState(false);

  async function leerArchivos(lista: FileList | File[]) {
    const archivos = [...lista].filter((archivo) => archivo.type === "application/pdf" || archivo.name.toLowerCase().endsWith(".pdf"));
    if (archivos.length === 0) {
      setError("Elegí archivos PDF del boletín digital.");
      return;
    }
    setOcupado(true);
    setError(null);
    setResultado("");
    const leidas: ResultadoPagina[] = [];
    try {
      for (const archivo of archivos) {
        const buffer = await archivo.arrayBuffer();
        const delArchivo = await leerPdf(buffer, archivo.name, (pagina, total) => {
          setProgreso(`${archivo.name}: página ${pagina} de ${total}`);
        });
        leidas.push(...delArchivo);
      }
      setPaginas(leidas);
      setProgreso("");
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function guardar() {
    const validos = paginas.flatMap((pagina) => (pagina.ok ? [pagina.boletin] : []));
    if (validos.length === 0) return;
    setOcupado(true);
    setError(null);
    try {
      let nuevos = 0;
      let actualizados = 0;
      let alumnos = 0;
      const grupos = tandas(validos, 20);
      for (let indice = 0; indice < grupos.length; indice += 1) {
        setProgreso(`Guardando grupo ${indice + 1} de ${grupos.length}`);
        const respuesta = await importar({
          boletines: grupos[indice].map(paraGuardar),
        });
        nuevos += respuesta.aniosNuevos;
        actualizados += respuesta.aniosActualizados;
        alumnos += respuesta.alumnos;
      }
      setResultado(
        `Listo. ${nuevos} años nuevos, ${actualizados} actualizados, en ${alumnos} fichas de esta tanda.`,
      );
      setProgreso("");
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  async function borrarAnio(anio: number) {
    const cantidad = alumnos?.filter((alumno) => alumno.aniosCargados.includes(anio)).length ?? 0;
    if (cantidad === 0) return;
    const confirma = window.confirm(
      `¿Borrar ${etiquetaAnio(anio)} de los ${cantidad} alumnos de esta cuenta?`,
    );
    if (!confirma) return;
    setOcupado(true);
    setError(null);
    setAvisoCurso("");
    try {
      const respuesta = await borrarCurso({ anio });
      setAvisoCurso(
        `Se borró ${etiquetaAnio(anio)}: ${respuesta.boletines} boletines. ${respuesta.alumnosBorrados} alumnos no tenían otros años y se eliminaron.`,
      );
    } catch (causa) {
      setError(mensajeError(causa));
    } finally {
      setOcupado(false);
    }
  }

  const validos = paginas.filter((pagina): pagina is { ok: true; boletin: BoletinLeido } => pagina.ok);
  const fallos = paginas.filter((pagina) => !pagina.ok);

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>Cargar boletines</h1>
          <p className="nota">
            Subí el PDF del boletín digital de Salta, el que trae un alumno por página.
            Si volvés a subir el mismo año y período, se actualiza. El DNI junta los años del mismo alumno en esta cuenta.
          </p>
        </div>
      </header>
      <div
        className={encima ? "zona encima" : "zona"}
        onDragOver={(evento) => {
          evento.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(evento) => {
          evento.preventDefault();
          setEncima(false);
          if (evento.dataTransfer.files.length > 0) void leerArchivos(evento.dataTransfer.files);
        }}
      >
        <Icono nombre="subir" tamano={32} />
        <strong>Soltá los PDF acá</strong>
        <p className="nota">Podés subir varios cursos juntos, por ejemplo 1° 1ra y 4° 3ra.</p>
        <label className="boton">
          <Icono nombre="subir" />
          Elegir PDF
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(evento) => {
              if (evento.target.files) void leerArchivos(evento.target.files);
              evento.target.value = "";
            }}
          />
        </label>
      </div>
      {progreso && <p className="nota">{progreso}</p>}
      {error && <p className="alerta">{error}</p>}
      {resultado && <p className="tarjeta">{resultado}</p>}
      {avisoCurso && <p className="tarjeta">{avisoCurso}</p>}
      <section className="tarjeta">
        <h2><Icono nombre="basura" /> Borrar un curso completo</h2>
        <p className="nota">
          Borra ese año de todos los alumnos de esta cuenta. Los otros años del mismo alumno quedan.
        </p>
        <div className="acciones">
          {[1, 2, 3, 4, 5, 6].map((anio) => {
            const cantidad = alumnos?.filter((alumno) => alumno.aniosCargados.includes(anio)).length ?? 0;
            return (
              <button
                className="boton-peligro"
                type="button"
                key={anio}
                disabled={ocupado || cantidad === 0}
                onClick={() => void borrarAnio(anio)}
              >
                <Icono nombre="basura" />
                Borrar {etiquetaAnio(anio)}
                {cantidad > 0 ? ` (${cantidad})` : ""}
              </button>
            );
          })}
        </div>
      </section>
      {paginas.length > 0 && (
        <section className="tarjeta">
          <div className="resumen-import">
            <span>{validos.length} boletines leídos</span>
            <span>{fallos.length} páginas con error</span>
            <span>
              {validos.reduce((suma, pagina) => suma + pagina.boletin.avisos.length, 0)} avisos
            </span>
          </div>
          <div className="acciones">
            <button className="boton" type="button" disabled={ocupado || validos.length === 0} onClick={() => void guardar()}>
              <Icono nombre="guardar" />
              Guardar en la base
            </button>
            <button className="boton-suave" type="button" onClick={() => setPaginas([])}>
              <Icono nombre="cerrar" />
              Descartar
            </button>
          </div>
          {fallos.length > 0 && (
            <div className="lista-errores">
              {fallos.slice(0, 8).map((pagina) => (
                <span key={`${pagina.fuente}-${pagina.pagina}`}>
                  {pagina.fuente}, página {pagina.pagina}: {pagina.error}
                </span>
              ))}
            </div>
          )}
          <div className="tabla-caja">
            <table>
              <thead>
                <tr>
                  <th>Alumno</th>
                  <th>Curso</th>
                  <th>Período</th>
                  <th>Promedio</th>
                  <th>Inasistencias</th>
                  <th>Avisos</th>
                </tr>
              </thead>
              <tbody>
                {validos.slice(0, 12).map((pagina) => (
                  <tr key={`${pagina.boletin.fuente}-${pagina.boletin.pagina}`}>
                    <td>
                      {pagina.boletin.nombre}
                      <div className="nota">DNI {pagina.boletin.dni}</div>
                    </td>
                    <td>
                      {pagina.boletin.anio}° {pagina.boletin.division}
                    </td>
                    <td>{pagina.boletin.periodo}</td>
                    <td>{fmtNota(pagina.boletin.promedio)}</td>
                    <td>{fmtNota(pagina.boletin.inasistencias)}</td>
                    <td>{pagina.boletin.avisos.length === 0 ? "—" : pagina.boletin.avisos[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {validos.length > 12 && <p className="nota">Se muestran 12 de {validos.length}. Se guardan todos.</p>}
        </section>
      )}
      <section className="tarjeta">
        <div className="fila">
          <h2>Cargar un año a mano</h2>
          <button className="boton-suave" type="button" onClick={() => setManual((valor) => !valor)}>
            <Icono nombre={manual ? "cerrar" : "lapiz"} />
            {manual ? "Ocultar" : "Abrir formulario"}
          </button>
        </div>
        <p className="nota">Sirve para un año viejo que no está en PDF. Después lo ves en Alumnos.</p>
        {manual && <FormularioAnio />}
      </section>
    </>
  );
}

function paraGuardar(boletin: BoletinLeido) {
  return {
    dni: boletin.dni,
    nombre: boletin.nombre,
    nacimiento: boletin.nacimiento,
    telefono: boletin.telefono,
    domicilio: boletin.domicilio,
    tutor: boletin.tutor,
    anio: boletin.anio,
    division: boletin.division,
    turno: boletin.turno,
    periodo: boletin.periodo,
    ciclo: boletin.ciclo,
    orientacion: boletin.orientacion,
    promovido: boletin.promovido,
    promovidoA: boletin.promovidoA,
    inasistencias: boletin.inasistencias,
    materias: boletin.materias,
    fuente: boletin.fuente,
  };
}
