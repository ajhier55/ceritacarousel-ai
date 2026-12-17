import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { InspectorPanel, InspectorTab } from "./components/InspectorPanel";
import { PhotoCropModal } from "./components/PhotoCropModal";
import { PhotoUploadTray } from "./components/PhotoUploadTray";
import { SlideFrame } from "./components/SlideFrame";
import {
  CarouselSlide,
  LAYOUT_OPTIONS,
  MOOD_OPTIONS,
  MoodTheme,
  PhotoSlot,
  SlideLayoutType,
  StoryPlanResponse,
  UploadedPhoto,
} from "./types/carousel";
import {
  downloadAllSlidesAsZip,
  renderSlideToBlob,
  triggerBlobDownload,
} from "./utils/canvasExporter";
import { createId } from "./utils/id";
import {
  getSuggestedTextColor,
  processSampleImage,
  processUploadedFile,
  resolveSlideBgColor,
} from "./utils/imageHelpers";
import {
  adaptSlotsForLayout,
  buildInitialSlidesFromPhotos,
  computeSlideGeometry,
  createPhotoSlot,
  hydrateSlidesFromAI,
} from "./utils/layoutEngine";

const MAX_PHOTOS = 20;

const SAMPLE_ASSETS = [
  {
    url: "/src/assets/images/sample_cafe_wide_1797467422356.jpg",
    name: "01-suasana-pagi-kafe.jpg",
  },
  {
    url: "/src/assets/images/sample_artisan_pour_1797467420871.jpg",
    name: "02-seduh-manual-barista.jpg",
  },
  {
    url: "/src/assets/images/sample_roastery_beans_1797467422927.jpg",
    name: "03-biji-kopi-sangrai.jpg",
  },
  {
    url: "/src/assets/images/sample_espresso_detail_1797467422266.jpg",
    name: "04-catatan-dan-espresso.jpg",
  },
  {
    url: "/src/assets/images/sample_window_portrait_1797467421623.jpg",
    name: "05-jendela-hujan.jpg",
  },
];

export default function App() {
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [selectedMood, setSelectedMood] = useState<MoodTheme>("auto");
  const [storyTitle, setStoryTitle] = useState<string>("CeritaCarousel Studio");
  const [storyArcSummary, setStoryArcSummary] = useState<string>("");
  const [activeSlideId, setActiveSlideId] = useState<string | null>(null);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("text");
  const [activeElement, setActiveElement] = useState<"photo" | "text">("photo");
  const [cropModalTarget, setCropModalTarget] = useState<{
    slideId: string;
    slotId: string;
    rectW: number;
    rectH: number;
  } | null>(null);

  const [seamlessMode, setSeamlessMode] = useState<boolean>(true);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );
  const [previewWidth, setPreviewWidth] = useState<number>(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 276 : 330
  );
  const [exportScale, setExportScale] = useState<1 | 2 | 3>(2);

  const [isLoadingSamples, setIsLoadingSamples] = useState<boolean>(false);
  const [isComposingAI, setIsComposingAI] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "error" | "info";
    text: string;
  } | null>(null);

  const photosRef = useRef<UploadedPhoto[]>([]);
  photosRef.current = photos;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => {
        if (p.url.startsWith("blob:")) URL.revokeObjectURL(p.url);
      });
    };
  }, []);

  const effectivePreviewWidth =
    viewportWidth < 640
      ? Math.min(previewWidth, Math.max(228, viewportWidth - 68))
      : previewWidth;

  const photosMap = useMemo(
    () => new Map(photos.map((p) => [p.id, p])),
    [photos]
  );

  const activeSlide = useMemo(
    () => slides.find((s) => s.id === activeSlideId) || slides[0] || null,
    [slides, activeSlideId]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (cropModalTarget) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        e.key !== "ArrowLeft" &&
        e.key !== "ArrowRight" &&
        e.key !== "ArrowUp" &&
        e.key !== "ArrowDown"
      ) {
        return;
      }
      if (!activeSlide) return;

      e.preventDefault();
      if (activeElement === "text") {
        const textStep = e.shiftKey ? 24 : 6;
        const tdx =
          e.key === "ArrowLeft"
            ? -textStep
            : e.key === "ArrowRight"
              ? textStep
              : 0;
        const tdy =
          e.key === "ArrowUp"
            ? -textStep
            : e.key === "ArrowDown"
              ? textStep
              : 0;

        setSlides((prev) =>
          prev.map((s) =>
            s.id === activeSlide.id
              ? {
                  ...s,
                  textOffsetX: Math.max(
                    -520,
                    Math.min(520, (s.textOffsetX ?? 0) + tdx)
                  ),
                  textOffsetY: Math.max(
                    -660,
                    Math.min(660, (s.textOffsetY ?? 0) + tdy)
                  ),
                }
              : s
          )
        );
        return;
      }

      const slot =
        activeSlide.photoSlots.find((s) => s.id === activeSlotId) ||
        activeSlide.photoSlots[0];
      if (!slot) return;

      const step = e.shiftKey ? 5 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== activeSlide.id) return s;
          return {
            ...s,
            photoSlots: s.photoSlots.map((sl) => {
              if (sl.id !== slot.id) return sl;
              if (sl.fit === "cover" && sl.customCrop) {
                const shiftX = -(dx / 100) * sl.customCrop.w;
                const shiftY = -(dy / 100) * sl.customCrop.h;
                const nextX = Math.max(
                  0,
                  Math.min(1 - sl.customCrop.w, sl.customCrop.x + shiftX)
                );
                const nextY = Math.max(
                  0,
                  Math.min(1 - sl.customCrop.h, sl.customCrop.y + shiftY)
                );
                return {
                  ...sl,
                  customCrop: { ...sl.customCrop, x: nextX, y: nextY },
                  focusX: Math.round((nextX + sl.customCrop.w / 2) * 100),
                  focusY: Math.round((nextY + sl.customCrop.h / 2) * 100),
                };
              }
              return {
                ...sl,
                panX: Math.max(
                  -100,
                  Math.min(100, Math.round((sl.panX + dx) * 10) / 10)
                ),
                panY: Math.max(
                  -100,
                  Math.min(100, Math.round((sl.panY + dy) * 10) / 10)
                ),
              };
            }),
          };
        })
      );
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeElement, activeSlide, activeSlotId, cropModalTarget]);

  const handleFilesAdded = useCallback(
    async (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList).filter((f) =>
        f.type.startsWith("image/")
      );
      if (incoming.length === 0) {
        setBanner({
          type: "error",
          text: "Pilih berkas gambar yang valid (JPG, PNG, WEBP).",
        });
        return;
      }

      const available = MAX_PHOTOS - photos.length;
      if (available <= 0) {
        setBanner({
          type: "error",
          text: `Batas maksimal ${MAX_PHOTOS} foto sudah tercapai.`,
        });
        return;
      }

      const batch = incoming.slice(0, available);
      if (incoming.length > available) {
        setBanner({
          type: "info",
          text: `Hanya ${available} foto pertama yang ditambahkan agar tidak melebihi batas ${MAX_PHOTOS} foto.`,
        });
      } else {
        setBanner(null);
      }

      const results = await Promise.allSettled(batch.map(processUploadedFile));
      const processed: UploadedPhoto[] = [];
      let failedCount = 0;

      for (const r of results) {
        if (r.status === "fulfilled") {
          processed.push(r.value);
        } else {
          failedCount += 1;
        }
      }

      if (processed.length === 0) {
        setBanner({
          type: "error",
          text: "Foto gagal dibaca. Gunakan format JPG, PNG, atau WEBP.",
        });
        return;
      }

      if (failedCount > 0) {
        setBanner({
          type: "info",
          text: `${processed.length} foto ditambahkan, ${failedCount} berkas dilewati karena format tidak didukung.`,
        });
      }

      setPhotos((prev) => {
        const nextPhotos = [...prev, ...processed];
        if (slides.length === 0) {
          const initial = buildInitialSlidesFromPhotos(nextPhotos, selectedMood);
          setSlides(initial);
          if (initial[0]) {
            setActiveSlideId(initial[0].id);
            setActiveSlotId(initial[0].photoSlots[0]?.id ?? null);
          }
        }
        return nextPhotos;
      });
    },
    [photos.length, selectedMood, slides.length]
  );

  const handleLoadSamples = useCallback(async () => {
    setIsLoadingSamples(true);
    setBanner(null);
    try {
      const loaded = await Promise.all(
        SAMPLE_ASSETS.map((item) => processSampleImage(item.url, item.name))
      );
      setPhotos(loaded);
      const initial = buildInitialSlidesFromPhotos(loaded, selectedMood);
      setSlides(initial);
      setStoryTitle("Ritual Pagi di Sudut Kota");
      setStoryArcSummary("");
      if (initial[0]) {
        setActiveSlideId(initial[0].id);
        setActiveSlotId(initial[0].photoSlots[0]?.id ?? null);
      }
    } catch {
      setBanner({
        type: "error",
        text: "Gagal memuat foto contoh. Silakan unggah foto dari perangkat Anda.",
      });
    } finally {
      setIsLoadingSamples(false);
    }
  }, [selectedMood]);

  const handleRemovePhoto = useCallback((photoId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target && target.url.startsWith("blob:")) {
        URL.revokeObjectURL(target.url);
      }
      const next = prev.filter((p) => p.id !== photoId);
      if (next.length === 0) {
        setSlides([]);
        setActiveSlideId(null);
        setActiveSlotId(null);
        setStoryArcSummary("");
      } else {
        setSlides((prevSlides) =>
          prevSlides.map((slide) => ({
            ...slide,
            photoSlots: slide.photoSlots.map((slot) =>
              slot.photoId === photoId
                ? { ...slot, photoId: next[0].id }
                : slot
            ),
          }))
        );
      }
      return next;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    photos.forEach((p) => {
      if (p.url.startsWith("blob:")) URL.revokeObjectURL(p.url);
    });
    setPhotos([]);
    setSlides([]);
    setActiveSlideId(null);
    setActiveSlotId(null);
    setStoryArcSummary("");
    setBanner(null);
  }, [photos]);

  const handleComposeWithAI = async () => {
    if (photos.length === 0) {
      setBanner({
        type: "error",
        text: "Unggah foto terlebih dahulu atau muat 5 foto contoh sebelum menyusun cerita dengan AI.",
      });
      return;
    }

    setIsComposingAI(true);
    setBanner(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);

    try {
      const payload = {
        mood: selectedMood,
        photos: photos.map((p, idx) => ({
          index: idx,
          orientation: p.orientation,
          width: p.width,
          height: p.height,
          mimeType: p.aiMimeType,
          base64: p.aiBase64,
          dominantColor: p.dominantColor,
        })),
      };

      const res = await fetch("/api/compose-story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const rawText = await res.text();
      let data: Partial<StoryPlanResponse> & { error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        if (!res.ok) {
          throw new Error(
            "Server sibuk atau ukuran unggahan terlalu besar. Silakan coba lagi."
          );
        }
        throw new Error("Respons server tidak dapat dibaca.");
      }

      if (!res.ok) {
        throw new Error(data.error || "Permintaan ke AI Art Director gagal.");
      }

      const plan = data as StoryPlanResponse;
      if (!Array.isArray(plan.slides) || plan.slides.length === 0) {
        throw new Error("AI tidak menghasilkan susunan slide.");
      }

      const hydrated = hydrateSlidesFromAI(plan, photos);
      setSlides(hydrated);
      setStoryTitle(plan.storyTitle || "CeritaCarousel Studio");
      setStoryArcSummary(plan.storyArcSummary || "");
      if (hydrated[0]) {
        setActiveSlideId(hydrated[0].id);
        setActiveSlotId(hydrated[0].photoSlots[0]?.id ?? null);
      }
    } catch (err: unknown) {
      const isAbort =
        err instanceof DOMException && err.name === "AbortError";
      setBanner({
        type: "error",
        text: isAbort
          ? "Waktu tunggu habis. Periksa koneksi internet Anda lalu coba lagi."
          : err instanceof Error
            ? err.message
            : "Terjadi kendala saat menyusun cerita dengan AI.",
      });
    } finally {
      window.clearTimeout(timeoutId);
      setIsComposingAI(false);
    }
  };

  const updateSlideById = useCallback(
    (slideId: string, patch: Partial<CarouselSlide>) => {
      setSlides((prev) =>
        prev.map((s) => (s.id === slideId ? { ...s, ...patch } : s))
      );
    },
    []
  );

  const changeSlideLayout = useCallback(
    (slideId: string, newLayout: SlideLayoutType) => {
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== slideId) return s;
          const adaptedSlots = adaptSlotsForLayout(s.photoSlots, newLayout, photos);
          const hasOverlay =
            newLayout === "full-hero" || newLayout === "seamless-bridge";
          const bgHex = resolveSlideBgColor(
            {
              bgStyle: s.bgStyle,
              customBgColor: s.customBgColor,
              photoSlots: adaptedSlots,
            },
            photosMap
          );
          return {
            ...s,
            layoutType: newLayout,
            photoSlots: adaptedSlots,
            textOffsetX: 0,
            textOffsetY: 0,
            gutterSize: hasOverlay ? 0 : Math.max(24, s.gutterSize || 32),
            textColor:
              newLayout === "polaroid-classic"
                ? "#18181B"
                : getSuggestedTextColor(bgHex, hasOverlay),
          };
        })
      );
    },
    [photos, photosMap]
  );

  const rerollSlideLayout = useCallback(
    (slideId: string) => {
      const target = slides.find((s) => s.id === slideId);
      if (!target) return;
      const maxSlots = Math.max(1, photos.length);
      const candidates = LAYOUT_OPTIONS.filter(
        (opt) => opt.id !== target.layoutType && opt.slotCount <= maxSlots
      );
      const pick =
        candidates[Math.floor(Math.random() * candidates.length)] ||
        LAYOUT_OPTIONS[0];
      changeSlideLayout(slideId, pick.id);
    },
    [changeSlideLayout, photos.length, slides]
  );

  const updateSlotById = useCallback(
    (slideId: string, slotId: string, patch: Partial<PhotoSlot>) => {
      setSlides((prev) =>
        prev.map((s) => {
          if (s.id !== slideId) return s;
          return {
            ...s,
            photoSlots: s.photoSlots.map((slot) =>
              slot.id === slotId ? { ...slot, ...patch } : slot
            ),
          };
        })
      );
    },
    []
  );

  const moveSlide = useCallback((index: number, direction: -1 | 1) => {
    setSlides((prev) => {
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy.map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
    });
  }, []);

  const duplicateSlide = useCallback((slide: CarouselSlide) => {
    const clone: CarouselSlide = {
      ...slide,
      id: createId("slide"),
      photoSlots: slide.photoSlots.map((slot) => ({
        ...slot,
        id: createId("slot"),
      })),
    };
    setSlides((prev) => {
      const idx = prev.findIndex((s) => s.id === slide.id);
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      return copy.map((s, i) => ({ ...s, slideNumber: i + 1 }));
    });
    setActiveSlideId(clone.id);
    setActiveSlotId(clone.photoSlots[0]?.id ?? null);
  }, []);

  const deleteSlide = useCallback(
    (slideId: string) => {
      setSlides((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev
          .filter((s) => s.id !== slideId)
          .map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
        if (activeSlideId === slideId && next[0]) {
          setActiveSlideId(next[0].id);
          setActiveSlotId(next[0].photoSlots[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeSlideId]
  );

  const addNewSlide = useCallback(() => {
    if (photos.length === 0) return;
    const samplePhoto = photos[slides.length % photos.length];
    const newSlide: CarouselSlide = {
      id: createId("slide"),
      slideNumber: slides.length + 1,
      narrativeRole: "detail",
      layoutType: "quote-with-photos",
      headline: "Slide Baru",
      quote: "Tambahkan cerita singkat untuk melengkapi alur carousel Anda.",
      fontFamily: "Playfair Display",
      headlineSize: 62,
      quoteSize: 28,
      textColor: "#141416",
      textAlign: "center",
      bgStyle: "cream",
      customBgColor: "#141416",
      gutterSize: 34,
      seamlessOverlay: true,
      photoSlots: [createPhotoSlot(samplePhoto)],
    };
    setSlides((prev) => [...prev, newSlide]);
    setActiveSlideId(newSlide.id);
    setActiveSlotId(newSlide.photoSlots[0]?.id ?? null);
  }, [photos, slides.length]);

  const handleDownloadSingleSlide = async (
    slide: CarouselSlide,
    idx: number
  ) => {
    setExportStatus(`Merender Slide ${idx + 1}...`);
    try {
      const blob = await renderSlideToBlob(
        slide,
        photosMap,
        exportScale,
        idx > 0 ? slides[idx - 1] : null,
        idx,
        slides.length
      );
      const padded = String(idx + 1).padStart(2, "0");
      triggerBlobDownload(blob, `${padded}-ceritacarousel-4x5.png`);
    } catch (err: unknown) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengekspor slide menjadi PNG.",
      });
    } finally {
      setExportStatus(null);
    }
  };

  const handleDownloadAllZip = async () => {
    if (slides.length === 0) return;
    setExportStatus(`Menyiapkan 1/${slides.length} slide...`);
    try {
      await downloadAllSlidesAsZip(
        slides,
        photosMap,
        exportScale,
        storyTitle,
        (current, total) => {
          setExportStatus(`Merender ${current} dari ${total} slide...`);
        }
      );
    } catch (err: unknown) {
      setBanner({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Gagal membuat arsip ZIP untuk semua slide.",
      });
    } finally {
      setExportStatus(null);
    }
  };

  const cropModalData = useMemo(() => {
    if (!cropModalTarget) return null;
    const targetSlide = slides.find((s) => s.id === cropModalTarget.slideId);
    if (!targetSlide) return null;
    const targetSlot = targetSlide.photoSlots.find(
      (sl) => sl.id === cropModalTarget.slotId
    );
    if (!targetSlot) return null;
    const targetPhoto = photosMap.get(targetSlot.photoId);
    if (!targetPhoto) return null;
    return {
      slide: targetSlide,
      slot: targetSlot,
      photo: targetPhoto,
      rectW: cropModalTarget.rectW,
      rectH: cropModalTarget.rectH,
    };
  }, [cropModalTarget, photosMap, slides]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0C] text-[#F4F4F5]">
      {/* Zone 1 - 3 Clean Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 sm:gap-8 border-b border-white/10 bg-[#0A0A0C]/95 px-4 py-3 sm:py-3.5 backdrop-blur sm:px-6">
        <a
          href="#top"
          className="font-ui-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          CeritaCarousel AI
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
          <a
            href="#koleksi-foto"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Koleksi Foto
          </a>
          <a
            href="#kanvas-studio"
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Kanvas 4:5
          </a>
          <button
            type="button"
            onClick={handleLoadSamples}
            disabled={isLoadingSamples}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Muat Contoh
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={slides.length === 0 || Boolean(exportStatus)}
            onClick={handleDownloadAllZip}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-lg bg-[#F2B705] px-3 sm:px-4 py-2 text-xs font-semibold text-[#0A0A0C] transition-colors hover:bg-[#eab308] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {exportStatus ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            {exportStatus ? (
              exportStatus
            ) : (
              <>
                <span className="sm:hidden">Unduh ZIP</span>
                <span className="hidden sm:inline">Download Semua (ZIP)</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Photo Upload Tray */}
      <div id="koleksi-foto">
        <PhotoUploadTray
          photos={photos}
          maxPhotos={MAX_PHOTOS}
          isLoadingSamples={isLoadingSamples}
          onFilesAdded={handleFilesAdded}
          onLoadSamples={handleLoadSamples}
          onRemovePhoto={handleRemovePhoto}
          onClearAll={handleClearAll}
        />
      </div>

      {/* Studio Toolbar: Mood Selector + AI Director + Canvas Settings */}
      <div className="border-b border-white/10 bg-[#0E0E11] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          {/* Left: Mood & AI trigger */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label
                htmlFor="mood-select"
                className="text-xs font-medium text-zinc-400 whitespace-nowrap"
              >
                Tema Cerita
              </label>
              <select
                id="mood-select"
                value={selectedMood}
                onChange={(e) => setSelectedMood(e.target.value as MoodTheme)}
                className="rounded-lg border border-white/15 bg-[#16161A] px-3 py-2 text-xs font-medium text-zinc-100 focus:border-[#F2B705] focus:outline-none"
              >
                {MOOD_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={photos.length === 0 || isComposingAI}
              onClick={handleComposeWithAI}
              className="inline-flex items-center gap-2 rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/15 px-4 py-2 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705] hover:text-[#0A0A0C] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              {isComposingAI ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wand2 className="h-3.5 w-3.5" />
              )}
              {isComposingAI
                ? "AI Menyusun Cerita..."
                : "Susun Cerita dengan AI"}
            </button>
          </div>

          {/* Right: Preview & Export Scale controls */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setSeamlessMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
                seamlessMode
                  ? "border-[#F2B705]/50 bg-[#F2B705]/10 text-[#F2B705]"
                  : "border-white/10 bg-[#16161A] text-zinc-300 hover:border-white/25"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {seamlessMode ? "Mode Sambung Aktif" : "Mode Terpisah"}
            </button>

            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#16161A] p-0.5">
              {(
                [
                  { label: "Kecil", w: 260 },
                  { label: "Normal", w: 330 },
                  { label: "Besar", w: 400 },
                ] as const
              ).map((size) => (
                <button
                  key={size.label}
                  type="button"
                  onClick={() => setPreviewWidth(size.w)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    previewWidth === size.w
                      ? "bg-[#26262C] text-white"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {size.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400 whitespace-nowrap">Ekspor:</span>
              <select
                aria-label="Resolusi Ekspor PNG"
                value={exportScale}
                onChange={(e) =>
                  setExportScale(Number(e.target.value) as 1 | 2 | 3)
                }
                className="font-ui-mono rounded-lg border border-white/10 bg-[#16161A] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-[#F2B705] focus:outline-none"
              >
                <option value={1}>1x · 1080×1350</option>
                <option value={2}>2x · 2160×2700</option>
                <option value={3}>3x · 3240×4050</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Inline Notification Banner */}
      {banner && (
        <div
          role="status"
          className={`border-b px-4 py-2.5 text-xs sm:px-6 ${
            banner.type === "error"
              ? "border-rose-500/30 bg-rose-950/40 text-rose-200"
              : "border-amber-500/30 bg-amber-950/30 text-amber-100"
          }`}
        >
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Tutup pesan"
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Studio Workspace */}
      <main
        id="kanvas-studio"
        className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-start"
      >
        {/* Left/Center: Horizontal 4:5 Seamless Carousel Canvas */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Narrative Arc Bar */}
          {slides.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-100">
                    {storyTitle}
                  </span>
                  <span>·</span>
                  <span className="font-ui-mono">
                    {slides.length} Slide 4:5
                  </span>
                </div>
                {storyArcSummary && (
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {storyArcSummary}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={addNewSlide}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#16161A] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Slide
              </button>
            </div>
          )}

          {slides.length === 0 ? (
            <div className="flex min-h-[460px] flex-col items-center justify-center rounded-xl border border-white/10 bg-[#111114] p-8 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#F2B705]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h1 className="font-ui-display text-2xl font-bold tracking-tight text-white">
                Studio Kolase Instagram Carousel
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
                Unggah hingga 20 foto di panel atas, lalu biarkan AI Art
                Director merangkai alur cerita, memilih komposisi slide yang
                beragam, dan menjaga subjek tetap utuh.
              </p>
              <button
                type="button"
                disabled={isLoadingSamples}
                onClick={handleLoadSamples}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#F2B705] px-5 py-2.5 text-sm font-semibold text-[#0A0A0C] transition-colors hover:bg-[#eab308] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {isLoadingSamples
                  ? "Memuat 5 Foto Contoh..."
                  : "Coba dengan 5 Foto Contoh"}
              </button>
            </div>
          ) : (
            <div className="studio-scroll relative overflow-x-auto rounded-xl border border-white/10 bg-[#0D0D10] p-3 sm:p-7">
              {isComposingAI && (
                <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[#F2B705]/30 bg-[#F2B705]/10 px-4 py-2.5 text-xs text-[#F2B705]">
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  <span>
                    Gemini Vision sedang membaca komposisi visual, mendeteksi
                    posisi wajah/subjek, dan menulis narasi tiap slide...
                  </span>
                </div>
              )}

              <div
                className={`flex items-start ${
                  seamlessMode ? "gap-0" : "gap-5 sm:gap-6"
                }`}
              >
                {slides.map((slide, idx) => (
                  <SlideFrame
                    key={slide.id}
                    slide={slide}
                    prevSlide={idx > 0 ? slides[idx - 1] : null}
                    nextSlide={idx < slides.length - 1 ? slides[idx + 1] : null}
                    slideIndex={idx}
                    totalSlides={slides.length}
                    seamlessMode={seamlessMode}
                    index={idx}
                    total={slides.length}
                    photosMap={photosMap}
                    previewWidth={effectivePreviewWidth}
                    isSelected={activeSlide?.id === slide.id}
                    activeSlotId={activeSlotId}
                    onSelectSlide={() => setActiveSlideId(slide.id)}
                    onSelectSlot={(slotId) => {
                      setActiveSlideId(slide.id);
                      setActiveSlotId(slotId);
                    }}
                    onSelectElement={(el) => {
                      setActiveSlideId(slide.id);
                      setActiveElement(el);
                      setInspectorTab(el === "text" ? "text" : "photo");
                    }}
                    onUpdateSlide={(patch) => updateSlideById(slide.id, patch)}
                    onUpdateSlot={(slotId, patch) =>
                      updateSlotById(slide.id, slotId, patch)
                    }
                    onOpenCropModal={(slotId) => {
                      const geom = computeSlideGeometry(slide);
                      const slotIdx = Math.max(
                        0,
                        slide.photoSlots.findIndex((s) => s.id === slotId)
                      );
                      const rect = geom.photoRects[slotIdx] || geom.photoRects[0];
                      setCropModalTarget({
                        slideId: slide.id,
                        slotId,
                        rectW: rect?.w ?? 900,
                        rectH: rect?.h ?? 900,
                      });
                    }}
                    onMoveLeft={() => moveSlide(idx, -1)}
                    onMoveRight={() => moveSlide(idx, 1)}
                    onDuplicate={() => duplicateSlide(slide)}
                    onDelete={() => deleteSlide(slide.id)}
                    onDownload={() => handleDownloadSingleSlide(slide, idx)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Inspector Panel */}
        <InspectorPanel
          slide={activeSlide}
          activeSlotId={activeSlotId}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          photos={photos}
          photosMap={photosMap}
          onSelectSlot={(slotId) => setActiveSlotId(slotId)}
          onUpdateSlide={(patch) => {
            if (activeSlide) updateSlideById(activeSlide.id, patch);
          }}
          onChangeLayout={(layout) => {
            if (activeSlide) changeSlideLayout(activeSlide.id, layout);
          }}
          onRerollLayout={() => {
            if (activeSlide) rerollSlideLayout(activeSlide.id);
          }}
          onUpdateSlot={(slotId, patch) => {
            if (activeSlide) updateSlotById(activeSlide.id, slotId, patch);
          }}
          onOpenCropModal={(slotId) => {
            if (!activeSlide) return;
            const geom = computeSlideGeometry(activeSlide);
            const slotIdx = Math.max(
              0,
              activeSlide.photoSlots.findIndex((s) => s.id === slotId)
            );
            const rect = geom.photoRects[slotIdx] || geom.photoRects[0];
            setCropModalTarget({
              slideId: activeSlide.id,
              slotId,
              rectW: rect?.w ?? 900,
              rectH: rect?.h ?? 900,
            });
          }}
        />
      </main>

      {cropModalData && (
        <PhotoCropModal
          photo={cropModalData.photo}
          slot={cropModalData.slot}
          frameWidth={cropModalData.rectW}
          frameHeight={cropModalData.rectH}
          onClose={() => setCropModalTarget(null)}
          onApply={(patch) => {
            updateSlotById(
              cropModalData.slide.id,
              cropModalData.slot.id,
              patch
            );
            setCropModalTarget(null);
          }}
        />
      )}
    </div>
  );
}