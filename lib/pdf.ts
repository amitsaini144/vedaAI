"use client";

let pdfjsLibPromise: Promise<typeof import("pdfjs-dist")> | null = null;

function loadPdfjs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import("pdfjs-dist").then((pdfjsLib) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
      return pdfjsLib;
    });
  }
  return pdfjsLibPromise;
}

export type RasterizedPage = {
  dataUrl: string;
  width: number;
  height: number;
};

const MAX_PAGE_WIDTH = 1600;
const JPEG_QUALITY = 0.85;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function rasterizePdf(file: File): Promise<RasterizedPage[]> {
  const pdfjsLib = await loadPdfjs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pages: RasterizedPage[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = MAX_PAGE_WIDTH / baseViewport.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not get 2D canvas context");

    await page.render({ canvasContext: context, viewport, canvas }).promise;

    pages.push({
      dataUrl: canvas.toDataURL("image/jpeg", JPEG_QUALITY),
      width: canvas.width,
      height: canvas.height,
    });
  }

  return pages;
}

export async function rasterizeImage(file: File): Promise<RasterizedPage[]> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await loadImage(dataUrl);
  const { naturalWidth: width, naturalHeight: height } = img;

  if (width <= MAX_PAGE_WIDTH) {
    return [{ dataUrl, width, height }];
  }

  const scale = MAX_PAGE_WIDTH / width;
  const canvas = document.createElement("canvas");
  canvas.width = MAX_PAGE_WIDTH;
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not get 2D canvas context");
  context.drawImage(img, 0, 0, canvas.width, canvas.height);

  return [
    {
      dataUrl: canvas.toDataURL("image/jpeg", JPEG_QUALITY),
      width: canvas.width,
      height: canvas.height,
    },
  ];
}

export async function rasterizeFile(file: File): Promise<RasterizedPage[]> {
  if (file.type === "application/pdf") {
    return rasterizePdf(file);
  }
  if (file.type.startsWith("image/")) {
    return rasterizeImage(file);
  }
  throw new Error(`Unsupported file type: ${file.type}`);
}
