import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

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
                photoIndex: {
                  type: "integer",
                  description: "Indeks foto dari daftar input (0 hingga N-1).",
                },
                focusX: {
                  type: "integer",
                  description: "Titik fokus horizontal 0-100 (%) agar subjek utama/wajah tidak terpotong.",
                },
                focusY: {
                  type: "integer",
                  description: "Titik fokus vertikal 0-100 (%) agar wajah/kepala/objek utama tidak terpotong.",
                },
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
    "Gaya 'Editorial Puitis': banyak whitespace bersih (bgStyle 'white' atau 'cream'), kombinasikan 'editorial-frame', 'magazine-3-cover', 'asymmetric-2-l', 'quote-with-photos', tipografi serif elegan ('Playfair Display', 'Cormorant Garamond', 'Fraunces', 'Instrument Serif').",
  cinematic:
    "Gaya 'Cinematic Triptych': latar gelap/hitam ('black'), manfaatkan 'triptych-3-stack', 'filmstrip-3-vertical', 'split-2-horizontal', 'seamless-bridge', font modern ('Syne', 'Space Grotesk', 'Cinzel', 'JetBrains Mono').",
  dynamic:
    "Gaya 'Dynamic Action': kontras tinggi, teks tegas ('Anton', 'Bebas Neue', 'Oswald', 'Archivo Black', 'Bricolage Grotesque'), komposisi berani ('full-hero', 'bento-3-mosaic', 'bento-4-editorial', 'split-2-vertical', 'seamless-bridge').",
  scrapbook:
    "Gaya 'Scrapbook Hangat': latar krem hangat ('cream') atau 'dominant', kombinasikan 'polaroid-classic', 'grid-4-story', 'bento-3-mosaic', font tulisan tangan/jurnal ('Caveat', 'Satisfy', 'Kalam', 'Fredoka', 'Lora').",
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "60mb" }));

  app.post("/api/compose-story", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY belum terkonfigurasi di server. Pastikan secret GEMINI_API_KEY tersedia pada Settings > Secrets.",
        });
      }

      const { photos, mood = "auto" } = req.body as {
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
2. VARIASI LAYOUT WAJIB (14 template tersedia, jangan monoton!):
   Jika jumlah foto >= 3, hasilkan minimal 3 slide dan WAJIB kombinasikan beragam template berikut sesuai orientasi & jumlah foto:
   - 1 foto: 'full-hero' (penuh dramatis), 'editorial-frame' (bingkai galeri luas), 'polaroid-classic' (cetak polaroid analog), 'seamless-bridge' (mengalir ke slide sebelah).
   - 2 foto: 'split-2-horizontal' (atas-bawah), 'split-2-vertical' (kiri-kanan), 'asymmetric-2-l' (besar kiri + aksen & teks kanan), 'quote-with-photos' (kutipan atas + foto bawah).
   - 3 foto: 'triptych-3-stack' (3 strip film horizontal), 'bento-3-mosaic' (1 utama kiri + 2 kanan), 'magazine-3-cover' (1 atas + 2 bawah), 'filmstrip-3-vertical' (3 kolom portrait).
   - 4 foto: 'grid-4-story' (kotak 2x2), 'bento-4-editorial' (1 lebar atas + 3 sejajar bawah).
   Jangan pernah memakai layoutType yang sama persis untuk seluruh slide jika ada >= 2 slide!
3. ANTI-CROP CERDAS:
   Perhatikan letak wajah, mata, tangan, atau subjek utama pada setiap foto. Tentukan focusX (0-100) dan focusY (0-100) dalam persen agar subjek tidak pernah terpotong (misal: wajah di bagian atas foto -> focusY sekitar 20-32, subjek di tengah -> 50,50).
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
      return res.json(parsed);
    } catch (err: unknown) {
      console.error("Error in /api/compose-story:", err);
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menganalisis foto dengan Gemini.";
      const status = (err as { status?: number })?.status;
      if (status === 403 || status === 400) {
        return res.status(status).json({
          error:
            "API key Gemini bermasalah atau belum dipilih. Periksa Settings > Secrets di AI Studio.",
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
  });

  if (isProd) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CeritaCarousel AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
