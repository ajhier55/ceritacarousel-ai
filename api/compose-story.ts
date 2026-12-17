import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

interface IncomingPhoto {
  index: number;
  orientation: "Landscape" | "Portrait" | "Square";
  width: number;
  height: number;
  mimeType: string;
  base64: string;
  dominantColor: string;
}

const STORY_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    detectedMood: {
      type: "string",
      enum: ["editorial", "cinematic", "dynamic", "scrapbook"],
      description: "Mood visual yang paling selaras dengan nuansa seluruh foto.",
    },
    storyTitle: {
      type: "string",
      description: "Judul singkat cerita carousel dalam Bahasa Indonesia (3-6 kata).",
    },
    storyArcSummary: {
      type: "string",
      description: "Ringkasan alur cerita dari slide pembuka hingga penutup (1 kalimat natural Bahasa Indonesia).",
    },
    slides: {
      type: "array",
      items: {
        type: "object",
        properties: {
          slideNumber: { type: "integer" },
          narrativeRole: {
            type: "string",
            enum: ["hook", "process", "detail", "climax", "outro"],
          },
          layoutType: {
            type: "string",
            enum: [
              "full-hero",
              "editorial-frame",
              "polaroid-classic",
              "split-2-horizontal",
              "split-2-vertical",
              "asymmetric-2-l",
              "quote-with-photos",
              "triptych-3-stack",
              "bento-3-mosaic",
              "magazine-3-cover",
              "filmstrip-3-vertical",
              "grid-4-story",
              "bento-4-editorial",
              "seamless-bridge",
              "editorial-narrative",
"hero-peek",
"twin-split",
"stacked-collage",
            ],
          },
          headline: {
            type: "string",
            description: "Headline singkat penuh rasa dalam Bahasa Indonesia (2-7 kata).",
          },
          quote: {
            type: "string",
            description: "Copywriting puitis atau naratif Bahasa Indonesia yang menyentuh sesuai visual foto (6-22 kata).",
          },
          textAlign: {
            type: "string",
            enum: ["left", "center", "right"],
          },
          bgStyle: {
            type: "string",
            enum: ["white", "black", "cream", "dominant"],
          },
          fontFamily: {
            type: "string",
            enum: [
              "Playfair Display",
              "Cormorant Garamond",
              "Lora",
              "Fraunces",
              "Bodoni Moda",
              "Instrument Serif",
              "Plus Jakarta Sans",
              "Syne",
              "Space Grotesk",
              "Outfit",
              "Bricolage Grotesque",
              "DM Sans",
              "Anton",
              "Bebas Neue",
              "Oswald",
              "Archivo Black",
              "Cinzel",
              "Righteous",
              "Caveat",
              "Pacifico",
              "Fredoka",
              "Satisfy",
              "Kalam",
              "Shadows Into Light",
              "JetBrains Mono",
              "Space Mono",
              "Courier Prime",
              "Silkscreen",
            ],
          },
          seamlessOverlay: {
            type: "boolean",
            description: "Aktifkan garis editorial tipis atau efek penyambung ke slide berikutnya.",
          },
          photoSlots: {
            type: "array",
            items: {
              type: "object",
              properties: {
                photoIndex: { type: "integer" },
                focusX: { type: "integer" },
                focusY: { type: "integer" },
              },
              required: ["photoIndex", "focusX", "focusY"],
            },
          },
        },
        required: [
          "slideNumber",
          "narrativeRole",
          "layoutType",
          "headline",
          "quote",
          "textAlign",
          "bgStyle",
          "fontFamily",
          "seamlessOverlay",
          "photoSlots",
        ],
      },
    },
  },
  required: ["detectedMood", "storyTitle", "storyArcSummary", "slides"],
};

const MOOD_GUIDANCE: Record<string, string> = {
  auto: "Pilihkan mood visual terbaik secara otomatis ('editorial', 'cinematic', 'dynamic', atau 'scrapbook') sesuai pencahayaan, warna, dan subjek foto.",
  editorial:
    "Gaya 'Editorial Puitis': banyak whitespace bersih (bgStyle 'white' atau 'cream'), kombinasikan 'editorial-frame', 'magazine-3-cover', 'asymmetric-2-l', 'quote-with-photos', tipografi serif elegan ('Playfair Display', 'Cormorant Garamond', 'Fraunces', 'Instrument Serif', 'editorial-narrative').",
  cinematic:
    "Gaya 'Cinematic Triptych': latar gelap/hitam ('black'), manfaatkan 'triptych-3-stack', 'filmstrip-3-vertical', 'split-2-horizontal', 'seamless-bridge', font modern ('Syne', 'Space Grotesk', 'Cinzel', 'JetBrains Mono', 'hero-peek', 'stacked-collage').",
  dynamic:
    "Gaya 'Dynamic Action': kontras tinggi, teks tegas ('Anton', 'Bebas Neue', 'Oswald', 'Archivo Black', 'Bricolage Grotesque'), komposisi berani ('full-hero', 'bento-3-mosaic', 'bento-4-editorial', 'split-2-vertical', 'seamless-bridge', 'hero-peek', 'twin-split').",
  scrapbook:
    "Gaya 'Scrapbook Hangat': latar krem hangat ('cream') atau 'dominant', kombinasikan 'polaroid-classic', 'grid-4-story', 'bento-3-mosaic', font tulisan tangan/jurnal ('Caveat', 'Satisfy', 'Kalam', 'Fredoka', 'Lora', 'editorial-narrative', 'twin-split', 'stacked-collage').",
};

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || (typeof status === "number" && status >= 500);
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  throw lastError;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Gunakan POST." });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY belum terkonfigurasi di Vercel Environment Variables.",
      });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const { photos, mood = "auto" } = (body || {}) as {
      photos?: IncomingPhoto[];
      mood?: string;
    };

    if (!Array.isArray(photos) || photos.length === 0) {
      return res.status(400).json({ error: "Unggah minimal 1 foto terlebih dahulu." });
    }
    if (photos.length > 20) {
      return res.status(400).json({ error: "Maksimal 20 foto dapat dianalisis sekaligus." });
    }

    const moodInstruction = MOOD_GUIDANCE[mood] ?? MOOD_GUIDANCE.auto;

    const systemInstruction = `Kamu adalah Art Director & Kurator Editorial Instagram Carousel kelas dunia bernama CeritaCarousel AI.
Tugasmu: menganalisis seluruh foto yang diunggah pengguna dan menyusunnya menjadi rangkaian slide Instagram Carousel rasio 4:5 yang punya alur cerita kuat, rasa emosional, dan variasi layout yang kaya.

ATURAN KURASI & NARASI:
1. URUTAN CERITA: Urutkan foto agar membentuk busur cerita (narrative arc) yang bermakna:
   - Slide 1 ('hook'): Foto pembuka paling memikat sebagai hook/hero.
   - Slide tengah ('process' / 'detail'): Proses, interaksi, suasana, dan detail intim.
   - Slide akhir ('climax' / 'outro'): Klimaks atau penutup yang meninggalkan kesan hangat/reflektif.
   Setiap foto (photoIndex 0..${photos.length - 1}) sebisa mungkin digunakan minimal sekali agar tidak ada momen berharga yang terlewat, namun boleh mengelompokkan 2-4 foto dalam satu slide kolase.
2. VARIASI LAYOUT WAJIB (jangan monoton!):
   Jika jumlah foto >= 3, hasilkan minimal 3 slide dan WAJIB kombinasikan beragam template berikut sesuai orientasi & jumlah foto:
   - 1 foto: 'full-hero', 'editorial-frame', 'editorial-narrative', 'hero-peek', 'polaroid-classic', 'seamless-bridge'.
   - 2 foto: 'split-2-horizontal', 'split-2-vertical', 'asymmetric-2-l', 'quote-with-photos', 'twin-split', 'stacked-collage'.
   - 3 foto: 'triptych-3-stack', 'bento-3-mosaic', 'magazine-3-cover', 'filmstrip-3-vertical'.
   - 4 foto: 'grid-4-story', 'bento-4-editorial'.
   Jangan pernah memakai layoutType yang sama persis untuk seluruh slide jika ada >= 2 slide!
3. ANTI-CROP CERDAS:
   Perhatikan letak wajah, mata, tangan, atau subjek utama pada setiap foto. Tentukan focusX (0-100) dan focusY (0-100) dalam persen agar subjek tidak pernah terpotong.
4. COPYWRITING BAHASA INDONESIA:
   Tulis headline singkat yang kuat dan quote puitis Bahasa Indonesia yang natural, jujur, tidak klise, dan benar-benar nyambung dengan isi visual foto. Jangan gunakan tagar (#) atau emoji.
5. TEMA & MOOD:
   ${moodInstruction}`;

    const photoDescriptions = photos
      .map(
        (p) =>
          `- Foto #${p.index}: orientasi=${p.orientation}, dimensi=${p.width}x${p.height}px, warnaDominan=${p.dominantColor}`
      )
      .join("\n");

    const contentBlocks: Array<
      | { type: "text"; text: string }
      | { type: "image"; mime_type: string; data: string }
    > = [
      {
        type: "text",
        text: `Berikut adalah ${photos.length} foto yang diunggah pengguna beserta metadata orientasinya:\n${photoDescriptions}\n\nMood pilihan pengguna: "${mood}".\nAnalisis visual setiap foto secara berurutan di bawah ini dan rancang storyboard carousel 4:5 yang memukau:`,
      },
    ];

    for (const photo of photos) {
      contentBlocks.push({
        type: "text",
        text: `[Foto #${photo.index} — ${photo.orientation}]`,
      });
      contentBlocks.push({
        type: "image",
        mime_type: photo.mimeType || "image/jpeg",
        data: photo.base64,
      });
    }

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: systemInstruction,
        input: contentBlocks,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: STORY_RESPONSE_SCHEMA,
        },
      })
    );

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      return res.status(502).json({
        error: "AI tidak mengembalikan respons JSON. Silakan coba susun ulang.",
      });
    }

    const parsed = JSON.parse(rawJson);
    return res.status(200).json(parsed);
  } catch (err: unknown) {
    console.error("Error in /api/compose-story:", err);
    const message =
      err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis foto dengan Gemini.";
    const status = (err as { status?: number })?.status;
    if (status === 403 || status === 400) {
      return res.status(status).json({
        error: "API key Gemini bermasalah. Periksa GEMINI_API_KEY di Vercel Environment Variables.",
        details: message,
      });
    }
    if (status === 429) {
      return res.status(429).json({
        error: "Kuota permintaan Gemini sedang penuh. Tunggu beberapa saat lalu coba lagi.",
        details: message,
      });
    }
    return res.status(500).json({ error: message });
  }
}