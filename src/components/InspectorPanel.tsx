import React, { useEffect, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crop,
  Crosshair,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  Type,
} from "lucide-react";
import {
  CarouselSlide,
  CustomTextLayer,
  DesignOverlayImage,
  FONT_GROUPS,
  FontFamilyOption,
  LAYOUT_OPTIONS,
  PhotoSlot,
  SlideBgStyle,
  SlideLayoutType,
  UploadedPhoto,
} from "../types/carousel";
import { ensureGoogleFontLoaded } from "../utils/fontLoader";
import { getSuggestedTextColor, resolveSlideBgColor } from "../utils/imageHelpers";

export type InspectorTab = "text" | "layout" | "photo";

interface InspectorPanelProps {
  slide: CarouselSlide | null;
  activeSlotId: string | null;
  activeTab?: InspectorTab;
  onTabChange?: (tab: InspectorTab) => void;
  photos: UploadedPhoto[];
  photosMap: Map<string, UploadedPhoto>;
  onSelectSlot: (slotId: string) => void;
  onUpdateSlide: (patch: Partial<CarouselSlide>) => void;
  onChangeLayout: (layout: SlideLayoutType) => void;
  onRerollLayout: () => void;
  onUpdateSlot: (slotId: string, patch: Partial<PhotoSlot>) => void;
  onOpenCropModal?: (slotId: string) => void;
}

const TEXT_COLOR_PRESETS = [
  { label: "Putih", hex: "#FFFFFF" },
  { label: "Hitam Arang", hex: "#141416" },
  { label: "Krem Hangat", hex: "#F5EFE6" },
  { label: "Emas Editorial", hex: "#F2B705" },
  { label: "Abu Gelap", hex: "#3F3F46" },
];

const BG_STYLE_OPTIONS: Array<{ id: SlideBgStyle; label: string; swatch: string }> = [
  { id: "white", label: "Putih", swatch: "#FFFFFF" },
  { id: "cream", label: "Krem", swatch: "#F6F3EC" },
  { id: "black", label: "Hitam", swatch: "#0E0E11" },
  { id: "dominant", label: "Warna Foto", swatch: "#6E5A4F" },
  { id: "custom", label: "Kustom", swatch: "#F2B705" },
];

const SOCIAL_LOGO_PRESETS = [
  {
    id: "instagram" as const,
    label: "IG",
    badgeBg: "#E1306C",
    src: "https://cdn.simpleicons.org/instagram/ffffff",
  },
  {
    id: "tiktok" as const,
    label: "TikTok",
    badgeBg: "#111114",
    src: "https://cdn.simpleicons.org/tiktok/ffffff",
  },
  {
    id: "youtube" as const,
    label: "YouTube",
    badgeBg: "#FF0000",
    src: "https://cdn.simpleicons.org/youtube/ffffff",
  },
  {
    id: "facebook" as const,
    label: "Facebook",
    badgeBg: "#1877F2",
    src: "https://cdn.simpleicons.org/facebook/ffffff",
  },
  {
    id: "whatsapp" as const,
    label: "WA",
    badgeBg: "#25D366",
    src: "https://cdn.simpleicons.org/whatsapp/ffffff",
  },
];

const LayoutWireframe: React.FC<{
  layout: SlideLayoutType;
  active: boolean;
}> = ({ layout, active }) => {
  const boxCls = active ? "bg-[#F2B705]/45" : "bg-white/20";
  const lineCls = active ? "bg-[#F2B705]/70" : "bg-white/30";

  switch (layout) {
    case "full-hero":
      return (
        <div className="relative h-10 w-8 overflow-hidden rounded border border-white/15 bg-black/50 p-0.5">
          <div className={`h-full w-full rounded-[2px] ${boxCls}`} />
          <div
            className={`absolute bottom-1.5 left-1 right-1 h-1 rounded-full ${lineCls}`}
          />
        </div>
      );
    case "editorial-frame":
    case "editorial-narrative":
      return (
        <div className="flex h-10 w-8 flex-col items-center justify-between rounded border border-white/15 bg-black/50 p-1.5">
          <div className={`h-5 w-full rounded-[2px] ${boxCls}`} />
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
        </div>
      );
    case "polaroid-classic":
      return (
        <div className="flex h-10 w-8 flex-col justify-between rounded border border-white/15 bg-zinc-200/80 p-1">
          <div className="h-5 w-full rounded-[1px] bg-zinc-700" />
          <div className="mx-auto h-1 w-4 rounded-full bg-zinc-600" />
        </div>
      );
    case "seamless-bridge":
    case "hero-peek":
      return (
        <div className="relative flex h-10 w-8 items-center overflow-hidden rounded border border-white/15 bg-black/50 py-1 pl-1">
          <div className={`h-full w-full ${boxCls}`} />
          <div className="absolute right-0 top-2 h-0.5 w-3 bg-[#F2B705]" />
        </div>
      );
    case "split-2-horizontal":
    case "stacked-collage":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`mt-0.5 h-1 w-4 rounded-full ${lineCls}`} />
        </div>
      );
    case "split-2-vertical":
    case "twin-split":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          </div>
        </div>
      );
    case "asymmetric-2-l":
      return (
        <div className="flex h-10 w-8 gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`w-4 rounded-[1px] ${boxCls}`} />
          <div className="flex flex-1 flex-col gap-0.5">
            <div className={`h-4 rounded-[1px] ${boxCls}`} />
            <div className={`mt-1 h-1 w-full rounded-full ${lineCls}`} />
          </div>
        </div>
      );
    case "quote-with-photos":
      return (
        <div className="flex h-10 w-8 flex-col gap-1 rounded border border-white/15 bg-black/50 p-1">
          <div className={`mt-0.5 h-1.5 w-full rounded-full ${lineCls}`} />
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          </div>
        </div>
      );
    case "triptych-3-stack":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
        </div>
      );
    case "bento-3-mosaic":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className="flex flex-1 flex-col gap-0.5">
              <div className={`flex-1 rounded-[1px] ${boxCls}`} />
              <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            </div>
          </div>
        </div>
      );
    case "magazine-3-cover":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
          <div className={`h-4 rounded-[1px] ${boxCls}`} />
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          </div>
        </div>
      );
    case "filmstrip-3-vertical":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          </div>
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
        </div>
      );
    case "grid-4-story":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`h-1 w-4 rounded-full ${lineCls}`} />
          <div className="grid flex-1 grid-cols-2 gap-0.5">
            <div className={`rounded-[1px] ${boxCls}`} />
            <div className={`rounded-[1px] ${boxCls}`} />
            <div className={`rounded-[1px] ${boxCls}`} />
            <div className={`rounded-[1px] ${boxCls}`} />
          </div>
        </div>
      );
    case "bento-4-editorial":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`h-4 rounded-[1px] ${boxCls}`} />
          <div className="flex flex-1 gap-0.5">
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
            <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          </div>
        </div>
      );
  }
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  slide,
  activeSlotId,
  activeTab,
  onTabChange,
  photos,
  photosMap,
  onSelectSlot,
  onUpdateSlide,
  onChangeLayout,
  onRerollLayout,
  onUpdateSlot,
  onOpenCropModal,
}) => {
  const [internalTab, setInternalTab] = useState<InspectorTab>("text");
  const [layoutFilter, setLayoutFilter] = useState<"all" | "1" | "2" | "3-4">(
    "all"
  );
  const [customFontInput, setCustomFontInput] = useState("");
  const [fontCategoryIdx, setFontCategoryIdx] = useState<number>(0);
  const [deviceBgPhoto, setDeviceBgPhoto] = useState<{
    id: string;
    fileName: string;
    url: string;
  } | null>(null);

  const tab = activeTab ?? internalTab;
  const setTab = (next: InspectorTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  useEffect(() => {
    const group = FONT_GROUPS[fontCategoryIdx];
    if (group) {
      group.fonts.forEach((f) => {
        void ensureGoogleFontLoaded(f.name);
      });
    }
  }, [fontCategoryIdx]);

  if (!slide) {
    return (
      <aside className="flex w-full flex-col items-center justify-center rounded-xl border border-white/10 bg-[#121215] p-6 text-center lg:w-[360px] lg:shrink-0">
        <p className="text-sm font-medium text-zinc-300">
          Belum ada slide aktif
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Unggah foto atau muat contoh foto untuk mulai menyunting slide.
        </p>
      </aside>
    );
  }

  const activeSlot =
    slide.photoSlots.find((s) => s.id === activeSlotId) ||
    slide.photoSlots[0] ||
    null;

  const hasOverlay =
    slide.layoutType === "full-hero" || slide.layoutType === "seamless-bridge";

  const handleBgChange = (bgStyle: SlideBgStyle, customHex?: string) => {
    const nextBgHex = resolveSlideBgColor(
      {
        bgStyle,
        customBgColor: customHex ?? slide.customBgColor,
        photoSlots: slide.photoSlots,
      },
      photosMap
    );
    onUpdateSlide({
      bgStyle,
      ...(customHex ? { customBgColor: customHex } : {}),
      textColor: getSuggestedTextColor(nextBgHex, hasOverlay),
    });
  };

  const handleDeviceBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      const customId = `device-bg-${Date.now()}`;
      setDeviceBgPhoto({ id: customId, fileName: file.name, url: dataUrl });
      photosMap.set(customId, {
        id: customId,
        fileName: file.name,
        url: dataUrl,
        width: 1080,
        height: 1350,
        orientation: "Portrait",
        dominantColor: "#18181B",
        aiBase64: "",
        aiMimeType: file.type || "image/jpeg",
      });
      onUpdateSlide({
        bgPhotoId: customId,
        bgPhotoScale: slide.bgPhotoScale ?? 1,
        bgPhotoOffsetX: slide.bgPhotoOffsetX ?? 0,
        bgPhotoOffsetY: slide.bgPhotoOffsetY ?? 0,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const currentFrameAdj = activeSlot
    ? slide.frameAdjustments?.[activeSlot.id] ?? {}
    : {};

  const updateFrameAdj = (patch: { scaleX?: number; scaleY?: number }) => {
    if (!activeSlot) return;
    onUpdateSlide({
      frameAdjustments: {
        ...(slide.frameAdjustments ?? {}),
        [activeSlot.id]: {
          ...currentFrameAdj,
          ...patch,
        },
      },
    });
  };

  const bgScale = slide.bgPhotoScale ?? 1;
  const bgOffsetX = slide.bgPhotoOffsetX ?? 0;
  const bgOffsetY = slide.bgPhotoOffsetY ?? 0;

  const collageOffsetX = slide.collageOffsetX ?? 0;
  const collageOffsetY = slide.collageOffsetY ?? 0;
  const collageRotation = slide.collageRotation ?? 0;

  return (
    <aside
      aria-label="Panel Editor Slide"
      className="flex w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-[#121215] lg:max-h-[calc(100vh-140px)] lg:w-[360px] lg:shrink-0"
    >
      {/* Tab Navigation */}
      <div className="grid grid-cols-3 border-b border-white/10 bg-[#16161A] p-1">
        <button
          type="button"
          onClick={() => setTab("text")}
          className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-medium transition-colors ${
            tab === "text"
              ? "bg-[#24242A] text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Type className="h-3.5 w-3.5" />
          Teks & Font
        </button>
        <button
          type="button"
          onClick={() => setTab("layout")}
          className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-medium transition-colors ${
            tab === "layout"
              ? "bg-[#24242A] text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          Layout & Latar
        </button>
        <button
          type="button"
          onClick={() => setTab("photo")}
          className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-medium transition-colors ${
            tab === "photo"
              ? "bg-[#24242A] text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Crosshair className="h-3.5 w-3.5" />
          Posisi Foto
        </button>
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {tab === "text" && (
          <>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Headline Slide
              </label>
              <input
                type="text"
                value={slide.headline}
                onChange={(e) => onUpdateSlide({ headline: e.target.value })}
                placeholder="Tulis judul singkat yang memikat..."
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-base text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Kutipan / Narasi Puitis
              </label>
              <textarea
                rows={3}
                value={slide.quote}
                onChange={(e) => onUpdateSlide({ quote: e.target.value })}
                placeholder="Ceritakan momen di balik foto ini..."
                className="w-full resize-none rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-base text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none sm:text-sm"
              />
            </div>

            {/* Tambah Teks Bebas */}
            <div className="space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Teks Tambahan Bebas
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const newText: CustomTextLayer = {
                      id: `txt-${Date.now()}`,
                      text: "Teks tambahan",
                      x: 540,
                      y: 1160,
                      fontSize: 34,
                      fontFamily: slide.fontFamily,
                      color: slide.textColor,
                      align: "center",
                      rotation: 0,
                    };
                    onUpdateSlide({
                      customTexts: [...(slide.customTexts ?? []), newText],
                    });
                  }}
                  className="rounded-md bg-[#F2B705] px-2.5 py-1 text-[11px] font-semibold text-[#0A0A0C] hover:brightness-105"
                >
                  + Tambah Teks
                </button>
              </div>

              {(slide.customTexts ?? []).length === 0 ? (
                <p className="text-[11px] text-zinc-500">
                  Tambahkan label, watermark, atau catatan bebas lalu seret
                  langsung di kanvas.
                </p>
              ) : (
                <div className="space-y-2">
                  {(slide.customTexts ?? []).map((t) => (
                    <div
                      key={t.id}
                      className="space-y-1.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={t.text}
                          onChange={(e) =>
                            onUpdateSlide({
                              customTexts: (slide.customTexts ?? []).map(
                                (item) =>
                                  item.id === t.id
                                    ? { ...item, text: e.target.value }
                                    : item
                              ),
                            })
                          }
                          className="min-w-0 flex-1 rounded border border-white/15 bg-[#141418] px-2 py-1 text-xs text-zinc-100 focus:border-[#F2B705] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSlide({
                              customTexts: (slide.customTexts ?? []).filter(
                                (item) => item.id !== t.id
                              ),
                            })
                          }
                          className="rounded px-1.5 py-1 text-[11px] text-rose-400 hover:bg-rose-500/15"
                        >
                          Hapus
                        </button>
                      </div>
                      <label className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                        <span>Ukuran ({t.fontSize}px)</span>
                        <input
                          type="range"
                          min={18}
                          max={96}
                          value={t.fontSize}
                          onChange={(e) =>
                            onUpdateSlide({
                              customTexts: (slide.customTexts ?? []).map(
                                (item) =>
                                  item.id === t.id
                                    ? { ...item, fontSize: Number(e.target.value) }
                                    : item
                              ),
                            })
                          }
                          className="w-28 accent-[#F2B705]"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Online Google Fonts selector */}
            <div className="border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">
                  Google Fonts Online (28+ Pilihan)
                </label>
                <span className="max-w-[130px] truncate font-ui-mono text-[11px] text-[#F2B705]">
                  {slide.fontFamily}
                </span>
              </div>

              <div className="studio-scroll mb-2.5 flex items-center gap-1 overflow-x-auto pb-1">
                {FONT_GROUPS.map((group, idx) => (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() => setFontCategoryIdx(idx)}
                    className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      fontCategoryIdx === idx
                        ? "bg-[#26262C] text-white"
                        : "bg-[#0B0B0D] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {group.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {FONT_GROUPS[fontCategoryIdx]?.fonts.map((font) => {
                  const selected = slide.fontFamily === font.name;
                  return (
                    <button
                      key={font.name}
                      type="button"
                      onClick={() => {
                        void ensureGoogleFontLoaded(font.name);
                        onUpdateSlide({
                          fontFamily: font.name as FontFamilyOption,
                        });
                      }}
                      style={{ fontFamily: `"${font.name}", sans-serif` }}
                      className={`truncate rounded-lg border px-2.5 py-2 text-left text-sm transition-colors ${
                        selected
                          ? "border-[#F2B705] bg-[#F2B705]/10 text-[#F2B705]"
                          : "border-white/10 bg-[#0B0B0D] text-zinc-200 hover:border-white/25"
                      }`}
                    >
                      {font.previewLabel}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = customFontInput.trim();
                  if (!clean) return;
                  void ensureGoogleFontLoaded(clean);
                  onUpdateSlide({ fontFamily: clean });
                  setCustomFontInput("");
                }}
                className="mt-2.5 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={customFontInput}
                  onChange={(e) => setCustomFontInput(e.target.value)}
                  placeholder="Ketik nama Google Font lain (mis. Lora, Poppins)..."
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-base text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none sm:text-xs"
                />
                <button
                  type="submit"
                  className="shrink-0 whitespace-nowrap rounded-lg border border-white/15 bg-[#1C1C22] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F2B705] hover:text-[#F2B705]"
                >
                  Muat
                </button>
              </form>
            </div>

            {/* Font sizes */}
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Ukuran Judul</span>
                  <span className="font-ui-mono text-zinc-200">
                    {slide.headlineSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={36}
                  max={110}
                  value={slide.headlineSize}
                  onChange={(e) =>
                    onUpdateSlide({ headlineSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Ukuran Kutipan</span>
                  <span className="font-ui-mono text-zinc-200">
                    {slide.quoteSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={48}
                  value={slide.quoteSize}
                  onChange={(e) =>
                    onUpdateSlide({ quoteSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>
            </div>

            {/* Alignment & Text Color */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Perataan Teks
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] p-1">
                  {(
                    [
                      { id: "left", icon: AlignLeft, label: "Kiri" },
                      { id: "center", icon: AlignCenter, label: "Tengah" },
                      { id: "right", icon: AlignRight, label: "Kanan" },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateSlide({ textAlign: item.id })}
                        className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
                          slide.textAlign === item.id
                            ? "bg-[#24242A] text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Warna Teks
                </label>
                <div className="flex items-center gap-2">
                  {TEXT_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.label}
                      onClick={() => onUpdateSlide({ textColor: preset.hex })}
                      style={{ backgroundColor: preset.hex }}
                      className={`h-7 w-7 rounded-md border transition-transform ${
                        slide.textColor.toLowerCase() === preset.hex.toLowerCase()
                          ? "scale-110 border-[#F2B705] ring-2 ring-[#F2B705]/40"
                          : "border-white/20"
                      }`}
                    />
                  ))}
                  <label className="ml-auto flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-[#0B0B0D] px-2 py-1 text-xs text-zinc-300">
                    <input
                      type="color"
                      value={slide.textColor}
                      onChange={(e) =>
                        onUpdateSlide({ textColor: e.target.value })
                      }
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span className="font-ui-mono text-[11px]">
                      {slide.textColor.toUpperCase()}
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Text Position & Tilt / Rotation */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Posisi & Kemiringan Teks
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlide({
                      textOffsetX: 0,
                      textOffsetY: 0,
                      textRotation: 0,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F2B705] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Teks
                </button>
              </div>

              <div className="space-y-2 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">
                    Kemiringan Teks (Rotasi)
                  </span>
                  <span className="font-ui-mono text-[#F2B705]">
                    {(slide.textRotation ?? 0) > 0
                      ? `+${slide.textRotation}°`
                      : `${slide.textRotation ?? 0}°`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={1}
                  value={slide.textRotation ?? 0}
                  onChange={(e) =>
                    onUpdateSlide({ textRotation: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
                <div className="grid grid-cols-5 gap-1">
                  {[-15, -6, 0, 6, 15].map((deg) => {
                    const active = (slide.textRotation ?? 0) === deg;
                    return (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => onUpdateSlide({ textRotation: deg })}
                        className={`rounded border py-1 font-ui-mono text-[11px] transition-colors ${
                          active
                            ? "border-[#F2B705] bg-[#F2B705]/15 text-[#F2B705]"
                            : "border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/25"
                        }`}
                      >
                        {deg > 0 ? `+${deg}°` : `${deg}°`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-200">
                    Geser Posisi Teks
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSlide({ textOffsetX: 0, textOffsetY: 0 })
                    }
                    className="text-[11px] font-medium text-[#F2B705] hover:underline"
                  >
                    Tengahkan (0,0)
                  </button>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">Geser Kiri / Kanan</span>
                    <span className="font-ui-mono text-zinc-200">
                      {(slide.textOffsetX ?? 0) > 0
                        ? `+${slide.textOffsetX}`
                        : slide.textOffsetX ?? 0}
                      px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-520}
                    max={520}
                    step={4}
                    value={slide.textOffsetX ?? 0}
                    onChange={(e) =>
                      onUpdateSlide({ textOffsetX: Number(e.target.value) })
                    }
                    className="w-full accent-[#F2B705]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">Geser Atas / Bawah</span>
                    <span className="font-ui-mono text-zinc-200">
                      {(slide.textOffsetY ?? 0) > 0
                        ? `+${slide.textOffsetY}`
                        : slide.textOffsetY ?? 0}
                      px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-660}
                    max={660}
                    step={4}
                    value={slide.textOffsetY ?? 0}
                    onChange={(e) =>
                      onUpdateSlide({ textOffsetY: Number(e.target.value) })
                    }
                    className="w-full accent-[#F2B705]"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-zinc-500">
                    Geser halus teks
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Geser teks ke kiri"
                      onClick={() =>
                        onUpdateSlide({
                          textOffsetX: Math.max(
                            -520,
                            (slide.textOffsetX ?? 0) - 12
                          ),
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser teks ke atas"
                      onClick={() =>
                        onUpdateSlide({
                          textOffsetY: Math.max(
                            -660,
                            (slide.textOffsetY ?? 0) - 12
                          ),
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser teks ke bawah"
                      onClick={() =>
                        onUpdateSlide({
                          textOffsetY: Math.min(
                            660,
                            (slide.textOffsetY ?? 0) + 12
                          ),
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser teks ke kanan"
                      onClick={() =>
                        onUpdateSlide({
                          textOffsetX: Math.min(
                            520,
                            (slide.textOffsetX ?? 0) + 12
                          ),
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === "layout" && (
          <>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">
                  Template Kolase (18 Gaya)
                </label>
                <button
                  type="button"
                  onClick={onRerollLayout}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] hover:underline"
                >
                  <Shuffle className="h-3 w-3" />
                  Acak Ulang Layout
                </button>
              </div>

              <div className="mb-2.5 grid grid-cols-4 gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] p-1">
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "1", label: "1 Foto" },
                    { id: "2", label: "2 Foto" },
                    { id: "3-4", label: "3–4 Foto" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLayoutFilter(f.id)}
                    className={`rounded-md py-1 text-[11px] font-medium transition-colors ${
                      layoutFilter === f.id
                        ? "bg-[#26262C] text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {LAYOUT_OPTIONS.filter(
                  (opt) => layoutFilter === "all" || opt.category === layoutFilter
                ).map((opt) => {
                  const active = slide.layoutType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeLayout(opt.id)}
                      className={`flex items-start gap-2 rounded-lg border p-2 text-left transition-colors ${
                        active
                          ? "border-[#F2B705] bg-[#F2B705]/10"
                          : "border-white/10 bg-[#0B0B0D] hover:border-white/25"
                      }`}
                    >
                      <LayoutWireframe layout={opt.id} active={active} />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-xs font-medium ${
                            active ? "text-[#F2B705]" : "text-zinc-200"
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="line-clamp-2 text-[10px] leading-snug text-zinc-500">
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ganti Warna Latar Slide */}
            <div className="space-y-2.5 border-t border-white/10 pt-4">
              <label className="block text-xs font-medium text-zinc-300">
                Warna Latar Belakang
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {BG_STYLE_OPTIONS.map((b) => {
                  const active = slide.bgStyle === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleBgChange(b.id)}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 text-[10px] font-medium transition-colors ${
                        active
                          ? "border-[#F2B705] bg-[#F2B705]/10 text-[#F2B705]"
                          : "border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: b.swatch }}
                        className="h-4 w-4 rounded-full border border-white/25"
                      />
                      {b.label}
                    </button>
                  );
                })}
              </div>

              {slide.bgStyle === "custom" && (
                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs text-zinc-300">
                  <span>Pilih Warna Kustom</span>
                  <span className="flex items-center gap-2">
                    <span className="font-ui-mono text-[11px] text-zinc-400">
                      {slide.customBgColor.toUpperCase()}
                    </span>
                    <input
                      type="color"
                      value={slide.customBgColor}
                      onChange={(e) => handleBgChange("custom", e.target.value)}
                      className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </span>
                </label>
              )}
            </div>

            {/* Background Foto dari Perangkat + Sambungan Slide Sebelum/Sesudahnya */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Latar Belakang Foto
                </span>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded bg-[#F2B705] px-2 py-0.5 text-[11px] font-semibold text-[#0A0A0C] hover:brightness-105">
                    Pilih dari Perangkat
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleDeviceBgUpload}
                    />
                  </label>
                  {slide.bgPhotoId && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlide({
                          bgPhotoId: null,
                          bgSpanPrev: false,
                          bgSpanNext: false,
                        })
                      }
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              <select
                value={slide.bgPhotoId ?? ""}
                onChange={(e) =>
                  onUpdateSlide({ bgPhotoId: e.target.value || null })
                }
                className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-2.5 py-2 text-xs text-zinc-100 focus:border-[#F2B705] focus:outline-none"
              >
                <option value="">Tanpa Foto Latar (Warna Saja)</option>
                {deviceBgPhoto && (
                  <option value={deviceBgPhoto.id}>
                    Perangkat — {deviceBgPhoto.fileName}
                  </option>
                )}
                {photos.map((p, idx) => (
                  <option key={p.id} value={p.id}>
                    Foto #{idx + 1} — {p.fileName}
                  </option>
                ))}
              </select>

              {slide.bgPhotoId && (
                <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                  {/* Sambung ke slide sebelum & sesudahnya */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-medium text-zinc-300">
                      Rentang Latar Antar-Slide
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex cursor-pointer items-center justify-between rounded border border-white/15 bg-[#16161A] px-2 py-1.5 text-[10px] text-zinc-200">
                        <span>Ke Slide Sebelumnya</span>
                        <input
                          type="checkbox"
                          checked={Boolean(slide.bgSpanPrev)}
                          onChange={(e) =>
                            onUpdateSlide({ bgSpanPrev: e.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-[#F2B705]"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center justify-between rounded border border-white/15 bg-[#16161A] px-2 py-1.5 text-[10px] text-zinc-200">
                        <span>Ke Slide Berikutnya</span>
                        <input
                          type="checkbox"
                          checked={Boolean(slide.bgSpanNext)}
                          onChange={(e) =>
                            onUpdateSlide({ bgSpanNext: e.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-[#F2B705]"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Preset background tersambung antar-slide */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-zinc-300">
                        Preset Posisi Latar
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlide({
                            bgPhotoScale: 1,
                            bgPhotoOffsetX: 0,
                            bgPhotoOffsetY: 0,
                            bgSpanPrev: false,
                            bgSpanNext: false,
                          })
                        }
                        className="text-[10px] font-medium text-[#F2B705] hover:underline"
                      >
                        Reset Latar
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlide({
                            bgPhotoScale: 2,
                            bgPhotoOffsetX: -100,
                            bgPhotoOffsetY: 0,
                          })
                        }
                        className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                      >
                        Kiri (Slide 1)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlide({
                            bgPhotoScale: 2,
                            bgPhotoOffsetX: 100,
                            bgPhotoOffsetY: 0,
                          })
                        }
                        className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                      >
                        Kanan (Slide 2)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSlide({
                            bgPhotoScale: 1.5,
                            bgPhotoOffsetX: 0,
                            bgPhotoOffsetY: 0,
                          })
                        }
                        className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                      >
                        Tengah (1.5×)
                      </button>
                    </div>
                  </div>

                  {/* Ukuran / Skala Latar */}
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                      <span>Ukuran / Skala Latar</span>
                      <span className="font-ui-mono text-zinc-200">
                        {Math.round(bgScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={350}
                      step={5}
                      value={Math.round(bgScale * 100)}
                      onChange={(e) =>
                        onUpdateSlide({
                          bgPhotoScale: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-[#F2B705]"
                    />
                  </div>

                  {/* Geser Horizontal (Kiri / Kanan) */}
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                      <span>Geser Horizontal (Kiri / Kanan)</span>
                      <span className="font-ui-mono text-zinc-200">
                        {bgOffsetX > 0 ? `+${bgOffsetX}%` : `${bgOffsetX}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      step={1}
                      value={bgOffsetX}
                      onChange={(e) =>
                        onUpdateSlide({
                          bgPhotoOffsetX: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#F2B705]"
                    />
                  </div>

                  {/* Geser Vertikal (Atas / Bawah) */}
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                      <span>Geser Vertikal (Atas / Bawah)</span>
                      <span className="font-ui-mono text-zinc-200">
                        {bgOffsetY > 0 ? `+${bgOffsetY}%` : `${bgOffsetY}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      step={1}
                      value={bgOffsetY}
                      onChange={(e) =>
                        onUpdateSlide({
                          bgPhotoOffsetY: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#F2B705]"
                    />
                  </div>

                  {/* Blur & Dim */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="space-y-1 text-[11px] text-zinc-400">
                      <span>Blur ({slide.bgPhotoBlur ?? 14}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={36}
                        value={slide.bgPhotoBlur ?? 14}
                        onChange={(e) =>
                          onUpdateSlide({ bgPhotoBlur: Number(e.target.value) })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-zinc-400">
                      <span>
                        Gelap ({Math.round((slide.bgPhotoDim ?? 0.35) * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={Math.round((slide.bgPhotoDim ?? 0.35) * 100)}
                        onChange={(e) =>
                          onUpdateSlide({
                            bgPhotoDim: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Tambah Ikon / Logo Sosial Media atau Gambar */}
            <div className="space-y-2 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">
                  Ikon Sosmed & Gambar
                </span>
                <label className="cursor-pointer rounded border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] text-zinc-200 hover:bg-white/20">
                  + Upload Gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = URL.createObjectURL(file);
                      const item: DesignOverlayImage = {
                        id: `img-${Date.now()}`,
                        kind: "custom",
                        label: file.name,
                        src: url,
                        x: 540,
                        y: 675,
                        size: 160,
                        rotation: 0,
                        opacity: 1,
                      };
                      onUpdateSlide({
                        overlayImages: [...(slide.overlayImages ?? []), item],
                      });
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SOCIAL_LOGO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const item: DesignOverlayImage = {
                        id: `logo-${preset.id}-${Date.now()}`,
                        kind: preset.id,
                        label: preset.label,
                        src: preset.src,
                        x: 140,
                        y: 1220,
                        size: 76,
                        rotation: 0,
                        opacity: 1,
                        badgeBg: preset.badgeBg,
                      };
                      onUpdateSlide({
                        overlayImages: [...(slide.overlayImages ?? []), item],
                      });
                    }}
                    className="rounded border border-white/15 bg-[#0B0B0D] px-2 py-1 text-[11px] text-zinc-200 hover:border-[#F2B705]"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>

              {(slide.overlayImages ?? []).map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5"
                >
                  <span className="truncate text-[11px] text-zinc-200">
                    {o.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={40}
                      max={420}
                      value={o.size}
                      onChange={(e) =>
                        onUpdateSlide({
                          overlayImages: (slide.overlayImages ?? []).map(
                            (item) =>
                              item.id === o.id
                                ? { ...item, size: Number(e.target.value) }
                                : item
                          ),
                        })
                      }
                      className="w-20 accent-[#F2B705]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlide({
                          overlayImages: (slide.overlayImages ?? []).filter(
                            (item) => item.id !== o.id
                          ),
                        })
                      }
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Gutter & Seamless Line */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Jarak Bingkai (Gutter)</span>
                  <span className="font-ui-mono text-zinc-200">
                    {slide.gutterSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={64}
                  value={slide.gutterSize}
                  onChange={(e) =>
                    onUpdateSlide({ gutterSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-xs">
                <span className="text-zinc-200">
                  Garis Aksen Seamless Antar-Slide
                </span>
                <input
                  type="checkbox"
                  checked={slide.seamlessOverlay}
                  onChange={(e) =>
                    onUpdateSlide({ seamlessOverlay: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#F2B705]"
                />
              </label>
            </div>
          </>
        )}

        {tab === "photo" && (
          <>
            {/* Geser & Rotasi Blok Kolase Bebas + Antar-Slide */}
            <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200">
                  Geser Kolase (Bebas & Antar-Slide)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlide({
                      collageOffsetX: 0,
                      collageOffsetY: 0,
                      collageRotation: 0,
                    })
                  }
                  className="text-[11px] font-medium text-[#F2B705] hover:underline"
                >
                  Reset Kolase
                </button>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Geser Horizontal Kolase</span>
                  <span className="font-ui-mono text-zinc-200">
                    {collageOffsetX > 0
                      ? `+${collageOffsetX}px`
                      : `${collageOffsetX}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-900}
                  max={900}
                  step={5}
                  value={collageOffsetX}
                  onChange={(e) =>
                    onUpdateSlide({ collageOffsetX: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Geser Vertikal Kolase</span>
                  <span className="font-ui-mono text-zinc-200">
                    {collageOffsetY > 0
                      ? `+${collageOffsetY}px`
                      : `${collageOffsetY}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-900}
                  max={900}
                  step={5}
                  value={collageOffsetY}
                  onChange={(e) =>
                    onUpdateSlide({ collageOffsetY: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Kemiringan Kolase</span>
                  <span className="font-ui-mono text-zinc-200">
                    {collageRotation > 0
                      ? `+${collageRotation}°`
                      : `${collageRotation}°`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={collageRotation}
                  onChange={(e) =>
                    onUpdateSlide({ collageRotation: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateSlide({ collageOffsetX: -360 })}
                  className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                >
                  Nyebrang Kiri
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlide({ collageOffsetX: 0, collageOffsetY: 0 })
                  }
                  className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                >
                  Tengah
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSlide({ collageOffsetX: 360 })}
                  className="rounded border border-white/15 bg-[#16161A] px-1.5 py-1 text-[10px] text-zinc-200 hover:border-[#F2B705]"
                >
                  Nyebrang Kanan
                </button>
              </div>
            </div>

            {slide.photoSlots.length > 1 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Pilih Slot Foto pada Slide Ini
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {slide.photoSlots.map((slot, idx) => {
                    const p = photosMap.get(slot.photoId);
                    const selected = activeSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => onSelectSlot(slot.id)}
                        className={`flex items-center gap-2 rounded-lg border p-1.5 text-left text-xs ${
                          selected
                            ? "border-[#F2B705] bg-[#F2B705]/10 text-[#F2B705]"
                            : "border-white/10 bg-[#0B0B0D] text-zinc-300"
                        }`}
                      >
                        {p && (
                          <img
                            src={p.url}
                            alt={p.fileName}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded object-cover"
                          />
                        )}
                        <span className="truncate">Slot {idx + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSlot ? (
              <div className="space-y-4">
                {/* Atur Ukuran Bingkai Kolase */}
                <div className="space-y-2 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-200">
                      Ukuran Bingkai Kolase
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...(slide.frameAdjustments ?? {}) };
                        delete next[activeSlot.id];
                        onUpdateSlide({ frameAdjustments: next });
                      }}
                      className="text-[11px] font-medium text-[#F2B705] hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-zinc-400">
                      <span>
                        Lebar ({Math.round((currentFrameAdj.scaleX ?? 1) * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={65}
                        max={135}
                        value={Math.round((currentFrameAdj.scaleX ?? 1) * 100)}
                        onChange={(e) =>
                          updateFrameAdj({
                            scaleX: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </label>
                    <label className="space-y-1 text-[11px] text-zinc-400">
                      <span>
                        Tinggi ({Math.round((currentFrameAdj.scaleY ?? 1) * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={65}
                        max={135}
                        value={Math.round((currentFrameAdj.scaleY ?? 1) * 100)}
                        onChange={(e) =>
                          updateFrameAdj({
                            scaleY: Number(e.target.value) / 100,
                          })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </label>
                  </div>
                </div>

                {/* Fit mode */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Mode Penyesuaian Bingkai
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/10 bg-[#0B0B0D] p-1">
                    {(
                      [
                        { id: "cover", label: "Penuhi Bingkai" },
                        { id: "contain", label: "Utuh (Tanpa Potong)" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateSlot(activeSlot.id, {
                            fit: m.id,
                            customCrop: undefined,
                            panX: 0,
                            panY: 0,
                          })
                        }
                        className={`rounded-md py-1.5 text-xs font-medium ${
                          activeSlot.fit === m.id
                            ? "bg-[#24242A] text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual crop modal trigger */}
                {onOpenCropModal && (
                  <button
                    type="button"
                    onClick={() => onOpenCropModal(activeSlot.id)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/10 px-3 py-2 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705]/20"
                  >
                    <Crop className="h-3.5 w-3.5" />
                    Crop Foto Manual (Bingkai & Rasio)
                  </button>
                )}

                {/* Zoom control */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-300">Perbesaran (Zoom)</span>
                    <span className="font-ui-mono text-[#F2B705]">
                      {Math.round(activeSlot.zoom * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          zoom: Math.max(
                            0.5,
                            Math.round((activeSlot.zoom - 0.1) * 100) / 100
                          ),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0B0B0D] text-zinc-200 hover:border-white/25"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="range"
                      min={0.5}
                      max={3}
                      step={0.05}
                      value={activeSlot.zoom}
                      onChange={(e) =>
                        onUpdateSlot(activeSlot.id, {
                          zoom: Number(e.target.value),
                        })
                      }
                      className="flex-1 accent-[#F2B705]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          zoom: Math.min(
                            3,
                            Math.round((activeSlot.zoom + 0.1) * 100) / 100
                          ),
                        })
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0B0B0D] text-zinc-200 hover:border-white/25"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Focus / Pan */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-300">Fokus Wajah / Subjek</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          focusX: 50,
                          focusY: 50,
                          panX: 0,
                          panY: 0,
                          zoom: 1,
                          customCrop: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#F2B705] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset Posisi
                    </button>
                  </div>
                  <div className="space-y-2 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                        <span>Horizontal (X)</span>
                        <span className="font-ui-mono">
                          {activeSlot.focusX}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={activeSlot.focusX}
                        onChange={(e) =>
                          onUpdateSlot(activeSlot.id, {
                            focusX: Number(e.target.value),
                            customCrop: undefined,
                          })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                        <span>Vertikal (Y)</span>
                        <span className="font-ui-mono">
                          {activeSlot.focusY}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={activeSlot.focusY}
                        onChange={(e) =>
                          onUpdateSlot(activeSlot.id, {
                            focusY: Number(e.target.value),
                            customCrop: undefined,
                          })
                        }
                        className="w-full accent-[#F2B705]"
                      />
                    </div>
                  </div>
                </div>

                {/* Ganti Foto pada Slot Ini */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Ganti Foto pada Slot Ini
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {photos.map((p, idx) => {
                      const isCurrent = activeSlot.photoId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            onUpdateSlot(activeSlot.id, {
                              photoId: p.id,
                              panX: 0,
                              panY: 0,
                              zoom: 1,
                              customCrop: undefined,
                              focusY: p.orientation === "Portrait" ? 28 : 50,
                            })
                          }
                          title={p.fileName}
                          className={`group relative aspect-square overflow-hidden rounded-md border ${
                            isCurrent
                              ? "border-[#F2B705] ring-2 ring-[#F2B705]/40"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <img
                            src={p.url}
                            alt={p.fileName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <span className="font-ui-mono absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 text-[9px] text-zinc-200">
                            {idx + 1}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-500">
                Slide ini belum memiliki slot foto.
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  );
};