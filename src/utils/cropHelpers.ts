import { NormalizedCrop, PhotoSlot } from "../types/carousel";

/**
 * Computes the maximum crop rectangle (normalized 0..1) on an image of size
 * (imgW, imgH) that matches targetAspect (boxW / boxH), centered at (centerX, centerY)
 * and scaled down by 1 / zoomScale (>= 1).
 */
export function fitCropToAspect(
  imgW: number,
  imgH: number,
  targetAspect: number,
  centerX = 0.5,
  centerY = 0.5,
  zoomScale = 1
): NormalizedCrop {
  const safeImgW = Math.max(1, imgW);
  const safeImgH = Math.max(1, imgH);
  const imgAspect = safeImgW / safeImgH;

  let maxW = 1;
  let maxH = 1;
  if (imgAspect > targetAspect) {
    // Image is wider than slot -> height is full (1), width is narrower
    maxH = 1;
    maxW = targetAspect / imgAspect;
  } else {
    // Image is taller than slot -> width is full (1), height is shorter
    maxW = 1;
    maxH = imgAspect / targetAspect;
  }

  const safeZoom = Math.max(1, Math.min(4, zoomScale));
  const w = Math.max(0.12, Math.min(1, maxW / safeZoom));
  const h = Math.max(0.12, Math.min(1, maxH / safeZoom));

  const x = Math.max(0, Math.min(1 - w, centerX - w / 2));
  const y = Math.max(0, Math.min(1 - h, centerY - h / 2));

  return { x, y, w, h };
}

/**
 * Converts a PhotoSlot's current framing (either customCrop or focusX/focusY/zoom)
 * into a starting NormalizedCrop for the visual Crop Studio modal.
 */
export function getInitialCropFromSlot(
  slot: PhotoSlot,
  imgW: number,
  imgH: number,
  boxW: number,
  boxH: number
): NormalizedCrop {
  const targetAspect = Math.max(0.05, boxW / Math.max(1, boxH));
  if (slot.customCrop) {
    // Ensure customCrop respects current box aspect ratio cleanly
    const cx = slot.customCrop.x + slot.customCrop.w / 2;
    const cy = slot.customCrop.y + slot.customCrop.h / 2;
    const base = fitCropToAspect(imgW, imgH, targetAspect, 0.5, 0.5, 1);
    const zoomScale = Math.max(1, Math.min(4, base.w / Math.max(0.05, slot.customCrop.w)));
    return fitCropToAspect(imgW, imgH, targetAspect, cx, cy, zoomScale);
  }

  const base = fitCropToAspect(imgW, imgH, targetAspect, 0.5, 0.5, 1);
  const zoomScale = Math.max(1, slot.zoom);
  const w = base.w / zoomScale;
  const h = base.h / zoomScale;

  // Approximate center from focusX/focusY and panX/panY
  const fx = Math.max(0, Math.min(100, slot.focusX)) / 100;
  const fy = Math.max(0, Math.min(100, slot.focusY)) / 100;
  const rawX = fx * (1 - w) - (slot.panX / 100) * w;
  const rawY = fy * (1 - h) - (slot.panY / 100) * h;

  const x = Math.max(0, Math.min(1 - w, rawX));
  const y = Math.max(0, Math.min(1 - h, rawY));
  return { x, y, w, h };
}
