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
          <div className={`absolute bottom-1.5 left-1 right-1 h-1 rounded-full ${lineCls}`} />
        </div>
      );
    case "editorial-frame":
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
      return (
        <div className="relative flex h-10 w-8 items-center overflow-hidden rounded border border-white/15 bg-black/50 py-1 pl-1">
          <div className={`h-full w-full ${boxCls}`} />
          <div className="absolute right-0 top-2 h-0.5 w-3 bg-[#F2B705]" />
        </div>
      );
    case "split-2-horizontal":
      return (
        <div className="flex h-10 w-8 flex-col gap-0.5 rounded border border-white/15 bg-black/50 p-1">
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`flex-1 rounded-[1px] ${boxCls}`} />
          <div className={`mt-0.5 h-1 w-4 rounded-full ${lineCls}`} />
        </div>
      );
    case "split-2-vertical":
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
  const [layoutFilter, setLayoutFilter] = useState<"all" | "1" | "2" | "3-4">("all");
  const [customFontInput, setCustomFontInput] = useState("");
  const [fontCategoryIdx, setFontCategoryIdx] = useState<number>(0);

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
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none"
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
                className="w-full resize-none rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none"
              />
            </div>

            {/* Online Google Fonts selector (28 curated + custom font loader) */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">
                  Google Fonts Online (28+ Pilihan)
                </label>
                <span className="font-ui-mono text-[11px] text-[#F2B705] truncate max-w-[130px]">
                  {slide.fontFamily}
                </span>
              </div>

              {/* Font family category switcher */}
              <div className="studio-scroll mb-2.5 flex items-center gap-1 overflow-x-auto pb-1">
                {FONT_GROUPS.map((group, idx) => (
                  <button
                    key={group.label}
                    type="button"
                    onClick={() => setFontCategoryIdx(idx)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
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

              {/* Custom online Google Font input */}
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
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-base sm:text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#F2B705] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-white/15 bg-[#1C1C22] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#F2B705] hover:text-[#F2B705] whitespace-nowrap shrink-0"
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
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B0B0D] p-1 border border-white/10">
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

              {/* Rotation / Tilt */}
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

              {/* Free Text Position X / Y */}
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
                        : (slide.textOffsetX ?? 0)}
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
                        : (slide.textOffsetY ?? 0)}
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

              <p className="text-[11px] text-zinc-500">
                Seret teks langsung di kanvas untuk memindahkan posisinya, atau
                tarik pegangan putar kuning di atas teks untuk memiringkan.
              </p>
            </div>
          </>
        )}

        {tab === "layout" && (
          <>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">
                  Template Kolase (14 Gaya)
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

              {/* Filter by photo slot count */}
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
                      <div className="shrink-0 pt-0.5">
                        <LayoutWireframe layout={opt.id} active={active} />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={`truncate text-[11px] font-semibold ${
                            active ? "text-[#F2B705]" : "text-zinc-100"
                          }`}
                        >
                          {opt.label}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-zinc-400">
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background / Gutter Color */}
            <div className="border-t border-white/10 pt-4">
              <label className="mb-2 block text-xs font-medium text-zinc-300">
                Warna Latar & Gutter
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "white", label: "Putih Bersih", swatch: "#FAF9F6" },
                    { id: "black", label: "Hitam Pekat", swatch: "#0E0E11" },
                    { id: "cream", label: "Krem Hangat", swatch: "#F3ECE0" },
                    {
                      id: "dominant",
                      label: "Warna Dominan Foto",
                      swatch:
                        (activeSlot &&
                          photosMap.get(activeSlot.photoId)?.dominantColor) ||
                        "#27272A",
                    },
                  ] as const
                ).map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => handleBgChange(bg.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                      slide.bgStyle === bg.id
                        ? "border-[#F2B705] bg-[#F2B705]/10 text-white"
                        : "border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25"
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded border border-white/20"
                      style={{ backgroundColor: bg.swatch }}
                    />
                    <span className="truncate">{bg.label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-2">
                <span className="text-xs text-zinc-400">Warna Kustom</span>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-200">
                  <input
                    type="color"
                    value={
                      slide.bgStyle === "custom"
                        ? slide.customBgColor
                        : resolveSlideBgColor(slide, photosMap)
                    }
                    onChange={(e) => handleBgChange("custom", e.target.value)}
                    className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-ui-mono">
                    {(slide.bgStyle === "custom"
                      ? slide.customBgColor
                      : resolveSlideBgColor(slide, photosMap)
                    ).toUpperCase()}
                  </span>
                </label>
              </div>
            </div>

            {/* Gutter & Seamless Overlay */}
            <div className="space-y-4 border-t border-white/10 pt-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-zinc-300">Jarak Margin / Gutter</span>
                  <span className="font-ui-mono text-zinc-400">
                    {slide.gutterSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={56}
                  value={slide.gutterSize}
                  onChange={(e) =>
                    onUpdateSlide({ gutterSize: Number(e.target.value) })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                <div>
                  <div className="text-xs font-medium text-zinc-100">
                    Seamless Line / Overlay
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Garis aksen tipis yang menyambungkan alur antar-slide
                  </div>
                </div>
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

        {tab === "photo" && activeSlot && (
          <>
            {/* Slot selector when slide has multiple photos */}
            {slide.photoSlots.length > 1 && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Pilih Slot Foto pada Slide
                </label>
                <div className="flex gap-1.5">
                  {slide.photoSlots.map((slot, sIdx) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => onSelectSlot(slot.id)}
                      className={`flex-1 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                        slot.id === activeSlot.id
                          ? "border-[#F2B705] bg-[#F2B705]/10 text-[#F2B705]"
                          : "border-white/10 bg-[#0B0B0D] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Foto {sIdx + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Swap Photo in Slot */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Ganti Foto di Slot Ini
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {photos.map((p, idx) => {
                  const isSelected = activeSlot.photoId === p.id;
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
                        })
                      }
                      title={`Foto #${idx + 1} (${p.orientation})`}
                      className={`relative aspect-square overflow-hidden rounded-md border transition-all ${
                        isSelected
                          ? "border-[#F2B705] ring-2 ring-[#F2B705]/40"
                          : "border-white/10 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={p.url}
                        alt={p.fileName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Crop Studio Trigger */}
            {onOpenCropModal && (
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onOpenCropModal(activeSlot.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#F2B705]/50 bg-[#F2B705]/15 px-3 py-2.5 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705] hover:text-[#0A0A0C]"
                >
                  <Crop className="h-3.5 w-3.5" />
                  Atur Crop Visual (Bebas Pilih Area)
                </button>
                <p className="mt-1.5 text-[11px] text-zinc-400">
                  {activeSlot.customCrop
                    ? "Crop visual kustom sedang aktif pada foto ini."
                    : "Buka jendela crop untuk memilih area wajah/subjek secara presisi."}
                </p>
              </div>
            )}

            {/* Object-fit toggle */}
            <div className="border-t border-white/10 pt-4">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Mode Pembingkaian (Object-Fit)
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] p-1">
                <button
                  type="button"
                  onClick={() => onUpdateSlot(activeSlot.id, { fit: "cover" })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    activeSlot.fit === "cover"
                      ? "bg-[#24242A] text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Penuh (Cover)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlot(activeSlot.id, {
                      fit: "contain",
                      customCrop: undefined,
                    })
                  }
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    activeSlot.fit === "contain"
                      ? "bg-[#24242A] text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Utuh (Contain)
                </button>
              </div>
            </div>

            {/* Zoom & Free Position (Pan) */}
            <div className="space-y-4 border-t border-white/10 pt-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-300">
                    Perbesaran (Zoom)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          zoom: Math.max(
                            0.5,
                            Math.round((activeSlot.zoom - 0.1) * 100) / 100
                          ),
                          customCrop: undefined,
                        })
                      }
                      aria-label="Perkecil zoom"
                      className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-ui-mono min-w-[44px] text-center text-[#F2B705]">
                      {activeSlot.zoom.toFixed(2)}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          zoom: Math.min(
                            3,
                            Math.round((activeSlot.zoom + 0.1) * 100) / 100
                          ),
                          customCrop: undefined,
                        })
                      }
                      aria-label="Perbesar zoom"
                      className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.02}
                  value={activeSlot.zoom}
                  onChange={(e) =>
                    onUpdateSlot(activeSlot.id, {
                      zoom: Number(e.target.value),
                      customCrop: undefined,
                    })
                  }
                  className="w-full accent-[#F2B705]"
                />
              </div>

              {/* Free Pan X / Y + D-pad precision */}
              <div className="space-y-3 rounded-lg border border-white/10 bg-[#0B0B0D] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-200">
                    Geser Posisi Bebas (Pan)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSlot(activeSlot.id, {
                        panX: 0,
                        panY: 0,
                        customCrop: undefined,
                      })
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
                      {activeSlot.panX > 0 ? `+${activeSlot.panX}` : activeSlot.panX}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={0.5}
                    value={activeSlot.panX}
                    onChange={(e) =>
                      onUpdateSlot(activeSlot.id, {
                        panX: Number(e.target.value),
                        customCrop: undefined,
                      })
                    }
                    className="w-full accent-[#F2B705]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-400">Geser Atas / Bawah</span>
                    <span className="font-ui-mono text-zinc-200">
                      {activeSlot.panY > 0 ? `+${activeSlot.panY}` : activeSlot.panY}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={0.5}
                    value={activeSlot.panY}
                    onChange={(e) =>
                      onUpdateSlot(activeSlot.id, {
                        panY: Number(e.target.value),
                        customCrop: undefined,
                      })
                    }
                    className="w-full accent-[#F2B705]"
                  />
                </div>

                {/* Precision D-pad */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-zinc-500">
                    Geser halus (panah keyboard)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Geser kiri 2%"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          panX: Math.max(-100, Math.round((activeSlot.panX - 2) * 10) / 10),
                          customCrop: undefined,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser atas 2%"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          panY: Math.max(-100, Math.round((activeSlot.panY - 2) * 10) / 10),
                          customCrop: undefined,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser bawah 2%"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          panY: Math.min(100, Math.round((activeSlot.panY + 2) * 10) / 10),
                          customCrop: undefined,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Geser kanan 2%"
                      onClick={() =>
                        onUpdateSlot(activeSlot.id, {
                          panX: Math.min(100, Math.round((activeSlot.panX + 2) * 10) / 10),
                          customCrop: undefined,
                        })
                      }
                      className="flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/30"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Crop Focal Anchor (object-position) + 9-point presets */}
              <div className="space-y-3 border-t border-white/10 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    Titik Fokus Crop (Anti-Crop)
                  </span>
                  <span className="font-ui-mono text-[11px] text-zinc-400">
                    {activeSlot.focusX}% · {activeSlot.focusY}%
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  {/* 3x3 Anchor Matrix */}
                  <div className="grid shrink-0 grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#0B0B0D] p-1.5">
                    {[
                      [0, 0],
                      [50, 0],
                      [100, 0],
                      [0, 50],
                      [50, 50],
                      [100, 50],
                      [0, 100],
                      [50, 100],
                      [100, 100],
                    ].map(([fx, fy]) => {
                      const isMatch =
                        Math.abs(activeSlot.focusX - fx) <= 10 &&
                        Math.abs(activeSlot.focusY - fy) <= 10;
                      return (
                        <button
                          key={`${fx}-${fy}`}
                          type="button"
                          title={`Fokus ${fx}% ${fy}%`}
                          onClick={() =>
                            onUpdateSlot(activeSlot.id, {
                              focusX: fx,
                              focusY: fy,
                              customCrop: undefined,
                            })
                          }
                          className={`h-4 w-4 rounded-sm transition-colors ${
                            isMatch
                              ? "bg-[#F2B705]"
                              : "bg-white/15 hover:bg-white/35"
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div>
                      <div className="mb-0.5 flex justify-between text-[11px] text-zinc-400">
                        <span>Fokus X</span>
                        <span className="font-ui-mono">{activeSlot.focusX}%</span>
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
                      <div className="mb-0.5 flex justify-between text-[11px] text-zinc-400">
                        <span>Fokus Y</span>
                        <span className="font-ui-mono">{activeSlot.focusY}%</span>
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
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlot(activeSlot.id, {
                      focusX: 50,
                      focusY: 22,
                      panX: 0,
                      panY: 0,
                      customCrop: undefined,
                    })
                  }
                  className="rounded border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-300 hover:border-white/25"
                >
                  Fokus Wajah (Atas)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSlot(activeSlot.id, {
                      fit: "cover",
                      focusX: 50,
                      focusY: 50,
                      panX: 0,
                      panY: 0,
                      zoom: 1,
                      customCrop: undefined,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0B0B0D] px-2.5 py-1.5 text-[11px] text-zinc-300 hover:border-white/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Semua
                </button>
              </div>
              <p className="text-[11px] text-zinc-500">
                Seret foto langsung di kanvas, klik Atur Crop Visual, atau
                gunakan panah keyboard sebelum mengekspor.
              </p>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
