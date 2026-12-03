import { getDocument, GlobalWorkerOptions, VerbosityLevel } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { parseBoletinItems, type ResultadoPagina, type Texto } from "./boletin.ts";

GlobalWorkerOptions.workerSrc = workerSrc;

export async function leerPdf(
  data: ArrayBuffer,
  fuente: string,
  alProgreso?: (pagina: number, total: number) => void,
): Promise<ResultadoPagina[]> {
  const tarea = getDocument({ data: new Uint8Array(data), verbosity: VerbosityLevel.ERRORS });
  const doc = await tarea.promise;
  const resultados: ResultadoPagina[] = [];
  for (let pagina = 1; pagina <= doc.numPages; pagina += 1) {
    const page = await doc.getPage(pagina);
    const content = await page.getTextContent();
    const items: Texto[] = [];
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      items.push({
        x: item.transform[4],
        y: item.transform[5],
        s: item.str.trim(),
      });
    }
    resultados.push(parseBoletinItems(items, fuente, pagina));
    alProgreso?.(pagina, doc.numPages);
  }
  return resultados;
}
