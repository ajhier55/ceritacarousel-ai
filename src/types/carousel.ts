export type PhotoOrientation = "Landscape" | "Portrait" | "Square";

export type MoodTheme =
  | "auto"
  | "editorial"
  | "cinematic"
  | "dynamic"
  | "scrapbook";

export type SlideLayoutType =
  | "full-hero"
  | "editorial-frame"
  | "editorial-narrative"
  | "hero-peek"
  | "twin-split"
  | "stacked-collage"
  | "polaroid-classic"
  | "split-2-horizontal"
  | "split-2-vertical"
  | "asymmetric-2-l"
  | "quote-with-photos"
  | "triptych-3-stack"
  | "bento-3-mosaic"
  | "magazine-3-cover"
  | "filmstrip-3-vertical"
  | "grid-4-story"
  | "bento-4-editorial"
  | "seamless-bridge";

export type SlideBgStyle = "white" | "black" | "cream" | "dominant" | "custom";

export type TextAlignOption = "left" | "center" | "right";

export type FontFamilyOption = string;

export interface FontOptionGroup {
  label: string;
  fonts: Array<{ name: FontFamilyOption; previewLabel: string }>;
}

export const FONT_GROUPS: FontOptionGroup[] = [
  {
    label: "Editorial Serif",
    fonts: [
      { name: "Playfair Display", previewLabel: "Playfair Display" },
      { name: "Cormorant Garamond", previewLabel: "Cormorant Garamond" },
      { name: "Lora", previewLabel: "Lora" },
      { name: "Fraunces", previewLabel: "Fraunces" },
      { name: "Bodoni Moda", previewLabel: "Bodoni Moda" },
      { name: "Instrument Serif", previewLabel: "Instrument Serif" },
    ],
  },
  {
    label: "Modern & Geometric Sans",
    fonts: [
      { name: "Plus Jakarta Sans", previewLabel: "Plus Jakarta Sans" },
      { name: "Syne", previewLabel: "Syne" },
      { name: "Space Grotesk", previewLabel: "Space Grotesk" },
      { name: "Outfit", previewLabel: "Outfit" },
      { name: "Bricolage Grotesque", previewLabel: "Bricolage Grotesque" },
      { name: "DM Sans", previewLabel: "DM Sans" },
    ],
  },
  {
    label: "Bold Display & Majalah",
    fonts: [
      { name: "Anton", previewLabel: "Anton" },
      { name: "Bebas Neue", previewLabel: "Bebas Neue" },
      { name: "Oswald", previewLabel: "Oswald" },
      { name: "Archivo Black", previewLabel: "Archivo Black" },
      { name: "Cinzel", previewLabel: "Cinzel" },
      { name: "Righteous", previewLabel: "Righteous" },
    ],
  },
  {
    label: "Handwritten & Jurnal",
    fonts: [
      { name: "Caveat", previewLabel: "Caveat" },
      { name: "Pacifico", previewLabel: "Pacifico" },
      { name: "Fredoka", previewLabel: "Fredoka" },
      { name: "Satisfy", previewLabel: "Satisfy" },
      { name: "Kalam", previewLabel: "Kalam" },
      { name: "Shadows Into Light", previewLabel: "Shadows Into Light" },
    ],
  },
  {
    label: "Retro & Monospace",
    fonts: [
      { name: "JetBrains Mono", previewLabel: "JetBrains Mono" },
      { name: "Space Mono", previewLabel: "Space Mono" },
      { name: "Courier Prime", previewLabel: "Courier Prime" },
      { name: "Silkscreen", previewLabel: "Silkscreen" },
    ],
  },
];

export const LAYOUT_OPTIONS: Array<{
  id: SlideLayoutType;
  label: string;
  slotCount: number;
  category: "1" | "2" | "3-4";
  description: string;
}> = [
  {
    id: "full-hero",
    label: "Full Hero",
    slotCount: 1,
    category: "1",
    description: "1 foto penuh dengan ruang teks dramatis",
  },
  {
    id: "editorial-frame",
    label: "Bingkai Galeri",
    slotCount: 1,
    category: "1",
    description: "1 foto berbingkai di tengah ruang putih/gelap luas",
  },
  {
    id: "polaroid-classic",
    label: "Polaroid Analog",
    slotCount: 1,
    category: "1",
    description: "Bingkai cetak polaroid klasik dengan catatan di bawah",
  },
  {
    id: "seamless-bridge",
    label: "Seamless Bridge",
    slotCount: 1,
    category: "1",
    description: "Foto & garis grafis mengalir menyambung ke slide sebelah",
  },
  {
    id: "split-2-horizontal",
    label: "Split 2 Horizontal",
    slotCount: 2,
    category: "2",
    description: "2 foto landscape ditumpuk atas-bawah",
  },
  {
    id: "split-2-vertical",
    label: "Split 2 Vertikal",
    slotCount: 2,
    category: "2",
    description: "2 foto portrait berdampingan kiri-kanan",
  },
  {
    id: "asymmetric-2-l",
    label: "Asimetris Duo",
    slotCount: 2,
    category: "2",
    description: "1 foto besar kiri + 1 foto aksen & narasi kanan",
  },
  {
    id: "quote-with-photos",
    label: "Kutipan + Foto",
    slotCount: 2,
    category: "2",
    description: "Ruang bersih di atas untuk kutipan + foto di bawah",
  },
  {
    id: "triptych-3-stack",
    label: "Triptych 3 Stack",
    slotCount: 3,
    category: "3-4",
    description: "3 strip foto ditumpuk vertikal ala film",
  },
  {
    id: "bento-3-mosaic",
    label: "Bento 3 Mozaik",
    slotCount: 3,
    category: "3-4",
    description: "1 foto utama tinggi + 2 foto kecil tersusun di kanan",
  },
  {
    id: "magazine-3-cover",
    label: "Majalah 3 Kolase",
    slotCount: 3,
    category: "3-4",
    description: "1 foto besar di atas + 2 detail berdampingan di bawah",
  },
  {
    id: "filmstrip-3-vertical",
    label: "3 Kolom Film",
    slotCount: 3,
    category: "3-4",
    description: "3 panel foto vertikal sejajar ala contact sheet",
  },
  {
    id: "grid-4-story",
    label: "Grid 2×2 Empat Foto",
    slotCount: 4,
    category: "3-4",
    description: "4 foto simetris dalam kotak 2×2 dengan tajuk bersih",
  },
  {
    id: "bento-4-editorial",
    label: "Bento 4 Editorial",
    slotCount: 4,
    category: "3-4",
    description: "1 foto lebar di atas + 3 thumbnail sejajar di bawah",
  },
  {
    id: "editorial-narrative",
    label: "Editorial Narasi",
    slotCount: 1,
    category: "1",
    description: "1 foto berbingkai di sisi + kolom teks cerita & ajakan",
  },
  {
    id: "hero-peek",
    label: "Hero + Peek",
    slotCount: 1,
    category: "1",
    description: "Foto utama berbingkai dengan potongan lanjutan di tepi",
  },
  {
    id: "twin-split",
    label: "Twin Split",
    slotCount: 2,
    category: "2",
    description: "2 bingkai berdampingan dengan narasi ringkas di bawah",
  },
  {
    id: "stacked-collage",
    label: "Kolase Bertumpuk",
    slotCount: 2,
    category: "2",
    description: "2 bingkai foto bertumpuk vertikal dengan tepi bersambung",
  },
];

export const MOOD_OPTIONS: Array<{
  id: MoodTheme;
  label: string;
  summary: string;
}> = [
  {
    id: "auto",
    label: "Auto (AI Pilihkan)",
    summary: "AI membaca cahaya & emosi foto untuk menentukan gaya terbaik",
  },
  {
    id: "editorial",
    label: "Editorial Puitis",
    summary: "Banyak ruang napas, latar bersih, tipografi serif elegan",
  },
  {
    id: "cinematic",
    label: "Cinematic Triptych",
    summary: "Latar gelap kontras, strip 2-3 foto tipis ala film layar lebar",
  },
  {
    id: "dynamic",
    label: "Dynamic Action",
    summary: "Tipografi display besar, kontras tegas, ritme visual berani",
  },
  {
    id: "scrapbook",
    label: "Scrapbook Hangat",
    summary: "Krem lembut, aksen tulisan tangan, nuansa jurnal personal",
  },
];

export interface UploadedPhoto {
  id: string;
  fileName: string;
  url: string;
  width: number;
  height: number;
  orientation: PhotoOrientation;
  dominantColor: string;
  aiBase64: string;
  aiMimeType: string;
}

export interface NormalizedCrop {
  x: number; // 0..1 from left edge of original image
  y: number; // 0..1 from top edge of original image
  w: number; // 0..1 fraction of original image width
  h: number; // 0..1 fraction of original image height
}

export interface PhotoSlot {
  id: string;
  photoId: string;
  focusX: number; // 0-100 (%)
  focusY: number; // 0-100 (%)
  zoom: number; // 0.5 - 3.0
  panX: number; // -100 to 100 (%)
  panY: number; // -100 to 100 (%)
  fit: "cover" | "contain";
  customCrop?: NormalizedCrop;
}

export type StickerPresetId =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "facebook"
  | "whatsapp"
  | "custom";

export interface SlotFrameAdjustment {
  scaleX?: number; // 0.65 - 1.4, default 1
  scaleY?: number; // 0.65 - 1.4, default 1
  offsetX?: number; // px pada kanvas 1080x1350
  offsetY?: number; // px pada kanvas 1080x1350
  radius?: number; // override sudut radius bingkai
}

export interface CustomTextLayer {
  id: string;
  text: string;
  x: number; // 0 - 1080
  y: number; // 0 - 1350
  fontSize: number;
  fontFamily: FontFamilyOption;
  color: string;
  align?: "left" | "center" | "right";
  rotation?: number;
}

export interface DesignOverlayImage {
  id: string;
  kind: StickerPresetId;
  label: string;
  src: string; // URL/dataURL foto atau SVG/PNG logo/ikon
  x: number; // 0 - 1080
  y: number; // 0 - 1350
  size: number; // ukuran sisi dalam px kanvas (misal 96)
  rotation?: number;
  opacity?: number; // 0 - 1, default 1
  badgeBg?: string; // opsional latar badge untuk ikon/logo
}

export interface CarouselSlide {
  id: string;
  slideNumber: number;
  narrativeRole: "hook" | "process" | "detail" | "climax" | "outro";
  layoutType: SlideLayoutType;
  headline: string;
  quote: string;
  fontFamily: FontFamilyOption;
  headlineSize: number; // px in 1080x1350 space (e.g. 54-96)
  quoteSize: number; // px in 1080x1350 space (e.g. 24-38)
  textColor: string;
  textAlign: TextAlignOption;
  textOffsetX?: number; // px offset in 1080x1350 space
  textOffsetY?: number; // px offset in 1080x1350 space
  textRotation?: number; // degrees (-90 to 90)
  bgStyle: SlideBgStyle;
  customBgColor: string;
  gutterSize: number; // px in 1080x1350 space (0-64)
  seamlessOverlay: boolean;
  photoSlots: PhotoSlot[];

  // Latar belakang foto & sambungan antar-slide (sebelum & sesudahnya)
  bgPhotoId?: string | null;
  bgPhotoBlur?: number; // 0 - 36, default 14
  bgPhotoDim?: number; // 0 - 0.85, default 0.35
  bgPhotoScale?: number; // 0.6 - 3.5, default 1
  bgPhotoOffsetX?: number; // -100 - 100 (%), default 0
  bgPhotoOffsetY?: number; // -100 - 100 (%), default 0
  bgSpanPrev?: boolean; // tarik/sambungkan latar ke slide sebelumnya
  bgSpanNext?: boolean; // tarik/sambungkan latar ke slide berikutnya

  // Posisi & pergeseran kolase bebas / melintasi batas antar-slide
  collageOffsetX?: number; // px offset horizontal kolase (-1080..1080)
  collageOffsetY?: number; // px offset vertikal kolase (-1350..1350)
  collageRotation?: number; // derajat rotasi blok kolase (-45..45)

  frameAdjustments?: Record<string, SlotFrameAdjustment>;
  customTexts?: CustomTextLayer[];
  overlayImages?: DesignOverlayImage[];
}

export interface StoryPlanResponse {
  detectedMood: Exclude<MoodTheme, "auto">;
  storyTitle: string;
  storyArcSummary: string;
  slides: Array<{
    slideNumber: number;
    narrativeRole: "hook" | "process" | "detail" | "climax" | "outro";
    layoutType: SlideLayoutType;
    headline: string;
    quote: string;
    textAlign: TextAlignOption;
    bgStyle: Exclude<SlideBgStyle, "custom">;
    fontFamily: FontFamilyOption;
    seamlessOverlay: boolean;
    photoSlots: Array<{
      photoIndex: number;
      focusX: number;
      focusY: number;
    }>;
  }>;
}