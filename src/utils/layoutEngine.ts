import {
  CarouselSlide,
  FontFamilyOption,
  MoodTheme,
  PhotoSlot,
  SlideLayoutType,
  SlotFrameAdjustment,
  StoryPlanResponse,
  UploadedPhoto,
} from "../types/carousel";
import { isSingleWeightDisplayFont } from "./fontLoader";
import { createId } from "./id";
import { getSuggestedTextColor, resolveSlideBgColor } from "./imageHelpers";

export const SLIDE_WIDTH = 1080;
export const SLIDE_HEIGHT = 1350;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
}

export interface PeekRect {
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  side: "left" | "right";
  slotIndex?: number;
}

export interface ComputedSlideGeometry {
  photoRects: Rect[];
  peekRects?: PeekRect[];
  textBox: {
    x: number;
    y: number;
    w: number;
    h: number;
    hasScrim: boolean;
    verticalAnchor: "top" | "bottom" | "center";
  };
  bridgeLineY: number | null;
  polaroidCard?: Rect;
}

export function computeSlideGeometry(slide: CarouselSlide): ComputedSlideGeometry {
  const g = Math.max(0, Math.min(64, slide.gutterSize));
  const innerGap = Math.max(14, Math.round(g * 0.65));
  const W = SLIDE_WIDTH;
  const H = SLIDE_HEIGHT;
  const hasText = Boolean(slide.headline.trim() || slide.quote.trim());

  switch (slide.layoutType) {
    case "full-hero": {
      const rx = g;
      const ry = g;
      const rw = W - g * 2;
      const rh = H - g * 2;
      const r = g > 0 ? 12 : 0;
      return {
        photoRects: [{ x: rx, y: ry, w: rw, h: rh, radius: r }],
        textBox: {
          x: rx + 56,
          y: ry + rh - 390,
          w: rw - 112,
          h: 330,
          hasScrim: true,
          verticalAnchor: "bottom",
        },
        bridgeLineY: slide.seamlessOverlay ? Math.round(H * 0.5) : null,
      };
    }

    case "editorial-frame": {
      const padX = Math.max(96, g * 2 + 48);
      const topY = Math.max(96, g + 68);
      const textReserve = hasText ? 260 : 40;
      const photoW = W - padX * 2;
      const photoH = H - topY - textReserve - 56;
      return {
        photoRects: [{ x: padX, y: topY, w: photoW, h: photoH, radius: 4 }],
        textBox: {
          x: padX,
          y: topY + photoH + 34,
          w: photoW,
          h: textReserve - 20,
          hasScrim: false,
          verticalAnchor: "top",
        },
        bridgeLineY: slide.seamlessOverlay ? topY + photoH + 18 : null,
      };
    }

    case "polaroid-classic": {
      const cardX = 84;
      const cardY = 86;
      const cardW = W - cardX * 2;
      const cardH = H - 172;
      const innerPad = 42;
      const photoW = cardW - innerPad * 2;
      const photoH = Math.round(cardH * 0.69);
      return {
        polaroidCard: { x: cardX, y: cardY, w: cardW, h: cardH, radius: 10 },
        photoRects: [
          {
            x: cardX + innerPad,
            y: cardY + innerPad,
            w: photoW,
            h: photoH,
            radius: 3,
          },
        ],
        textBox: {
          x: cardX + innerPad + 8,
          y: cardY + innerPad + photoH + 32,
          w: photoW - 16,
          h: cardH - innerPad * 2 - photoH - 20,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: null,
      };
    }

    case "seamless-bridge": {
      const rx = g;
      const ry = Math.max(g, 90);
      const rw = W - rx;
      const rh = H - ry * 2;
      return {
        photoRects: [{ x: rx, y: ry, w: rw, h: rh, radius: 0 }],
        textBox: {
          x: rx + 56,
          y: ry + rh - 350,
          w: rw - 112,
          h: 290,
          hasScrim: true,
          verticalAnchor: "bottom",
        },
        bridgeLineY: Math.round(H * 0.17),
      };
    }

    case "split-2-horizontal": {
      const pad = Math.max(24, g);
      const textReserve = hasText ? 230 : 0;
      const topY = pad;
      const availH = H - pad * 2 - textReserve - (hasText ? 20 : 0);
      const boxH = Math.round((availH - innerGap) / 2);
      const boxW = W - pad * 2;
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: topY, w: boxW, h: boxH, radius: r },
          { x: pad, y: topY + boxH + innerGap, w: boxW, h: boxH, radius: r },
        ],
        textBox: {
          x: pad + 8,
          y: H - pad - textReserve + 16,
          w: boxW - 16,
          h: textReserve - 16,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay
          ? topY + boxH + Math.round(innerGap / 2)
          : null,
      };
    }

    case "split-2-vertical": {
      const pad = Math.max(24, g);
      const textReserve = hasText ? 250 : 0;
      const topTextH = hasText ? textReserve : 0;
      const photoY = pad + topTextH + (hasText ? 20 : 0);
      const photoH = H - photoY - pad;
      const photoW = Math.round((W - pad * 2 - innerGap) / 2);
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: photoY, w: photoW, h: photoH, radius: r },
          { x: pad + photoW + innerGap, y: photoY, w: photoW, h: photoH, radius: r },
        ],
        textBox: {
          x: pad + 8,
          y: pad + 10,
          w: W - pad * 2 - 16,
          h: topTextH - 10,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? photoY - 12 : null,
      };
    }

    case "asymmetric-2-l": {
      const pad = Math.max(30, g);
      const leftW = Math.round((W - pad * 2 - innerGap) * 0.58);
      const rightW = W - pad * 2 - innerGap - leftW;
      const leftH = H - pad * 2;
      const rightPhotoH = Math.round(leftH * 0.55);
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: pad, w: leftW, h: leftH, radius: r },
          {
            x: pad + leftW + innerGap,
            y: pad,
            w: rightW,
            h: rightPhotoH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + leftW + innerGap + 8,
          y: pad + rightPhotoH + 28,
          w: rightW - 16,
          h: leftH - rightPhotoH - 32,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? pad + rightPhotoH + 14 : null,
      };
    }

    case "quote-with-photos": {
      const pad = Math.max(36, g);
      const quoteZoneH = 420;
      const photoY = pad + quoteZoneH;
      const photoH = H - photoY - pad;
      const slotCount = Math.min(2, Math.max(1, slide.photoSlots.length));
      const r = 10;

      if (slotCount === 1) {
        return {
          photoRects: [
            { x: pad, y: photoY, w: W - pad * 2, h: photoH, radius: r },
          ],
          textBox: {
            x: pad + 12,
            y: pad + 32,
            w: W - pad * 2 - 24,
            h: quoteZoneH - 56,
            hasScrim: false,
            verticalAnchor: "center",
          },
          bridgeLineY: slide.seamlessOverlay ? photoY - 22 : null,
        };
      }

      const photoW = Math.round((W - pad * 2 - innerGap) / 2);
      return {
        photoRects: [
          { x: pad, y: photoY, w: photoW, h: photoH, radius: r },
          { x: pad + photoW + innerGap, y: photoY, w: photoW, h: photoH, radius: r },
        ],
        textBox: {
          x: pad + 12,
          y: pad + 32,
          w: W - pad * 2 - 24,
          h: quoteZoneH - 56,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? photoY - 22 : null,
      };
    }

    case "triptych-3-stack": {
      const pad = Math.max(28, g);
      const textReserve = hasText ? 210 : 0;
      const availH = H - pad * 2 - textReserve - (hasText ? 22 : 0);
      const stripGap = Math.max(12, Math.round(innerGap * 0.85));
      const stripH = Math.round((availH - stripGap * 2) / 3);
      const stripW = W - pad * 2;
      const r = 6;
      return {
        photoRects: [
          { x: pad, y: pad, w: stripW, h: stripH, radius: r },
          { x: pad, y: pad + stripH + stripGap, w: stripW, h: stripH, radius: r },
          {
            x: pad,
            y: pad + (stripH + stripGap) * 2,
            w: stripW,
            h: stripH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: H - pad - textReserve + 12,
          w: stripW - 16,
          h: textReserve - 12,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? H - pad - textReserve - 4 : null,
      };
    }

    case "bento-3-mosaic": {
      const pad = Math.max(28, g);
      const textReserve = hasText ? 220 : 0;
      const gridY = pad + textReserve + (hasText ? 20 : 0);
      const gridH = H - gridY - pad;
      const leftW = Math.round((W - pad * 2 - innerGap) * 0.56);
      const rightW = W - pad * 2 - innerGap - leftW;
      const rightBoxH = Math.round((gridH - innerGap) / 2);
      const r = 12;
      return {
        photoRects: [
          { x: pad, y: gridY, w: leftW, h: gridH, radius: r },
          {
            x: pad + leftW + innerGap,
            y: gridY,
            w: rightW,
            h: rightBoxH,
            radius: r,
          },
          {
            x: pad + leftW + innerGap,
            y: gridY + rightBoxH + innerGap,
            w: rightW,
            h: rightBoxH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: pad + 6,
          w: W - pad * 2 - 16,
          h: textReserve - 10,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? gridY - 12 : null,
      };
    }

    case "magazine-3-cover": {
      const pad = Math.max(28, g);
      const textReserve = hasText ? 210 : 0;
      const availH = H - pad * 2 - textReserve - (hasText ? 24 : 0);
      const topH = Math.round(availH * 0.62);
      const botH = availH - topH - innerGap;
      const botW = Math.round((W - pad * 2 - innerGap) / 2);
      const topY = pad + textReserve + (hasText ? 20 : 0);
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: topY, w: W - pad * 2, h: topH, radius: r },
          { x: pad, y: topY + topH + innerGap, w: botW, h: botH, radius: r },
          {
            x: pad + botW + innerGap,
            y: topY + topH + innerGap,
            w: botW,
            h: botH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: pad + 6,
          w: W - pad * 2 - 16,
          h: textReserve - 10,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? topY - 12 : null,
      };
    }

    case "filmstrip-3-vertical": {
      const pad = Math.max(28, g);
      const textReserve = hasText ? 230 : 0;
      const photoY = pad;
      const photoH = H - pad * 2 - textReserve - (hasText ? 22 : 0);
      const colW = Math.round((W - pad * 2 - innerGap * 2) / 3);
      const r = 8;
      return {
        photoRects: [
          { x: pad, y: photoY, w: colW, h: photoH, radius: r },
          {
            x: pad + colW + innerGap,
            y: photoY,
            w: colW,
            h: photoH,
            radius: r,
          },
          {
            x: pad + (colW + innerGap) * 2,
            y: photoY,
            w: colW,
            h: photoH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: H - pad - textReserve + 14,
          w: W - pad * 2 - 16,
          h: textReserve - 14,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? photoY + photoH + 12 : null,
      };
    }

    case "grid-4-story": {
      const pad = Math.max(30, g);
      const textReserve = hasText ? 220 : 0;
      const gridY = pad + textReserve + (hasText ? 20 : 0);
      const gridH = H - gridY - pad;
      const cellW = Math.round((W - pad * 2 - innerGap) / 2);
      const cellH = Math.round((gridH - innerGap) / 2);
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: gridY, w: cellW, h: cellH, radius: r },
          { x: pad + cellW + innerGap, y: gridY, w: cellW, h: cellH, radius: r },
          { x: pad, y: gridY + cellH + innerGap, w: cellW, h: cellH, radius: r },
          {
            x: pad + cellW + innerGap,
            y: gridY + cellH + innerGap,
            w: cellW,
            h: cellH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: pad + 8,
          w: W - pad * 2 - 16,
          h: textReserve - 12,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? gridY - 12 : null,
      };
    }

    case "bento-4-editorial": {
      const pad = Math.max(28, g);
      const textReserve = hasText ? 210 : 0;
      const availH = H - pad * 2 - textReserve - (hasText ? 24 : 0);
      const topH = Math.round(availH * 0.62);
      const botH = availH - topH - innerGap;
      const cellW = Math.round((W - pad * 2 - innerGap * 2) / 3);
      const r = 10;
      return {
        photoRects: [
          { x: pad, y: pad, w: W - pad * 2, h: topH, radius: r },
          { x: pad, y: pad + topH + innerGap, w: cellW, h: botH, radius: r },
          {
            x: pad + cellW + innerGap,
            y: pad + topH + innerGap,
            w: cellW,
            h: botH,
            radius: r,
          },
          {
            x: pad + (cellW + innerGap) * 2,
            y: pad + topH + innerGap,
            w: cellW,
            h: botH,
            radius: r,
          },
        ],
        textBox: {
          x: pad + 8,
          y: H - pad - textReserve + 14,
          w: W - pad * 2 - 16,
          h: textReserve - 14,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? H - pad - textReserve - 4 : null,
      };
    }

    case "editorial-narrative": {
      const pad = Math.max(48, g + 24);
      const photoW = Math.round((W - pad * 2 - innerGap) * 0.52);
      const photoH = H - pad * 2 - 96;
      const r = 18;
      return {
        photoRects: [{ x: pad, y: pad, w: photoW, h: photoH, radius: r }],
        textBox: {
          x: pad + photoW + innerGap + 24,
          y: pad + 24,
          w: W - pad - (pad + photoW + innerGap + 24),
          h: photoH - 24,
          hasScrim: false,
          verticalAnchor: "top",
        },
        bridgeLineY: slide.seamlessOverlay ? pad + photoH + 36 : null,
      };
    }

    case "hero-peek": {
      const padX = Math.max(56, g + 24);
      const padY = Math.max(72, g + 36);
      const textReserve = hasText ? 210 : 0;
      const peekW = 120;
      const mainW = W - padX - peekW - innerGap;
      const mainH = H - padY * 2 - textReserve - (hasText ? 16 : 0);
      const r = 20;
      return {
        photoRects: [{ x: padX, y: padY, w: mainW, h: mainH, radius: r }],
        peekRects: [
          {
            x: W - peekW + 24,
            y: padY,
            w: peekW,
            h: mainH,
            radius: r,
            side: "right",
            slotIndex: 0,
          },
        ],
        textBox: {
          x: padX + 8,
          y: padY + mainH + 20,
          w: W - padX * 2 - 16,
          h: textReserve,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? padY + mainH + 10 : null,
      };
    }

    case "twin-split": {
      const pad = Math.max(36, g);
      const textReserve = hasText ? 220 : 0;
      const photoY = pad + 20;
      const photoH = H - photoY - pad - textReserve - (hasText ? 18 : 0);
      const colW = Math.round((W - pad * 2 - innerGap) / 2);
      const r = 16;
      return {
        photoRects: [
          { x: pad, y: photoY, w: colW, h: photoH, radius: r },
          { x: pad + colW + innerGap, y: photoY, w: colW, h: photoH, radius: r },
        ],
        textBox: {
          x: pad + 12,
          y: photoY + photoH + 20,
          w: W - pad * 2 - 24,
          h: textReserve,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? photoY + photoH + 10 : null,
      };
    }

    case "stacked-collage": {
      const padX = Math.max(84, g + 44);
      const padY = Math.max(64, g + 24);
      const textReserve = hasText ? 190 : 0;
      const availH = H - padY * 2 - textReserve - (hasText ? 16 : 0);
      const cardH = Math.round((availH - innerGap) / 2);
      const cardW = W - padX * 2;
      const peekW = 72;
      const r = 16;
      return {
        photoRects: [
          { x: padX, y: padY, w: cardW, h: cardH, radius: r },
          { x: padX, y: padY + cardH + innerGap, w: cardW, h: cardH, radius: r },
        ],
        peekRects: [
          {
            x: -24,
            y: padY + 48,
            w: peekW,
            h: availH - 96,
            radius: 12,
            side: "left",
            slotIndex: 0,
          },
          {
            x: W - peekW + 24,
            y: padY + 48,
            w: peekW,
            h: availH - 96,
            radius: 12,
            side: "right",
            slotIndex: 1,
          },
        ],
        textBox: {
          x: padX + 8,
          y: padY + availH + 18,
          w: cardW - 16,
          h: textReserve,
          hasScrim: false,
          verticalAnchor: "center",
        },
        bridgeLineY: slide.seamlessOverlay ? padY + availH + 8 : null,
      };
    }
  }
}

export function requiredSlotsForLayout(layout: SlideLayoutType): number {
  switch (layout) {
    case "full-hero":
    case "editorial-frame":
    case "editorial-narrative":
    case "hero-peek":
    case "polaroid-classic":
    case "seamless-bridge":
      return 1;
    case "split-2-horizontal":
    case "split-2-vertical":
    case "asymmetric-2-l":
    case "quote-with-photos":
    case "twin-split":
    case "stacked-collage":
      return 2;
    case "triptych-3-stack":
    case "bento-3-mosaic":
    case "magazine-3-cover":
    case "filmstrip-3-vertical":
      return 3;
    case "grid-4-story":
    case "bento-4-editorial":
      return 4;
  }
}

export function createPhotoSlot(
  photo: UploadedPhoto,
  focusX = 50,
  focusY = 50
): PhotoSlot {
  return {
    id: createId("slot"),
    photoId: photo.id,
    focusX,
    focusY,
    zoom: 1,
    panX: 0,
    panY: 0,
    fit: "cover",
  };
}

export function adaptSlotsForLayout(
  currentSlots: PhotoSlot[],
  newLayout: SlideLayoutType,
  allPhotos: UploadedPhoto[]
): PhotoSlot[] {
  const needed = requiredSlotsForLayout(newLayout);
  if (allPhotos.length === 0) return [];

  const result: PhotoSlot[] = currentSlots.slice(0, needed).map((s) => ({
    ...s,
    customCrop: undefined,
  }));
  const usedIds = new Set(result.map((s) => s.photoId));

  while (result.length < needed) {
    const unused = allPhotos.find((p) => !usedIds.has(p.id));
    const fallback = unused || allPhotos[result.length % allPhotos.length];
    usedIds.add(fallback.id);
    result.push(createPhotoSlot(fallback));
  }
  return result;
}

export function buildInitialSlidesFromPhotos(
  photos: UploadedPhoto[],
  mood: MoodTheme
): CarouselSlide[] {
  if (photos.length === 0) return [];

  const photosMap = new Map(photos.map((p) => [p.id, p]));

  const getMoodDefaultFont = (m: MoodTheme): FontFamilyOption => {
    if (m === "cinematic") return "Syne";
    if (m === "dynamic") return "Anton";
    if (m === "scrapbook") return "Caveat";
    return "Playfair Display";
  };
  const defaultFont = getMoodDefaultFont(mood);

  const defaultBg =
    mood === "cinematic" || mood === "dynamic"
      ? "black"
      : mood === "scrapbook"
        ? "cream"
        : "white";

  const slides: CarouselSlide[] = [];
  let cursor = 0;
  let slideIdx = 0;

  while (cursor < photos.length) {
    const remaining = photos.length - cursor;
    let layout: SlideLayoutType = "full-hero";

    if (slideIdx === 0) {
      layout = remaining >= 3 ? "full-hero" : "editorial-frame";
    } else if (remaining >= 4 && slideIdx % 4 === 2) {
      layout = "bento-4-editorial";
    } else if (remaining >= 3 && slideIdx % 3 === 1) {
      layout = mood === "cinematic" ? "triptych-3-stack" : "bento-3-mosaic";
    } else if (remaining >= 2) {
      const p1 = photos[cursor];
      const p2 = photos[cursor + 1];
      if (p1.orientation === "Portrait" && p2.orientation === "Portrait") {
        layout = slideIdx % 2 === 0 ? "split-2-vertical" : "asymmetric-2-l";
      } else if (p1.orientation === "Landscape" && p2.orientation === "Landscape") {
        layout = "split-2-horizontal";
      } else {
        layout = slideIdx % 2 === 0 ? "quote-with-photos" : "asymmetric-2-l";
      }
    } else {
      layout =
        mood === "scrapbook"
          ? "polaroid-classic"
          : slideIdx % 2 === 0
            ? "editorial-frame"
            : "seamless-bridge";
    }

    const takeCount = Math.min(remaining, requiredSlotsForLayout(layout));
    if (
      takeCount === 1 &&
      layout !== "full-hero" &&
      layout !== "editorial-frame" &&
      layout !== "polaroid-classic" &&
      layout !== "quote-with-photos" &&
      layout !== "seamless-bridge"
    ) {
      layout = "editorial-frame";
    }

    const chunk = photos.slice(cursor, cursor + takeCount);
    cursor += takeCount;

    const slots = chunk.map((p) =>
      createPhotoSlot(p, 50, p.orientation === "Portrait" ? 28 : 50)
    );
    const hasOverlayText =
      layout === "full-hero" || layout === "seamless-bridge";
    const bgHex =
      layout === "polaroid-classic"
        ? "#F6F3EC"
        : resolveSlideBgColor(
            { bgStyle: defaultBg, customBgColor: "#141416", photoSlots: slots },
            photosMap
          );

    slides.push({
      id: createId("slide"),
      slideNumber: slideIdx + 1,
      narrativeRole:
        slideIdx === 0 ? "hook" : cursor >= photos.length ? "outro" : "detail",
      layoutType: layout,
      headline:
        slideIdx === 0
          ? "Cerita di Balik Cahaya Pagi"
          : cursor >= photos.length
            ? "Jejak yang Tertinggal"
            : `Fragmen Bab ${slideIdx + 1}`,
      quote:
        slideIdx === 0
          ? "Klik 'Susun Cerita dengan AI' agar Art Director merangkai urutan dan narasi puitis otomatis."
          : "Pilih beragam template kolase dan font Google di panel kanan.",
      fontFamily: defaultFont,
      headlineSize: isSingleWeightDisplayFont(defaultFont) ? 84 : 60,
      quoteSize: 27,
      textColor:
        layout === "polaroid-classic"
          ? "#18181B"
          : getSuggestedTextColor(bgHex, hasOverlayText),
      textAlign:
        layout === "quote-with-photos" ||
        layout === "editorial-frame" ||
        layout === "polaroid-classic"
          ? "center"
          : "left",
      bgStyle: defaultBg,
      customBgColor: "#141416",
      gutterSize: hasOverlayText ? 0 : 32,
      seamlessOverlay: true,
      photoSlots: slots,
    });

    slideIdx += 1;
  }

  return slides;
}

export function hydrateSlidesFromAI(
  plan: StoryPlanResponse,
  photos: UploadedPhoto[]
): CarouselSlide[] {
  const photosMap = new Map(photos.map((p) => [p.id, p]));

  return plan.slides.map((aiSlide, idx) => {
    const slots: PhotoSlot[] = aiSlide.photoSlots
      .map((slot) => {
        const photo = photos[slot.photoIndex] || photos[idx % photos.length];
        if (!photo) return null;
        return createPhotoSlot(
          photo,
          Math.max(0, Math.min(100, Math.round(slot.focusX))),
          Math.max(0, Math.min(100, Math.round(slot.focusY)))
        );
      })
      .filter((s): s is PhotoSlot => s !== null);

    const safeSlots =
      slots.length > 0 ? slots : [createPhotoSlot(photos[idx % photos.length])];

    const adaptedSlots = adaptSlotsForLayout(
      safeSlots,
      aiSlide.layoutType,
      photos
    );
    const hasOverlayText =
      aiSlide.layoutType === "full-hero" ||
      aiSlide.layoutType === "seamless-bridge";

    const bgHex =
      aiSlide.layoutType === "polaroid-classic"
        ? "#F6F3EC"
        : resolveSlideBgColor(
            {
              bgStyle: aiSlide.bgStyle,
              customBgColor: "#141416",
              photoSlots: adaptedSlots,
            },
            photosMap
          );

    const isBoldDisplay = isSingleWeightDisplayFont(aiSlide.fontFamily);

    return {
      id: createId("slide"),
      slideNumber: idx + 1,
      narrativeRole: aiSlide.narrativeRole,
      layoutType: aiSlide.layoutType,
      headline: aiSlide.headline,
      quote: aiSlide.quote,
      fontFamily: aiSlide.fontFamily,
      headlineSize: isBoldDisplay ? 82 : 60,
      quoteSize: aiSlide.fontFamily === "Caveat" ? 34 : 27,
      textColor:
        aiSlide.layoutType === "polaroid-classic"
          ? "#18181B"
          : getSuggestedTextColor(bgHex, hasOverlayText),
      textAlign: aiSlide.textAlign,
      bgStyle: aiSlide.bgStyle,
      customBgColor: "#141416",
      gutterSize: hasOverlayText ? 0 : 34,
      seamlessOverlay: aiSlide.seamlessOverlay,
      photoSlots: adaptedSlots,
    };
  });
}

export function getAdjustedPhotoRects(
  slide: CarouselSlide,
  baseRects: Rect[]
): Rect[] {
  const adjustments = slide.frameAdjustments ?? {};
  return baseRects.map((rect, idx) => {
    const slotId = slide.photoSlots[idx]?.id;
    const adj: SlotFrameAdjustment | undefined = slotId
      ? adjustments[slotId]
      : undefined;
    if (!adj) return rect;

    const scaleX = Math.max(0.5, Math.min(1.6, adj.scaleX ?? 1));
    const scaleY = Math.max(0.5, Math.min(1.6, adj.scaleY ?? 1));
    const offsetX = adj.offsetX ?? 0;
    const offsetY = adj.offsetY ?? 0;

    const centerX = rect.x + rect.w / 2;
    const centerY = rect.y + rect.h / 2;
    const newW = Math.round(rect.w * scaleX);
    const newH = Math.round(rect.h * scaleY);

    return {
      x: Math.round(centerX - newW / 2 + offsetX),
      y: Math.round(centerY - newH / 2 + offsetY),
      w: newW,
      h: newH,
      radius: typeof adj.radius === "number" ? adj.radius : rect.radius,
    };
  });
}