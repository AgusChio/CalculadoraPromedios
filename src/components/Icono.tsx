const COMUN = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function trazo(d: string) {
  return <path d={d} />;
}

const DIBUJOS = {
  medalla: (
    <>
      <circle cx="12" cy="9" r="4" />
      {trazo("M9.2 12.6 7.2 20.5 12 17.6l4.8 2.9-2-7.9")}
    </>
  ),
  bandera: (
    <>
      {trazo("M5 3.5v17")}
      {trazo("M5 4.5h11.5L14 8l2.5 3.5H5")}
    </>
  ),
  personas: (
    <>
      <circle cx="9" cy="8" r="3" />
      {trazo("M3.5 19.5c.6-3 2.6-4.5 5.5-4.5s4.9 1.5 5.5 4.5")}
      <circle cx="17" cy="9" r="2.2" />
      {trazo("M16 14.4c1.8.3 3.2 1.4 3.9 3.4")}
    </>
  ),
  subir: (
    <>
      {trazo("M14 3.5H7.5A2 2 0 0 0 5.5 5.5v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9z")}
      {trazo("M14 3.5V8h4.5")}
      {trazo("M12 16.5V11")}
      {trazo("M9.4 13.4 12 10.8l2.6 2.6")}
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      {trazo("M5.2 19.2c1.1-3 3.3-4.5 6.8-4.5s5.7 1.5 6.8 4.5")}
    </>
  ),
  salir: (
    <>
      {trazo("M10 7V5.5A1.5 1.5 0 0 1 11.5 4H19v16h-7.5A1.5 1.5 0 0 1 10 18.5V17")}
      {trazo("M4 12h10")}
      {trazo("M7.2 8.8 4 12l3.2 3.2")}
    </>
  ),
  entrar: (
    <>
      {trazo("M10 7V5.5A1.5 1.5 0 0 1 11.5 4H19v16h-7.5A1.5 1.5 0 0 1 10 18.5V17")}
      {trazo("M4 12h10")}
      {trazo("M11 8.8 14.2 12 11 15.2")}
    </>
  ),
  candado: (
    <>
      <rect x="6" y="11" width="12" height="9" rx="2" />
      {trazo("M8.2 11V8.2a3.8 3.8 0 0 1 7.6 0V11")}
    </>
  ),
  imprimir: (
    <>
      {trazo("M8 8V3.8h8V8")}
      {trazo("M6.5 16.5H4.8A1.8 1.8 0 0 1 3 14.7v-3.2A2.5 2.5 0 0 1 5.5 9h13A2.5 2.5 0 0 1 21 11.5v3.2a1.8 1.8 0 0 1-1.8 1.8h-1.7")}
      <rect x="7" y="14" width="10" height="6.2" rx="1" />
    </>
  ),
  buscar: (
    <>
      <circle cx="11" cy="11" r="6" />
      {trazo("M20 20l-3.6-3.6")}
    </>
  ),
  libro: (
    <>
      {trazo("M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z")}
      {trazo("M4 5.5V21.5")}
    </>
  ),
  guardar: (
    <>
      {trazo("M5 4.5h11l3 3V19.5H5z")}
      {trazo("M8 4.5v5h7")}
      {trazo("M8 19.5v-5.5h8v5.5")}
    </>
  ),
  basura: (
    <>
      {trazo("M4.5 7h15")}
      {trazo("M9 7V5h6v2")}
      {trazo("M7.2 7l.8 12.2h8L16.8 7")}
      {trazo("M10 11v5.5")}
      {trazo("M14 11v5.5")}
    </>
  ),
  escuela: (
    <>
      {trazo("M3.5 20.5V10.2L12 4l8.5 6.2v10.3")}
      {trazo("M9.5 20.5v-6h5v6")}
    </>
  ),
  volver: (
    <>
      {trazo("M19 12H6")}
      {trazo("M11 7 6 12l5 5")}
    </>
  ),
  lapiz: (
    <>
      {trazo("M4 20h4L18.2 9.8l-4-4L4 16z")}
      {trazo("M12.2 7.8l4 4")}
    </>
  ),
  cerrar: (
    <>
      {trazo("M6 6l12 12")}
      {trazo("M18 6 6 18")}
    </>
  ),
  mas: (
    <>
      {trazo("M12 5v14")}
      {trazo("M5 12h14")}
    </>
  ),
};

export type NombreIcono = keyof typeof DIBUJOS;

export function Icono({
  nombre,
  tamano = 18,
}: {
  nombre: NombreIcono;
  tamano?: number;
}) {
  return (
    <svg
      className="icono"
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...COMUN}
    >
      {DIBUJOS[nombre]}
    </svg>
  );
}
