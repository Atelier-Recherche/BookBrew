/**
 * Worker PDF.js embarqué au build (pas d'asset release séparé — le store n'installe
 * que main.js / manifest.json / styles.css).
 */
import workerSource from "pdfjs-dist/build/pdf.worker.min.mjs";

let blobUrl: string | null = null;

/** URI blob:// du worker PDF.js (créé une seule fois). */
export function getEmbeddedPdfWorkerUrl(): string {
  if (blobUrl) return blobUrl;
  const src = typeof workerSource === "string" ? workerSource : String(workerSource);
  const blob = new Blob([src], { type: "text/javascript" });
  blobUrl = URL.createObjectURL(blob);
  return blobUrl;
}
