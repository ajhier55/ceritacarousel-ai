import JSZip from "jszip";
import { CarouselSlide, PhotoSlot, UploadedPhoto } from "../types/carousel";
import {
  ensureGoogleFontLoaded,
  isSingleWeightDisplayFont,
} from "./fontLoader";
import { resolveSlideBgColor } from "./imageHelpers";
import {
  computeSlideGeometry,
  getAdjustedPhotoRects,
  Rect,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from "./layoutEngine";

function loadImageForExport(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = async () => {
      if (typeof img.decode === "function") {
        try {
          await img.decode();
        } catch {
          // Safe fallback if decode rejects on already-loaded image
        }
      }
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (radius <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawPhotoInRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  rect: Rect,
  slot: PhotoSlot
) {
  ctx.save();
  drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.clip();

  if (slot.fit === "cover" && slot.customCrop) {
    const sx = Math.max(0, slot.customCrop.x) * img.naturalWidth;
    const sy = Math.max(0, slot.customCrop.y) * img.naturalHeight;
    const sw = Math.max(1, slot.customCrop.w * img.naturalWidth);
    const sh = Math.max(1, slot.customCrop.h * img.naturalHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
    return;
  }

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = rect.w / Math.max(1, rect.h);

  let baseW = rect.w;
  let baseH = rect.h;

  if (slot.fit === "cover") {
    if (imgRatio > boxRatio) {
      baseH = rect.h;
      baseW = baseH * imgRatio;
    } else {
      baseW = rect.w;
      baseH = baseW / imgRatio;
    }
  } else {
    if (imgRatio > boxRatio) {
      baseW = rect.w;
      baseH = baseW / imgRatio;
    } else {
      baseH = rect.h;
      baseW = baseH * imgRatio;
    }
  }

  const zoomedW = baseW * slot.zoom;
  const zoomedH = baseH * slot.zoom;

  const fx = Math.max(0, Math.min(100, slot.focusX)) / 100;
  const fy = Math.max(0, Math.min(100, slot.focusY)) / 100;

  let drawX = rect.x + (rect.w - zoomedW) * fx;
  let drawY = rect.y + (rect.h - zoomedH) * fy;

  drawX += (slot.panX / 100) * rect.w;
  drawY += (slot.panY / 100) * rect.h;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, drawX, drawY, zoomedW, zoomedH);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text.trim()) return [];
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    let currentLine = "";
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
  }
  return lines;
}

export async function renderSlideToBlob(
  slide: CarouselSlide,
  photosMap: Map<string, UploadedPhoto>,
  scale: 1 | 2 | 3 = 2,
  prevSlide?: CarouselSlide | null,
  slideIndex = 0,
  totalSlides = 1
): Promise<Blob> {
  await ensureGoogleFontLoaded(slide.fontFamily);
  await Promise.race([
    document.fonts.ready,
    new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = SLIDE_WIDTH * scale;
  canvas.height = SLIDE_HEIGHT * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Gagal menginisialisasi Canvas 2D untuk ekspor.");

  ctx.scale(scale, scale);

  const bgColor = resolveSlideBgColor(slide, photosMap);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);

  // 1. Background foto + sambungan slide sebelum/sesudahnya + skala/offset + blur + dim overlay
  if (slide.bgPhotoId) {
    const bgPhoto = photosMap.get(slide.bgPhotoId);
    if (bgPhoto) {
      try {
        const bgImg = await loadImageForExport(bgPhoto.url);
        const blurPx = slide.bgPhotoBlur ?? 14;
        const dimOpacity = slide.bgPhotoDim ?? 0.35;
        const bgScale = slide.bgPhotoScale ?? 1;
        const bgOffsetX = slide.bgPhotoOffsetX ?? 0;
        const bgOffsetY = slide.bgPhotoOffsetY ?? 0;

        const spanPrev = Boolean(slide.bgSpanPrev && slideIndex > 0);
        const spanNext = Boolean(
          slide.bgSpanNext && slideIndex < totalSlides - 1
        );
        const spanCount = 1 + (spanPrev ? 1 : 0) + (spanNext ? 1 : 0);
        const spanLeftPx = spanPrev ? -SLIDE_WIDTH : 0;
        const spanWidthPx = SLIDE_WIDTH * spanCount;

        const baseBlurScale = 1 + blurPx * 0.008;
        const translateXPx = (bgOffsetX / 100) * (SLIDE_WIDTH * 0.5);
        const translateYPx = (bgOffsetY / 100) * (SLIDE_HEIGHT * 0.5);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
        ctx.clip();

        if (blurPx > 0) {
          ctx.filter = `blur(${blurPx}px)`;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        const centerX = spanLeftPx + spanWidthPx / 2 + translateXPx;
        const centerY = SLIDE_HEIGHT / 2 + translateYPx;
        const drawW = spanWidthPx * bgScale * baseBlurScale;
        const drawH = SLIDE_HEIGHT * bgScale * baseBlurScale;

        drawCoverImage(
          ctx,
          bgImg,
          centerX - drawW / 2,
          centerY - drawH / 2,
          drawW,
          drawH
        );
        ctx.restore();

        ctx.save();
        ctx.fillStyle = `rgba(10, 10, 12, ${dimOpacity})`;
        ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
        ctx.restore();
      } catch {
        // Lewati jika background foto gagal dimuat
      }
    }
  }

  const geometry = computeSlideGeometry(slide);
  const photoRects = getAdjustedPhotoRects(slide, geometry.photoRects);
  const collageOffsetX = slide.collageOffsetX ?? 0;
  const collageOffsetY = slide.collageOffsetY ?? 0;
  const collageRotation = slide.collageRotation ?? 0;

  // Polaroid card mat surface when polaroid-classic is active
  if (geometry.polaroidCard) {
    const card = geometry.polaroidCard;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    drawRoundedRectPath(ctx, card.x, card.y, card.w, card.h, card.radius);
    ctx.fillStyle = "#FAF8F3";
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, card.x, card.y, card.w, card.h, card.radius);
    ctx.strokeStyle = "rgba(20, 20, 22, 0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // If previous slide was a seamless-bridge, subtly carry its horizon line across
  if (prevSlide?.layoutType === "seamless-bridge" && prevSlide.seamlessOverlay) {
    ctx.save();
    ctx.strokeStyle = "rgba(242, 183, 5, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, Math.round(SLIDE_HEIGHT * 0.17));
    ctx.lineTo(140, Math.round(SLIDE_HEIGHT * 0.17));
    ctx.stroke();
    ctx.restore();
  }

  // Draw seamless peek strips if present (ikut bergeser bersama kolase)
  if (slide.seamlessOverlay && geometry.peekRects?.length) {
    for (const peek of geometry.peekRects) {
      const slotIdx = peek.slotIndex ?? 0;
      const slot = slide.photoSlots[slotIdx] || slide.photoSlots[0];
      const photo = slot ? photosMap.get(slot.photoId) : undefined;
      if (slot && photo) {
        const img = await loadImageForExport(photo.url);
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawPhotoInRect(
          ctx,
          img,
          {
            ...peek,
            x: peek.x + collageOffsetX,
            y: peek.y + collageOffsetY,
          },
          {
            ...slot,
            fit: "cover",
            customCrop: undefined,
            zoom: 1,
            panX: 0,
            panY: 0,
          }
        );
        ctx.restore();
      }
    }
  }

  // Draw photos with collage transform + custom frame adjustments applied
  ctx.save();
  if (collageOffsetX !== 0 || collageOffsetY !== 0 || collageRotation !== 0) {
    ctx.translate(SLIDE_WIDTH / 2 + collageOffsetX, SLIDE_HEIGHT / 2 + collageOffsetY);
    if (collageRotation !== 0) {
      ctx.rotate((collageRotation * Math.PI) / 180);
    }
    ctx.translate(-SLIDE_WIDTH / 2, -SLIDE_HEIGHT / 2);
  }

  for (let i = 0; i < photoRects.length; i++) {
    const rect = photoRects[i];
    const slot = slide.photoSlots[i];
    const photo = slot ? photosMap.get(slot.photoId) : undefined;
    if (slot && photo) {
      const frameAdj = slide.frameAdjustments?.[slot.id];
      const adjustedRect: Rect = {
        ...rect,
        x: rect.x + (frameAdj?.offsetX ?? 0),
        y: rect.y + (frameAdj?.offsetY ?? 0),
        radius: frameAdj?.radius ?? rect.radius,
      };
      const img = await loadImageForExport(photo.url);
      drawPhotoInRect(ctx, img, adjustedRect, slot);
    }
  }
  ctx.restore();

  // Draw scrim if overlay layout
  if (geometry.textBox.hasScrim && (slide.headline.trim() || slide.quote.trim())) {
    const mainRect = photoRects[0];
    if (mainRect) {
      const rx = mainRect.x + collageOffsetX;
      const ry = mainRect.y + collageOffsetY;
      ctx.save();
      drawRoundedRectPath(ctx, rx, ry, mainRect.w, mainRect.h, mainRect.radius);
      ctx.clip();

      const scrimTop = ry + mainRect.h * 0.42;
      const grad = ctx.createLinearGradient(0, scrimTop, 0, ry + mainRect.h);
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(0.55, "rgba(0, 0, 0, 0.52)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0.84)");
      ctx.fillStyle = grad;
      ctx.fillRect(rx, scrimTop, mainRect.w, ry + mainRect.h - scrimTop);
      ctx.restore();
    }
  }

  // Seamless editorial connecting line / overlay accent
  if (slide.seamlessOverlay && geometry.bridgeLineY !== null) {
    ctx.save();
    const isDarkBg = bgColor === "#0E0E11" || geometry.textBox.hasScrim;
    ctx.strokeStyle =
      slide.layoutType === "seamless-bridge"
        ? "rgba(242, 183, 5, 0.8)"
        : isDarkBg
          ? "rgba(255, 255, 255, 0.28)"
          : "rgba(20, 20, 22, 0.18)";
    ctx.lineWidth = slide.layoutType === "seamless-bridge" ? 2.5 : 1.5;
    ctx.beginPath();
    if (slide.layoutType === "seamless-bridge") {
      ctx.moveTo(SLIDE_WIDTH - 220, geometry.bridgeLineY);
      ctx.lineTo(SLIDE_WIDTH, geometry.bridgeLineY);
    } else {
      ctx.moveTo(40, geometry.bridgeLineY);
      ctx.lineTo(SLIDE_WIDTH - 40, geometry.bridgeLineY);
    }
    ctx.stroke();

    if (slide.layoutType === "seamless-bridge") {
      ctx.fillStyle = "rgba(242, 183, 5, 0.9)";
      ctx.beginPath();
      ctx.arc(SLIDE_WIDTH - 220, geometry.bridgeLineY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw main typography
  const { textBox } = geometry;
  const headlineText = slide.headline.trim();
  const quoteText = slide.quote.trim();

  if (headlineText || quoteText) {
    ctx.save();
    ctx.fillStyle = slide.textColor;
    ctx.textBaseline = "top";
    ctx.textAlign = slide.textAlign;

    const anchorX =
      slide.textAlign === "left"
        ? textBox.x
        : slide.textAlign === "center"
          ? textBox.x + textBox.w / 2
          : textBox.x + textBox.w;

    const headlineFontSize = slide.headlineSize;
    const headlineLineHeight = Math.round(headlineFontSize * 1.14);
    const quoteFontSize = slide.quoteSize;
    const quoteLineHeight = Math.round(quoteFontSize * 1.48);

    const headlineFontWeight = isSingleWeightDisplayFont(slide.fontFamily)
      ? "400"
      : "700";

    ctx.font = `${headlineFontWeight} ${headlineFontSize}px "${slide.fontFamily}", Georgia, serif`;
    const headlineLines = wrapTextLines(ctx, headlineText, textBox.w);

    const quoteFont = [
      "Caveat",
      "Cormorant Garamond",
      "Lora",
      "Kalam",
      "JetBrains Mono",
      "Space Mono",
      "Courier Prime",
    ].includes(slide.fontFamily)
      ? slide.fontFamily
      : "Plus Jakarta Sans";
    ctx.font = `400 ${quoteFontSize}px "${quoteFont}", sans-serif`;
    const quoteLines = wrapTextLines(ctx, quoteText, textBox.w);

    const gapBetween = headlineLines.length > 0 && quoteLines.length > 0 ? 18 : 0;
    const totalTextH =
      headlineLines.length * headlineLineHeight +
      gapBetween +
      quoteLines.length * quoteLineHeight;

    let startY = textBox.y;
    if (textBox.verticalAnchor === "bottom") {
      startY = textBox.y + Math.max(0, textBox.h - totalTextH);
    } else if (textBox.verticalAnchor === "center") {
      startY = textBox.y + Math.max(0, (textBox.h - totalTextH) / 2);
    }

    const offsetX = slide.textOffsetX ?? 0;
    const offsetY = slide.textOffsetY ?? 0;
    const rotationDeg = slide.textRotation ?? 0;
    if (offsetX !== 0 || offsetY !== 0 || rotationDeg !== 0) {
      const textCenterX = textBox.x + textBox.w / 2;
      const textCenterY = startY + totalTextH / 2;
      ctx.translate(textCenterX + offsetX, textCenterY + offsetY);
      if (rotationDeg !== 0) {
        ctx.rotate((rotationDeg * Math.PI) / 180);
      }
      ctx.translate(-textCenterX, -textCenterY);
    }

    if (geometry.textBox.hasScrim) {
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;
    }

    ctx.font = `${headlineFontWeight} ${headlineFontSize}px "${slide.fontFamily}", Georgia, serif`;
    let cursorY = startY;
    for (const line of headlineLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += headlineLineHeight;
    }

    cursorY += gapBetween;

    ctx.globalAlpha = 0.88;
    ctx.font = `400 ${quoteFontSize}px "${quoteFont}", sans-serif`;
    for (const line of quoteLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += quoteLineHeight;
    }

    ctx.restore();
  }

  // 2. Teks tambahan bebas
  for (const item of slide.customTexts ?? []) {
    if (!item.text.trim()) continue;
    await ensureGoogleFontLoaded(item.fontFamily);
    ctx.save();
    ctx.translate(item.x, item.y);
    if (item.rotation) {
      ctx.rotate((item.rotation * Math.PI) / 180);
    }
    ctx.font = `600 ${item.fontSize}px "${item.fontFamily}", sans-serif`;
    ctx.fillStyle = item.color;
    ctx.textAlign = item.align ?? "center";
    ctx.textBaseline = "middle";
    const lines = wrapTextLines(ctx, item.text, SLIDE_WIDTH - 120);
    const lineH = Math.round(item.fontSize * 1.25);
    const totalH = lines.length * lineH;
    let cy = -totalH / 2 + lineH / 2;
    for (const line of lines) {
      ctx.fillText(line, 0, cy);
      cy += lineH;
    }
    ctx.restore();
  }

  // 3. Gambar / logo sosial media / stiker
  for (const imgItem of slide.overlayImages ?? []) {
    try {
      const overlayImg = await loadImageForExport(imgItem.src);
      ctx.save();
      ctx.globalAlpha = imgItem.opacity ?? 1;
      ctx.translate(imgItem.x, imgItem.y);
      if (imgItem.rotation) {
        ctx.rotate((imgItem.rotation * Math.PI) / 180);
      }
      const half = imgItem.size / 2;
      if (imgItem.badgeBg) {
        drawRoundedRectPath(ctx, -half, -half, imgItem.size, imgItem.size, 22);
        ctx.fillStyle = imgItem.badgeBg;
        ctx.fill();
      }
      ctx.drawImage(overlayImg, -half, -half, imgItem.size, imgItem.size);
      ctx.restore();
    } catch {
      // Lewati jika sumber gambar eksternal gagal dimuat
    }
  }

  return new Promise((resolve, reject) => {
    const cleanupCanvas = () => {
      canvas.width = 0;
      canvas.height = 0;
    };
    canvas.toBlob(
      (blob) => {
        if (blob) {
          cleanupCanvas();
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL("image/png");
          const parts = dataUrl.split(",");
          const bin = atob(parts[1] || "");
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) {
            bytes[i] = bin.charCodeAt(i);
          }
          cleanupCanvas();
          resolve(new Blob([bytes], { type: "image/png" }));
        } catch {
          cleanupCanvas();
          reject(
            new Error(
              "Memori perangkat penuh saat merender PNG. Coba turunkan resolusi ekspor ke 1x atau 2x."
            )
          );
        }
      },
      "image/png",
      1.0
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadAllSlidesAsZip(
  slides: CarouselSlide[],
  photosMap: Map<string, UploadedPhoto>,
  scale: 1 | 2 | 3,
  storyTitle: string,
  onProgress?: (current: number, total: number) => void
) {
  const zip = new JSZip();
  const safeTitle =
    (storyTitle || "cerita-carousel")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "cerita-carousel";

  for (let i = 0; i < slides.length; i++) {
    onProgress?.(i + 1, slides.length);
    const blob = await renderSlideToBlob(
      slides[i],
      photosMap,
      scale,
      i > 0 ? slides[i - 1] : null,
      i,
      slides.length
    );
    const padded = String(i + 1).padStart(2, "0");
    zip.file(`${padded}-${safeTitle}.png`, blob);
    await new Promise((r) => window.setTimeout(r, 16));
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerBlobDownload(zipBlob, `${safeTitle}-instagram-4x5.zip`);
}