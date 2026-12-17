import React, { useMemo, useRef, useState } from "react";
import { Check, Maximize2, RotateCcw, X } from "lucide-react";
import { NormalizedCrop, PhotoSlot, UploadedPhoto } from "../types/carousel";
import { fitCropToAspect, getInitialCropFromSlot } from "../utils/cropHelpers";

interface PhotoCropModalProps {
  photo: UploadedPhoto;
  slot: PhotoSlot;
  slotBoxW: number;
  slotBoxH: number;
  onClose: () => void;
  onApply: (patch: Partial<PhotoSlot>) => void;
}

type DragMode = "move" | "nw" | "ne" | "sw" | "se";

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  photo,
  slot,
  slotBoxW,
  slotBoxH,
  onClose,
  onApply,
}) => {
  const targetAspect = Math.max(0.05, slotBoxW / Math.max(1, slotBoxH));
  const initialCrop = useMemo(
    () =>
      getInitialCropFromSlot(slot, photo.width, photo.height, slotBoxW, slotBoxH),
    [photo.height, photo.width, slot, slotBoxH, slotBoxW]
  );

  const [crop, setCrop] = useState<NormalizedCrop>(initialCrop);
  const [fitMode, setFitMode] = useState<"cover" | "contain">(slot.fit);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const baseCrop = useMemo(
    () => fitCropToAspect(photo.width, photo.height, targetAspect, 0.5, 0.5, 1),
    [photo.height, photo.width, targetAspect]
  );

  const currentZoom = Math.max(
    1,
    Math.min(4, Math.round((baseCrop.w / Math.max(0.05, crop.w)) * 100) / 100)
  );

  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    origCrop: NormalizedCrop;
    boxW: number;
    boxH: number;
  } | null>(null);

  const startDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.stopPropagation();
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback for synthetic or touch events
    }
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origCrop: { ...crop },
      boxW: Math.max(40, rect.width),
      boxH: Math.max(40, rect.height),
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const { mode, startX, startY, origCrop, boxW, boxH } = dragRef.current;
    const dx = (e.clientX - startX) / boxW;
    const dy = (e.clientY - startY) / boxH;

    if (mode === "move") {
      const nextX = Math.max(0, Math.min(1 - origCrop.w, origCrop.x + dx));
      const nextY = Math.max(0, Math.min(1 - origCrop.h, origCrop.y + dy));
      setCrop({ ...origCrop, x: nextX, y: nextY });
      return;
    }

    // Aspect-locked resize from corners
    const imgAspect = photo.width / Math.max(1, photo.height);
    // For normalized coordinates: w / h = targetAspect / imgAspect
    const normRatio = targetAspect / imgAspect;
    const minW = Math.min(0.15, baseCrop.w);

    let anchorX = origCrop.x;
    let anchorY = origCrop.y;
    let rawW = origCrop.w;

    if (mode === "se") {
      anchorX = origCrop.x;
      anchorY = origCrop.y;
      rawW = Math.max(origCrop.w + dx, (origCrop.h + dy) * normRatio);
    } else if (mode === "sw") {
      anchorX = origCrop.x + origCrop.w;
      anchorY = origCrop.y;
      rawW = Math.max(origCrop.w - dx, (origCrop.h + dy) * normRatio);
    } else if (mode === "ne") {
      anchorX = origCrop.x;
      anchorY = origCrop.y + origCrop.h;
      rawW = Math.max(origCrop.w + dx, (origCrop.h - dy) * normRatio);
    } else if (mode === "nw") {
      anchorX = origCrop.x + origCrop.w;
      anchorY = origCrop.y + origCrop.h;
      rawW = Math.max(origCrop.w - dx, (origCrop.h - dy) * normRatio);
    }

    // Compute max allowed width given the fixed anchor corner
    const maxWByRight = mode === "se" || mode === "ne" ? 1 - anchorX : anchorX;
    const maxHByBottom = mode === "se" || mode === "sw" ? 1 - anchorY : anchorY;
    const maxWByHeight = maxHByBottom * normRatio;
    const maxAllowedW = Math.min(baseCrop.w, maxWByRight, maxWByHeight);

    const clampedW = Math.max(minW, Math.min(maxAllowedW, rawW));
    const clampedH = clampedW / normRatio;

    const nextX = mode === "se" || mode === "ne" ? anchorX : anchorX - clampedW;
    const nextY = mode === "se" || mode === "sw" ? anchorY : anchorY - clampedH;

    setCrop({
      x: Math.max(0, Math.min(1 - clampedW, nextX)),
      y: Math.max(0, Math.min(1 - clampedH, nextY)),
      w: clampedW,
      h: clampedH,
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleZoomSlider = (nextZoom: number) => {
    const cx = crop.x + crop.w / 2;
    const cy = crop.y + crop.h / 2;
    setCrop(
      fitCropToAspect(photo.width, photo.height, targetAspect, cx, cy, nextZoom)
    );
  };

  const handleApply = () => {
    const centerX = Math.round((crop.x + crop.w / 2) * 100);
    const centerY = Math.round((crop.y + crop.h / 2) * 100);
    onApply({
      fit: fitMode,
      customCrop: fitMode === "cover" ? crop : undefined,
      focusX: centerX,
      focusY: centerY,
      zoom: 1,
      panX: 0,
      panY: 0,
    });
    onClose();
  };

  // Live preview dimensions
  const previewW = 160;
  const previewH = Math.round(previewW / targetAspect);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atur Crop Foto"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121216] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-ui-display text-base font-semibold text-white">
              Atur Crop & Fokus Foto
            </h2>
            <p className="text-xs text-zinc-400">
              Seret kotak kuning ke area wajah/subjek yang ingin ditampilkan,
              atau tarik sudutnya untuk zoom.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor crop"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5 lg:flex-row">
          {/* Interactive Original Image Canvas */}
          <div className="flex flex-1 items-center justify-center rounded-xl border border-white/10 bg-[#08080A] p-4">
            <div
              ref={containerRef}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{
                aspectRatio: `${photo.width} / ${photo.height}`,
              }}
              className="relative max-h-[42vh] sm:max-h-[58vh] max-w-full select-none overflow-hidden"
            >
              <img
                src={photo.url}
                alt={photo.fileName}
                draggable={false}
                referrerPolicy="no-referrer"
                className="block h-full w-full object-contain"
              />

              {fitMode === "cover" ? (
                <>
                  {/* Dimmed overlay outside crop box using box-shadow */}
                  <div
                    onPointerDown={(e) => startDrag(e, "move")}
                    style={{
                      left: `${crop.x * 100}%`,
                      top: `${crop.y * 100}%`,
                      width: `${crop.w * 100}%`,
                      height: `${crop.h * 100}%`,
                      boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.62)",
                    }}
                    className="absolute cursor-move border-2 border-[#F2B705] touch-none"
                  >
                    {/* Rule of thirds guide */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      <div className="border-r border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-r border-b border-white/25" />
                      <div className="border-b border-white/25" />
                      <div className="border-r border-white/25" />
                      <div className="border-r border-white/25" />
                      <div />
                    </div>

                    {/* 4 Aspect-locked Corner Handles (larger touch targets on mobile) */}
                    <button
                      type="button"
                      aria-label="Ubah ukuran sudut kiri atas"
                      onPointerDown={(e) => startDrag(e, "nw")}
                      className="absolute -left-3 -top-3 sm:-left-2 sm:-top-2 h-6 w-6 sm:h-4 sm:w-4 cursor-nwse-resize rounded-sm border border-[#0A0A0C] bg-[#F2B705] touch-none"
                    />
                    <button
                      type="button"
                      aria-label="Ubah ukuran sudut kanan atas"
                      onPointerDown={(e) => startDrag(e, "ne")}
                      className="absolute -right-3 -top-3 sm:-right-2 sm:-top-2 h-6 w-6 sm:h-4 sm:w-4 cursor-nesw-resize rounded-sm border border-[#0A0A0C] bg-[#F2B705] touch-none"
                    />
                    <button
                      type="button"
                      aria-label="Ubah ukuran sudut kiri bawah"
                      onPointerDown={(e) => startDrag(e, "sw")}
                      className="absolute -bottom-3 -left-3 sm:-bottom-2 sm:-left-2 h-6 w-6 sm:h-4 sm:w-4 cursor-nesw-resize rounded-sm border border-[#0A0A0C] bg-[#F2B705] touch-none"
                    />
                    <button
                      type="button"
                      aria-label="Ubah ukuran sudut kanan bawah"
                      onPointerDown={(e) => startDrag(e, "se")}
                      className="absolute -bottom-3 -right-3 sm:-bottom-2 sm:-right-2 h-6 w-6 sm:h-4 sm:w-4 cursor-nwse-resize rounded-sm border border-[#0A0A0C] bg-[#F2B705] touch-none"
                    />
                  </div>
                </>
              ) : (
                <div className="pointer-events-none absolute inset-0 border-2 border-dashed border-[#F2B705]/75" />
              )}
            </div>
          </div>

          {/* Right Side: Live Result Preview & Quick Controls */}
          <div className="flex w-full shrink-0 flex-col justify-between gap-4 lg:w-64">
            <div className="space-y-4">
              {/* Mode switcher */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Mode Pemotongan
                </label>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] p-1">
                  <button
                    type="button"
                    onClick={() => setFitMode("cover")}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      fitMode === "cover"
                        ? "bg-[#24242A] text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Crop Bingkai
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitMode("contain")}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      fitMode === "contain"
                        ? "bg-[#24242A] text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Utuh Tanpa Crop
                  </button>
                </div>
              </div>

              {/* Live Slot Preview */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-400">
                  <span>Pratinjau Hasil di Slot</span>
                  <span className="font-ui-mono">
                    {Math.round(slotBoxW)}×{Math.round(slotBoxH)}
                  </span>
                </div>
                <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#09090B] p-3">
                  <div
                    style={{
                      width: `${previewW}px`,
                      height: `${Math.min(190, Math.max(48, previewH))}px`,
                      aspectRatio: `${slotBoxW} / ${slotBoxH}`,
                    }}
                    className="relative overflow-hidden rounded border border-white/15 bg-zinc-900"
                  >
                    {fitMode === "contain" ? (
                      <img
                        src={photo.url}
                        alt="Pratinjau utuh"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <img
                        src={photo.url}
                        alt="Pratinjau hasil crop"
                        referrerPolicy="no-referrer"
                        style={{
                          position: "absolute",
                          maxWidth: "none",
                          maxHeight: "none",
                          width: `${(1 / crop.w) * 100}%`,
                          height: `${(1 / crop.h) * 100}%`,
                          left: `${-(crop.x / crop.w) * 100}%`,
                          top: `${-(crop.y / crop.h) * 100}%`,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Zoom Slider */}
              {fitMode === "cover" && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-zinc-300">Zoom Area Crop</span>
                    <span className="font-ui-mono text-[#F2B705]">
                      {currentZoom.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.05}
                    value={currentZoom}
                    onChange={(e) => handleZoomSlider(Number(e.target.value))}
                    className="w-full accent-[#F2B705]"
                  />

                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCrop(
                          fitCropToAspect(
                            photo.width,
                            photo.height,
                            targetAspect,
                            0.5,
                            0.2,
                            currentZoom
                          )
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-white/25"
                    >
                      Fokus Atas / Wajah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCrop(
                          fitCropToAspect(
                            photo.width,
                            photo.height,
                            targetAspect,
                            0.5,
                            0.5,
                            currentZoom
                          )
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-white/25"
                    >
                      Fokus Tengah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCrop(
                          fitCropToAspect(
                            photo.width,
                            photo.height,
                            targetAspect,
                            0.5,
                            0.8,
                            currentZoom
                          )
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-white/25"
                    >
                      Fokus Bawah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCrop(
                          fitCropToAspect(
                            photo.width,
                            photo.height,
                            targetAspect,
                            0.5,
                            0.5,
                            1
                          )
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-white/25"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                </div>
              )}

              {fitMode === "contain" && (
                <div className="rounded-lg border border-white/10 bg-[#0B0B0D] p-3 text-xs leading-relaxed text-zinc-400">
                  <div className="mb-1 flex items-center gap-1.5 font-medium text-zinc-200">
                    <Maximize2 className="h-3.5 w-3.5 text-[#F2B705]" />
                    Seluruh Foto Ditampilkan
                  </div>
                  Tidak ada bagian wajah atau subjek yang terpotong. Warna
                  latar slide akan mengisi ruang kosong di sisinya.
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex items-center gap-2 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-white/15 bg-transparent py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#F2B705] py-2 text-xs font-semibold text-[#0A0A0C] hover:bg-[#eab308]"
              >
                <Check className="h-3.5 w-3.5" />
                Terapkan Crop
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
