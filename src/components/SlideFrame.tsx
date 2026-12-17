import React, { useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Download,
  Move,
  RotateCcw,
  RotateCw,
  Shuffle,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  CarouselSlide,
  CustomTextLayer,
  DesignOverlayImage,
  LAYOUT_OPTIONS,
  PhotoSlot,
  UploadedPhoto,
} from "../types/carousel";
import {
  ensureGoogleFontLoaded,
  isSingleWeightDisplayFont,
} from "../utils/fontLoader";
import { resolveSlideBgColor } from "../utils/imageHelpers";
import {
  computeSlideGeometry,
  getAdjustedPhotoRects,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from "../utils/layoutEngine";

interface SlideFrameProps {
  slide: CarouselSlide;
  prevSlide?: CarouselSlide | null;
  nextSlide?: CarouselSlide | null;
  index: number;
  totalSlides: number;
  previewWidth: number;
  isActive: boolean;
  activeSlotId: string | null;
  activeElement?: "photo" | "text";
  seamlessMode: boolean;
  photosMap: Map<string, UploadedPhoto>;
  onSelectSlide: () => void;
  onSelectSlot: (slotId: string) => void;
  onSelectText?: () => void;
  onUpdateSlide?: (patch: Partial<CarouselSlide>) => void;
  onUpdateSlot: (slotId: string, patch: Partial<PhotoSlot>) => void;
  onOpenCropModal: (slotId: string, rectW: number, rectH: number) => void;
  onRerollLayout: () => void;
  onMoveSlide: (direction: -1 | 1) => void;
  onDuplicateSlide: () => void;
  onDeleteSlide: () => void;
  onDownloadSlide: () => void;
}

export const SlideFrame: React.FC<SlideFrameProps> = ({
  slide,
  prevSlide,
  index,
  totalSlides,
  previewWidth,
  isActive,
  activeSlotId,
  activeElement = "photo",
  seamlessMode,
  photosMap,
  onSelectSlide,
  onSelectSlot,
  onSelectText,
  onUpdateSlide,
  onUpdateSlot,
  onOpenCropModal,
  onRerollLayout,
  onMoveSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onDownloadSlide,
}) => {
  const scaleFactor = previewWidth / SLIDE_WIDTH;
  const previewHeight = Math.round(SLIDE_HEIGHT * scaleFactor);
  const geometry = computeSlideGeometry(slide);
  const photoRects = getAdjustedPhotoRects(slide, geometry.photoRects);
  const bgColor = resolveSlideBgColor(slide, photosMap);
  const layoutMeta = LAYOUT_OPTIONS.find((l) => l.id === slide.layoutType);

  const dragState = useRef<{
    slotId: string;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    origCrop?: { x: number; y: number; w: number; h: number };
    fit: "cover" | "contain";
    slotDisplayW: number;
    slotDisplayH: number;
  } | null>(null);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    slot: PhotoSlot,
    rectW: number,
    rectH: number
  ) => {
    e.stopPropagation();
    const wasActive = isActive;
    onSelectSlide();
    onSelectSlot(slot.id);
    if (!wasActive && e.pointerType === "touch") {
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    dragState.current = {
      slotId: slot.id,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: slot.panX,
      origPanY: slot.panY,
      origCrop: slot.customCrop ? { ...slot.customCrop } : undefined,
      fit: slot.fit,
      slotDisplayW: Math.max(24, rectW * scaleFactor),
      slotDisplayH: Math.max(24, rectH * scaleFactor),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    const { origCrop, fit, slotDisplayW, slotDisplayH } = dragState.current;

    if (fit === "cover" && origCrop) {
      const nextX = Math.max(
        0,
        Math.min(1 - origCrop.w, origCrop.x - (dx / slotDisplayW) * origCrop.w)
      );
      const nextY = Math.max(
        0,
        Math.min(1 - origCrop.h, origCrop.y - (dy / slotDisplayH) * origCrop.h)
      );
      onUpdateSlot(dragState.current.slotId, {
        customCrop: { ...origCrop, x: nextX, y: nextY },
        focusX: Math.round((nextX + origCrop.w / 2) * 100),
        focusY: Math.round((nextY + origCrop.h / 2) * 100),
      });
      return;
    }

    const deltaPctX = (dx / slotDisplayW) * 100;
    const deltaPctY = (dy / slotDisplayH) * 100;
    onUpdateSlot(dragState.current.slotId, {
      panX: Math.max(
        -100,
        Math.min(
          100,
          Math.round((dragState.current.origPanX + deltaPctX) * 10) / 10
        )
      ),
      panY: Math.max(
        -100,
        Math.min(
          100,
          Math.round((dragState.current.origPanY + deltaPctY) * 10) / 10
        )
      ),
    });
  };

  const handlePointerUp = () => {
    dragState.current = null;
  };

  const textBlockRef = useRef<HTMLDivElement | null>(null);
  const textDragState = useRef<{
    mode: "move" | "rotate";
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
    origRotation: number;
    centerX: number;
    centerY: number;
    startAngle: number;
  } | null>(null);

  const handleTextPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    mode: "move" | "rotate"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectSlide();
    onSelectText?.();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }

    const rect = textBlockRef.current?.getBoundingClientRect();
    const centerX = rect ? rect.left + rect.width / 2 : e.clientX;
    const centerY = rect ? rect.top + rect.height / 2 : e.clientY;
    const startAngle =
      Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);

    textDragState.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: slide.textOffsetX ?? 0,
      origOffsetY: slide.textOffsetY ?? 0,
      origRotation: slide.textRotation ?? 0,
      centerX,
      centerY,
      startAngle,
    };
  };

  const handleTextPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!textDragState.current || !onUpdateSlide) return;
    const st = textDragState.current;
    if (st.mode === "move") {
      const dx = (e.clientX - st.startX) / scaleFactor;
      const dy = (e.clientY - st.startY) / scaleFactor;
      onUpdateSlide({
        textOffsetX: Math.max(
          -520,
          Math.min(520, Math.round(st.origOffsetX + dx))
        ),
        textOffsetY: Math.max(
          -660,
          Math.min(660, Math.round(st.origOffsetY + dy))
        ),
      });
    } else {
      const currentAngle =
        Math.atan2(e.clientY - st.centerY, e.clientX - st.centerX) *
        (180 / Math.PI);
      let delta = currentAngle - st.startAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      const nextRot = Math.max(
        -90,
        Math.min(90, Math.round(st.origRotation + delta))
      );
      onUpdateSlide({ textRotation: nextRot });
    }
  };

  const handleTextPointerUp = () => {
    textDragState.current = null;
  };

  useEffect(() => {
    void ensureGoogleFontLoaded(slide.fontFamily);
  }, [slide.fontFamily]);

  const headlineWeight = isSingleWeightDisplayFont(slide.fontFamily) ? 400 : 700;
  const quoteFontFamily = [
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

  const isDarkSurface = bgColor === "#0E0E11" || geometry.textBox.hasScrim;
  const activeSlotIndex = slide.photoSlots.findIndex(
    (s) => s.id === activeSlotId
  );
  const activeSlot =
    activeSlotIndex >= 0 ? slide.photoSlots[activeSlotIndex] : null;
  const activeRect =
    activeSlotIndex >= 0 ? photoRects[activeSlotIndex] : null;

  const collageOffsetX = slide.collageOffsetX ?? 0;
  const collageOffsetY = slide.collageOffsetY ?? 0;
  const collageRotation = slide.collageRotation ?? 0;
  const hasCollageBleed =
    Math.abs(collageOffsetX) > 2 ||
    Math.abs(collageOffsetY) > 2 ||
    Math.abs(collageRotation) > 0.5;

  return (
    <div
      className="flex shrink-0 flex-col"
      style={{ width: `${previewWidth}px` }}
    >
      {/* Slide header toolbar above canvas */}
      <div
        className={`flex items-center justify-between gap-2 px-1 pb-2 text-xs transition-opacity ${
          seamlessMode ? "px-2" : ""
        }`}
      >
        <button
          type="button"
          onClick={onSelectSlide}
          className="flex items-center gap-1.5 truncate text-left"
        >
          <span
            className={`font-ui-mono font-medium ${
              isActive ? "text-[#F2B705]" : "text-zinc-400"
            }`}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="text-zinc-600">·</span>
          <span
            className={`truncate font-medium ${
              isActive ? "text-zinc-100" : "text-zinc-400"
            }`}
          >
            {layoutMeta?.label ?? slide.layoutType}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onRerollLayout}
            title="Acak ulang layout slide ini"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/10 hover:text-[#F2B705]"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveSlide(-1)}
            disabled={index === 0}
            title="Geser ke kiri"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:opacity-25"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMoveSlide(1)}
            disabled={index === totalSlides - 1}
            title="Geser ke kanan"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 disabled:opacity-25"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDuplicateSlide}
            title="Duplikat slide"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDownloadSlide}
            title="Unduh slide ini (PNG)"
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/10 hover:text-[#F2B705]"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          {totalSlides > 1 && (
            <button
              type="button"
              onClick={onDeleteSlide}
              title="Hapus slide"
              className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-rose-500/20 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4:5 Instagram Canvas Viewport */}
      <div
        onClick={onSelectSlide}
        style={{
          width: `${previewWidth}px`,
          height: `${previewHeight}px`,
        }}
        className={`relative cursor-pointer transition-shadow ${
          seamlessMode || hasCollageBleed ? "overflow-visible" : "overflow-hidden"
        } ${seamlessMode ? "rounded-none" : "rounded-lg"} ${
          isActive
            ? "z-10 ring-2 ring-[#F2B705] ring-offset-2 ring-offset-[#0A0A0C]"
            : "ring-1 ring-white/15 hover:ring-white/30"
        }`}
      >
        {/* Virtual 1080x1350 Stage scaled down accurately */}
        <div
          style={{
            width: `${SLIDE_WIDTH}px`,
            height: `${SLIDE_HEIGHT}px`,
            transform: `scale(${scaleFactor})`,
            transformOrigin: "top left",
            backgroundColor: bgColor,
          }}
          className={`relative select-none ${
            hasCollageBleed ? "overflow-visible" : "overflow-hidden"
          }`}
        >
          {/* 1. Background Foto + Skala + Offset + Sambungan Slide Sebelum/Sesudahnya */}
          {slide.bgPhotoId &&
            (() => {
              const bgPhoto = photosMap.get(slide.bgPhotoId);
              if (!bgPhoto) return null;
              const blurPx = slide.bgPhotoBlur ?? 14;
              const dimOpacity = slide.bgPhotoDim ?? 0.35;
              const bgScale = slide.bgPhotoScale ?? 1;
              const bgOffsetX = slide.bgPhotoOffsetX ?? 0;
              const bgOffsetY = slide.bgPhotoOffsetY ?? 0;

              const spanPrev = Boolean(slide.bgSpanPrev && index > 0);
              const spanNext = Boolean(
                slide.bgSpanNext && index < totalSlides - 1
              );
              const spanCount = 1 + (spanPrev ? 1 : 0) + (spanNext ? 1 : 0);
              const spanLeftPx = spanPrev ? -SLIDE_WIDTH : 0;
              const spanWidthPx = SLIDE_WIDTH * spanCount;

              const baseBlurScale = 1 + blurPx * 0.008;
              const translateXPx = (bgOffsetX / 100) * (SLIDE_WIDTH * 0.5);
              const translateYPx = (bgOffsetY / 100) * (SLIDE_HEIGHT * 0.5);

              return (
                <div
                  style={{
                    position: "absolute",
                    left: `${spanLeftPx}px`,
                    top: 0,
                    width: `${spanWidthPx}px`,
                    height: `${SLIDE_HEIGHT}px`,
                    overflow: "hidden",
                    pointerEvents: "none",
                    zIndex: 1,
                  }}
                >
                  <img
                    src={bgPhoto.url}
                    alt={bgPhoto.fileName}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transformOrigin: "center center",
                      transform: `translate(${translateXPx}px, ${translateYPx}px) scale(${bgScale * baseBlurScale})`,
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      backgroundColor: `rgba(10, 10, 12, ${dimOpacity})`,
                    }}
                  />
                </div>
              );
            })()}

          {/* Polaroid card mat surface */}
          {geometry.polaroidCard && (
            <div
              style={{
                position: "absolute",
                left: `${geometry.polaroidCard.x}px`,
                top: `${geometry.polaroidCard.y}px`,
                width: `${geometry.polaroidCard.w}px`,
                height: `${geometry.polaroidCard.h}px`,
                borderRadius: `${geometry.polaroidCard.radius}px`,
                backgroundColor: "#FAF8F3",
                boxShadow: "0 12px 32px rgba(0,0,0,0.22)",
                border: "2px solid rgba(20,20,22,0.08)",
                zIndex: 2,
              }}
            />
          )}

          {/* Continuation line if previous slide is a seamless bridge */}
          {prevSlide?.layoutType === "seamless-bridge" &&
            prevSlide.seamlessOverlay && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: `${Math.round(SLIDE_HEIGHT * 0.17)}px`,
                  width: "140px",
                  height: "2px",
                  backgroundColor: "rgba(242, 183, 5, 0.55)",
                  zIndex: 25,
                }}
              />
            )}

          {/* Seamless peek / bleed strips on left or right edges */}
          {slide.seamlessOverlay &&
            geometry.peekRects?.map((peek, pIdx) => {
              const slotIdx = peek.slotIndex ?? 0;
              const slot = slide.photoSlots[slotIdx] || slide.photoSlots[0];
              const photo = slot ? photosMap.get(slot.photoId) : undefined;
              if (!photo || !slot) return null;

              return (
                <div
                  key={`peek-${pIdx}`}
                  style={{
                    position: "absolute",
                    left: `${peek.x + collageOffsetX}px`,
                    top: `${peek.y + collageOffsetY}px`,
                    width: `${peek.w}px`,
                    height: `${peek.h}px`,
                    borderRadius: `${peek.radius}px`,
                    overflow: "hidden",
                    opacity: 0.72,
                    pointerEvents: "none",
                    zIndex: 5,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                  }}
                >
                  <img
                    src={photo.url}
                    alt={photo.fileName}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: `${slot.focusX}% ${slot.focusY}%`,
                    }}
                  />
                </div>
              );
            })}

          {/* Photo Collage Container (bisa digeser & dimiringkan melintasi antar-slide) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              transformOrigin: "center center",
              transform: `translate(${collageOffsetX}px, ${collageOffsetY}px) rotate(${collageRotation}deg)`,
              pointerEvents: "none",
              zIndex: 10,
            }}
          >
            {photoRects.map((rect, slotIdx) => {
              const slot = slide.photoSlots[slotIdx];
              const photo = slot ? photosMap.get(slot.photoId) : undefined;
              const isSlotSelected = isActive && slot && activeSlotId === slot.id;
              const frameAdj = slot ? slide.frameAdjustments?.[slot.id] : undefined;
              const slotOffsetX = frameAdj?.offsetX ?? 0;
              const slotOffsetY = frameAdj?.offsetY ?? 0;
              const slotRadius = frameAdj?.radius ?? rect.radius;

              return (
                <div
                  key={slot?.id ?? `empty-${slotIdx}`}
                  onPointerDown={(e) =>
                    slot && handlePointerDown(e, slot, rect.w, rect.h)
                  }
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{
                    position: "absolute",
                    left: `${rect.x + slotOffsetX}px`,
                    top: `${rect.y + slotOffsetY}px`,
                    width: `${rect.w}px`,
                    height: `${rect.h}px`,
                    borderRadius: `${slotRadius}px`,
                    pointerEvents: "auto",
                  }}
                  className={`overflow-hidden bg-zinc-900 ${
                    slot
                      ? isActive
                        ? "cursor-grab touch-none active:cursor-grabbing"
                        : "cursor-pointer"
                      : ""
                  } ${
                    isSlotSelected
                      ? "outline outline-[6px] -outline-offset-[6px] outline-[#F2B705]"
                      : ""
                  }`}
                >
                  {photo && slot ? (
                    slot.fit === "cover" && slot.customCrop ? (
                      <img
                        src={photo.url}
                        alt={photo.fileName}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        style={{
                          position: "absolute",
                          maxWidth: "none",
                          maxHeight: "none",
                          width: `${(1 / slot.customCrop.w) * 100}%`,
                          height: `${(1 / slot.customCrop.h) * 100}%`,
                          left: `${-(slot.customCrop.x / slot.customCrop.w) * 100}%`,
                          top: `${-(slot.customCrop.y / slot.customCrop.h) * 100}%`,
                        }}
                      />
                    ) : (
                      <img
                        src={photo.url}
                        alt={photo.fileName}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: slot.fit,
                          objectPosition: `${slot.focusX}% ${slot.focusY}%`,
                          transformOrigin: `${slot.focusX}% ${slot.focusY}%`,
                          transform: `translate(${slot.panX}%, ${slot.panY}%) scale(${slot.zoom})`,
                        }}
                      />
                    )
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl font-medium text-zinc-500">
                      Pilih Foto
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Contrast Scrim for overlay text */}
          {geometry.textBox.hasScrim &&
            (slide.headline.trim() || slide.quote.trim()) &&
            photoRects[0] && (
              <div
                style={{
                  position: "absolute",
                  left: `${photoRects[0].x + collageOffsetX}px`,
                  top: `${photoRects[0].y + collageOffsetY + photoRects[0].h * 0.42}px`,
                  width: `${photoRects[0].w}px`,
                  height: `${photoRects[0].h * 0.58}px`,
                  borderRadius: `0 0 ${photoRects[0].radius}px ${photoRects[0].radius}px`,
                  background:
                    "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.52) 55%, rgba(0,0,0,0.84) 100%)",
                  pointerEvents: "none",
                  zIndex: 15,
                }}
              />
            )}

          {/* Seamless Line / Overlay Accent */}
          {slide.seamlessOverlay && geometry.bridgeLineY !== null && (
            <div
              style={{
                position: "absolute",
                top: `${geometry.bridgeLineY}px`,
                left:
                  slide.layoutType === "seamless-bridge"
                    ? `${SLIDE_WIDTH - 220}px`
                    : "40px",
                width:
                  slide.layoutType === "seamless-bridge"
                    ? "220px"
                    : `${SLIDE_WIDTH - 80}px`,
                height:
                  slide.layoutType === "seamless-bridge" ? "2.5px" : "1.5px",
                backgroundColor:
                  slide.layoutType === "seamless-bridge"
                    ? "rgba(242, 183, 5, 0.85)"
                    : isDarkSurface
                      ? "rgba(255, 255, 255, 0.28)"
                      : "rgba(20, 20, 22, 0.18)",
                pointerEvents: "none",
                zIndex: 20,
              }}
            >
              {slide.layoutType === "seamless-bridge" && (
                <div
                  style={{
                    position: "absolute",
                    left: "-5px",
                    top: "-4px",
                    width: "10px",
                    height: "10px",
                    borderRadius: "9999px",
                    backgroundColor: "rgba(242, 183, 5, 0.95)",
                  }}
                />
              )}
            </div>
          )}

          {/* 2. Teks Tambahan Bebas (Custom Text Layers) */}
          {(slide.customTexts ?? []).map((item: CustomTextLayer) => (
            <div
              key={item.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectSlide();
                if (!onUpdateSlide) return;
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = item.x;
                const origY = item.y;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}

                const el = e.currentTarget;
                const onMove = (ev: PointerEvent) => {
                  const nextX = Math.max(
                    40,
                    Math.min(
                      SLIDE_WIDTH - 40,
                      Math.round(origX + (ev.clientX - startX) / scaleFactor)
                    )
                  );
                  const nextY = Math.max(
                    40,
                    Math.min(
                      SLIDE_HEIGHT - 40,
                      Math.round(origY + (ev.clientY - startY) / scaleFactor)
                    )
                  );
                  const updated = (slide.customTexts ?? []).map((t) =>
                    t.id === item.id ? { ...t, x: nextX, y: nextY } : t
                  );
                  onUpdateSlide({ customTexts: updated });
                };
                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                  try {
                    el.releasePointerCapture(e.pointerId);
                  } catch {}
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              style={{
                position: "absolute",
                left: `${item.x}px`,
                top: `${item.y}px`,
                transform: `translate(-50%, -50%) rotate(${item.rotation ?? 0}deg)`,
                fontFamily: `"${item.fontFamily}", sans-serif`,
                fontSize: `${item.fontSize}px`,
                color: item.color,
                textAlign: item.align ?? "center",
                whiteSpace: "pre-wrap",
                cursor: "grab",
                zIndex: 35,
                userSelect: "none",
              }}
              className="touch-none rounded px-3 py-1 hover:outline hover:outline-2 hover:outline-dashed hover:outline-[#F2B705]"
            >
              {item.text}
            </div>
          ))}

          {/* 3. Gambar / Logo Sosial Media / Stiker */}
          {(slide.overlayImages ?? []).map((imgItem: DesignOverlayImage) => (
            <div
              key={imgItem.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectSlide();
                if (!onUpdateSlide) return;
                const startX = e.clientX;
                const startY = e.clientY;
                const origX = imgItem.x;
                const origY = imgItem.y;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}

                const el = e.currentTarget;
                const onMove = (ev: PointerEvent) => {
                  const nextX = Math.max(
                    24,
                    Math.min(
                      SLIDE_WIDTH - 24,
                      Math.round(origX + (ev.clientX - startX) / scaleFactor)
                    )
                  );
                  const nextY = Math.max(
                    24,
                    Math.min(
                      SLIDE_HEIGHT - 24,
                      Math.round(origY + (ev.clientY - startY) / scaleFactor)
                    )
                  );
                  const updated = (slide.overlayImages ?? []).map((o) =>
                    o.id === imgItem.id ? { ...o, x: nextX, y: nextY } : o
                  );
                  onUpdateSlide({ overlayImages: updated });
                };
                const onUp = () => {
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                  try {
                    el.releasePointerCapture(e.pointerId);
                  } catch {}
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              style={{
                position: "absolute",
                left: `${imgItem.x}px`,
                top: `${imgItem.y}px`,
                width: `${imgItem.size}px`,
                height: `${imgItem.size}px`,
                transform: `translate(-50%, -50%) rotate(${imgItem.rotation ?? 0}deg)`,
                opacity: imgItem.opacity ?? 1,
                backgroundColor: imgItem.badgeBg ?? "transparent",
                borderRadius: imgItem.badgeBg ? "22px" : "0px",
                cursor: "grab",
                zIndex: 40,
                overflow: "hidden",
              }}
              className="touch-none hover:outline hover:outline-2 hover:outline-dashed hover:outline-[#F2B705]"
            >
              <img
                src={imgItem.src}
                alt={imgItem.label}
                draggable={false}
                referrerPolicy="no-referrer"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  pointerEvents: "none",
                }}
              />
            </div>
          ))}

          {/* Main Typography Block */}
          {(slide.headline.trim() || slide.quote.trim()) && (
            <div
              style={{
                position: "absolute",
                left: `${geometry.textBox.x}px`,
                top: `${geometry.textBox.y}px`,
                width: `${geometry.textBox.w}px`,
                height: `${geometry.textBox.h}px`,
                color: slide.textColor,
                textAlign: slide.textAlign,
                display: "flex",
                flexDirection: "column",
                justifyContent:
                  geometry.textBox.verticalAnchor === "bottom"
                    ? "flex-end"
                    : geometry.textBox.verticalAnchor === "center"
                      ? "center"
                      : "flex-start",
                pointerEvents: "none",
                zIndex: 25,
              }}
            >
              <div
                ref={textBlockRef}
                onPointerDown={(e) => handleTextPointerDown(e, "move")}
                onPointerMove={handleTextPointerMove}
                onPointerUp={handleTextPointerUp}
                onPointerCancel={handleTextPointerUp}
                style={{
                  position: "relative",
                  width: "100%",
                  pointerEvents: "auto",
                  cursor: "grab",
                  transformOrigin: "center center",
                  transform: `translate(${slide.textOffsetX ?? 0}px, ${slide.textOffsetY ?? 0}px) rotate(${slide.textRotation ?? 0}deg)`,
                  textShadow: geometry.textBox.hasScrim
                    ? "0 3px 14px rgba(0,0,0,0.45)"
                    : "none",
                  outline:
                    isActive && activeElement === "text"
                      ? "3px dashed rgba(242, 183, 5, 0.9)"
                      : undefined,
                  outlineOffset: "16px",
                  borderRadius: "10px",
                }}
                className="touch-none hover:outline hover:outline-[2px] hover:outline-dashed hover:outline-[#F2B705]/55 hover:outline-offset-[14px] active:cursor-grabbing"
              >
                {isActive && activeElement === "text" && (
                  <div
                    onPointerDown={(e) => handleTextPointerDown(e, "rotate")}
                    onPointerMove={handleTextPointerMove}
                    onPointerUp={handleTextPointerUp}
                    onPointerCancel={handleTextPointerUp}
                    title="Tarik untuk memiringkan teks"
                    style={{
                      position: "absolute",
                      top: "-72px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "44px",
                      height: "44px",
                    }}
                    className="flex cursor-grab items-center justify-center rounded-full border-2 border-[#0A0A0C] bg-[#F2B705] text-[#0A0A0C] shadow-lg active:cursor-grabbing"
                  >
                    <RotateCw className="h-5 w-5" />
                  </div>
                )}

                {slide.headline.trim() && (
                  <div
                    style={{
                      fontFamily: `"${slide.fontFamily}", Georgia, serif`,
                      fontSize: `${slide.headlineSize}px`,
                      fontWeight: headlineWeight,
                      lineHeight: 1.14,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {slide.headline}
                  </div>
                )}
                {slide.quote.trim() && (
                  <div
                    style={{
                      fontFamily: `"${quoteFontFamily}", sans-serif`,
                      fontSize: `${slide.quoteSize}px`,
                      fontWeight: 400,
                      lineHeight: 1.48,
                      opacity: 0.88,
                      marginTop: slide.headline.trim() ? "18px" : "0px",
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {slide.quote}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Screen-space floating adjustment bar for text */}
        {isActive &&
          activeElement === "text" &&
          onUpdateSlide &&
          (slide.headline.trim() || slide.quote.trim()) && (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#141418]/95 px-2.5 py-1.5 text-[11px] text-zinc-200 shadow-xl backdrop-blur"
            >
              <button
                type="button"
                title="Rotasi -10°"
                onClick={() =>
                  onUpdateSlide({
                    textRotation: Math.max(
                      -90,
                      (slide.textRotation ?? 0) - 10
                    ),
                  })
                }
                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Rotasi +10°"
                onClick={() =>
                  onUpdateSlide({
                    textRotation: Math.min(90, (slide.textRotation ?? 0) + 10),
                  })
                }
                className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <span className="font-ui-mono px-1 text-[10px] text-[#F2B705]">
                {slide.textRotation ?? 0}°
              </span>
              <button
                type="button"
                title="Reset posisi & rotasi teks"
                onClick={() =>
                  onUpdateSlide({
                    textOffsetX: 0,
                    textOffsetY: 0,
                    textRotation: 0,
                  })
                }
                className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/20"
              >
                Reset
              </button>
            </div>
          )}

        {/* Screen-space floating quick bar for active photo */}
        {isActive && activeElement !== "text" && activeSlot && activeRect && (
          <div
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#141418]/95 px-2.5 py-1.5 text-[11px] text-zinc-200 shadow-xl backdrop-blur"
          >
            <span className="inline-flex items-center gap-1 px-1 text-[10px] text-zinc-400">
              <Move className="h-3 w-3 text-[#F2B705]" />
              Geser
            </span>
            <button
              type="button"
              title="Perkecil zoom"
              onClick={() =>
                onUpdateSlot(activeSlot.id, {
                  zoom: Math.max(
                    0.5,
                    Math.round((activeSlot.zoom - 0.1) * 100) / 100
                  ),
                })
              }
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-ui-mono px-1 text-[10px] text-[#F2B705]">
              {Math.round(activeSlot.zoom * 100)}%
            </span>
            <button
              type="button"
              title="Perbesar zoom"
              onClick={() =>
                onUpdateSlot(activeSlot.id, {
                  zoom: Math.min(
                    3,
                    Math.round((activeSlot.zoom + 0.1) * 100) / 100
                  ),
                })
              }
              className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Crop foto manual"
              onClick={() =>
                onOpenCropModal(activeSlot.id, activeRect.w, activeRect.h)
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#F2B705]/20 px-2 py-0.5 text-[10px] font-medium text-[#F2B705] hover:bg-[#F2B705]/30"
            >
              <Crop className="h-3 w-3" />
              Crop
            </button>
          </div>
        )}
      </div>
    </div>
  );
};