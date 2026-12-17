import {
  CarouselSlide,
  PhotoOrientation,
  SlideBgStyle,
  UploadedPhoto,
} from "../types/carousel";
import { createId } from "./id";

export function detectOrientation(width: number, height: number): PhotoOrientation {
  const ratio = width / Math.max(1, height);
  if (ratio > 1.08) return "Landscape";
  if (ratio < 0.92) return "Portrait";
  return "Square";
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function extractDominantAndThumbnail(img: HTMLImageElement): {
  dominantColor: string;
  aiBase64: string;
} {
  // 1. Dominant color via 24x24 sample
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 24;
  colorCanvas.height = 24;
  const colorCtx = colorCanvas.getContext("2d");
  let dominantColor = "#27272A";

  if (colorCtx) {
    try {
      colorCtx.drawImage(img, 0, 0, 24, 24);
      const { data } = colorCtx.getImageData(0, 0, 24, 24);
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let count = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // Weight midtones slightly higher so pure highlights/shadows don't wash out
        const weight = luma > 25 && luma < 235 ? 2 : 1;
        rSum += r * weight;
        gSum += g * weight;
        bSum += b * weight;
        count += weight;
      }

      if (count > 0) {
        dominantColor = rgbToHex(rSum / count, gSum / count, bSum / count);
      }
    } catch {
      dominantColor = "#27272A";
    }
  }

  // 2. Resized JPEG thumbnail for Gemini Vision (max 640px)
  const maxDim = 640;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const thumbW = Math.max(1, Math.round(img.naturalWidth * scale));
  const thumbH = Math.max(1, Math.round(img.naturalHeight * scale));

  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const thumbCtx = thumbCanvas.getContext("2d");
  let aiBase64 = "";

  if (thumbCtx) {
    thumbCtx.imageSmoothingEnabled = true;
    thumbCtx.imageSmoothingQuality = "high";
    thumbCtx.drawImage(img, 0, 0, thumbW, thumbH);
    const dataUrl = thumbCanvas.toDataURL("image/jpeg", 0.78);
    aiBase64 = dataUrl.split(",")[1] || "";
  }

  return { dominantColor, aiBase64 };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      if (typeof img.decode === "function") {
        try {
          await img.decode();
        } catch {
          // Some browsers throw on decode for SVG/blob even when loaded cleanly
        }
      }
      resolve(img);
    };
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

export async function processUploadedFile(file: File): Promise<UploadedPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const { dominantColor, aiBase64 } = extractDominantAndThumbnail(img);

    return {
      id: createId("photo"),
      fileName: file.name,
      url: objectUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
      orientation: detectOrientation(img.naturalWidth, img.naturalHeight),
      dominantColor,
      aiBase64,
      aiMimeType: "image/jpeg",
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function processSampleImage(
  url: string,
  fileName: string
): Promise<UploadedPhoto> {
  const img = await loadImageElement(url);
  const { dominantColor, aiBase64 } = extractDominantAndThumbnail(img);

  return {
    id: createId("photo"),
    fileName,
    url,
    width: img.naturalWidth,
    height: img.naturalHeight,
    orientation: detectOrientation(img.naturalWidth, img.naturalHeight),
    dominantColor,
    aiBase64,
    aiMimeType: "image/jpeg",
  };
}

export function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function resolveSlideBgColor(
  slide: Pick<CarouselSlide, "bgStyle" | "customBgColor" | "photoSlots">,
  photosMap: Map<string, UploadedPhoto>
): string {
  const style: SlideBgStyle = slide.bgStyle;
  if (style === "white") return "#FAF9F6";
  if (style === "black") return "#0E0E11";
  if (style === "cream") return "#F3ECE0";
  if (style === "custom") return slide.customBgColor || "#18181B";

  // dominant
  const primarySlot = slide.photoSlots[0];
  const photo = primarySlot ? photosMap.get(primarySlot.photoId) : undefined;
  return photo?.dominantColor || "#22201E";
}

export function getSuggestedTextColor(bgHex: string, hasImageOverlay: boolean): string {
  if (hasImageOverlay) return "#FFFFFF";
  return hexLuminance(bgHex) > 0.52 ? "#141416" : "#F5F5F4";
}
