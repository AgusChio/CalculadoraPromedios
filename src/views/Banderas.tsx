import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import { Icono } from "../components/Icono.tsx";
import { BANDERAS_COLEGIO, BANDERAS_IGLESIA } from "../lib/promedio.ts";
import { mensajeError } from "../lib/texto.ts";

export function Banderas() {
  const escuela = useQuery(api.escuela.ver);
  const guardar = useMutation(api.escuela.guardarBanderas);
  const [banderas, setBanderas] = useState<string[]>(BANDERAS_COLEGIO);
  const [base, setBase] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const guardadas = escuela?.banderas ?? BANDERAS_COLEGIO;
  const firma = guardadas.join("\n");
  if (escuela && base !== firma) {
    setBase(firma);
    setBanderas(guardadas);
  }

  const usadas = banderas.map((nombre) => nombre.trim()).filter(Boolean);
  const hayCambios = escuela != null && usadas.join("\n") !== guardadas.join("\n");

  async function persistir(lista: string[]) {
    const limpias = lista.map((nombre) => nombre.trim()).filter(Boolean);
    if (limpias.length === 0) {
      setAviso("Tiene que quedar al menos una bandera.");
      return;
    }
    setBanderas(limpias);
    setGuardando(true);
    setAviso(null);
    try {
      await guardar({ banderas: limpias });
      setAviso("Las banderas quedaron guardadas.");
    } catch (causa) {
      setAviso(mensajeError(causa));
    } finally {
      setGuardando(false);
    }
  }

  function mover(indice: number, delta: number) {
    const destino = indice + delta;
    if (destino < 0 || destino >= banderas.length) return;
    const copia = banderas.slice();
    const [item] = copia.splice(indice, 1);
    copia.splice(destino, 0, item);
    setBanderas(copia);
  }

  return (
    <>
      <header className="cabeza">
        <div>
          <h1>Banderas</h1>
          <p className="nota">
            La primera bandera se lleva el mejor promedio, la segunda el que sigue, y así.
            Cada una tiene dos escoltas. El orden se ve en Abanderados.
          </p>
        </div>
      </header>
      <section className="tarjeta editor-banderas">
        <div className="acciones">
          <button className="boton-suave" type="button" onClick={() => void persistir(BANDERAS_COLEGIO)}>
            Argentina, Salta y colegio
          </button>
          <button className="boton-suave" type="button" onClick={() => void persistir(BANDERAS_IGLESIA)}>
            Argentina, Salta e iglesia
          </button>
        </div>
        <ol>
          {banderas.map((nombre, indice) => (
            <li className="linea-bandera" key={indice}>
              <input
                aria-label={`Bandera ${indice + 1}`}
                value={nombre}
                onChange={(evento) => {
                  const copia = banderas.slice();
                  copia[indice] = evento.target.value;
                  setBanderas(copia);
                }}
              />
              <button
                className="boton-suave icono-boton"
                type="button"
                aria-label="Subir bandera"
                disabled={indice === 0}
                onClick={() => mover(indice, -1)}
              >
                ↑
              </button>
              <button
                className="boton-suave icono-boton"
                type="button"
                aria-label="Bajar bandera"
                disabled={indice === banderas.length - 1}
                onClick={() => mover(indice, 1)}
              >
                ↓
              </button>
              <button
                className="boton-suave icono-boton"
                type="button"
                aria-label="Quitar bandera"
                disabled={banderas.length === 1}
                onClick={() => setBanderas(banderas.filter((_, lugar) => lugar !== indice))}
              >
                <Icono nombre="cerrar" />
              </button>
            </li>
          ))}
        </ol>
        <div className="acciones">
          <button
            className="boton-suave"
            type="button"
            disabled={banderas.length >= 8}
            onClick={() => setBanderas([...banderas, "Nueva bandera"])}
          >
            <Icono nombre="mas" />
            Agregar bandera
          </button>
          <button className="boton" type="button" disabled={guardando || !hayCambios} onClick={() => void persistir(banderas)}>
            <Icono nombre="guardar" />
            Guardar banderas
          </button>
        </div>
        {aviso && <p className="nota">{aviso}</p>}
      </section>
    </>
  );
}
