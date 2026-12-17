const loadedFonts = new Set<string>([
  "Playfair Display",
  "Cormorant Garamond",
  "Plus Jakarta Sans",
  "Syne",
  "Space Grotesk",
  "Caveat",
  "Pacifico",
  "Fredoka",
  "Anton",
  "Bebas Neue",
  "Bricolage Grotesque",
  "JetBrains Mono",
]);

const FONT_WEIGHT_MAP: Record<string, string> = {
  "Playfair Display": "ital,wght@0,500;0,700;1,500",
  "Cormorant Garamond": "ital,wght@0,500;0,600;0,700;1,500",
  Lora: "ital,wght@0,400;0,600;0,700;1,400",
  Fraunces: "ital,wght@0,500;0,700;1,500",
  "Bodoni Moda": "wght@500;700",
  "Instrument Serif": "ital,wght@0,400;1,400",
  "Plus Jakarta Sans": "wght@400;500;600;700",
  Syne: "wght@600;700;800",
  "Space Grotesk": "wght@500;700",
  Outfit: "wght@400;600;700",
  "Bricolage Grotesque": "wght@500;600;700",
  "DM Sans": "wght@400;500;700",
  Anton: "wght@400",
  "Bebas Neue": "wght@400",
  Oswald: "wght@500;700",
  "Archivo Black": "wght@400",
  Cinzel: "wght@600;700",
  Righteous: "wght@400",
  Caveat: "wght@500;700",
  Pacifico: "wght@400",
  Fredoka: "wght@500;600;700",
  Satisfy: "wght@400",
  Kalam: "wght@400;700",
  "Shadows Into Light": "wght@400",
  "JetBrains Mono": "wght@400;600",
  "Space Mono": "wght@400;700",
  "Courier Prime": "wght@400;700",
  Silkscreen: "wght@400",
};

export async function ensureGoogleFontLoaded(fontName: string): Promise<void> {
  const clean = fontName.trim();
  if (!clean) return;

  if (!loadedFonts.has(clean)) {
    const encodedName = encodeURIComponent(clean).replace(/%20/g, "+");
    const weightSpec = FONT_WEIGHT_MAP[clean];
    const href = weightSpec
      ? `https://fonts.googleapis.com/css2?family=${encodedName}:${weightSpec}&display=swap`
      : `https://fonts.googleapis.com/css2?family=${encodedName}&display=swap`;

    const existing = document.querySelector(
      `link[data-google-font="${clean}"]`
    );
    if (!existing) {
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => resolve(), 2500);
        const finish = () => {
          window.clearTimeout(timer);
          resolve();
        };
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        link.setAttribute("data-google-font", clean);
        link.onload = finish;
        link.onerror = finish;
        document.head.appendChild(link);
      });
    }
    loadedFonts.add(clean);
  }

  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`400 48px "${clean}"`),
        document.fonts.load(`700 48px "${clean}"`),
      ]),
      new Promise<void>((resolve) => window.setTimeout(resolve, 2500)),
    ]);
  } catch {
    // Font may only support single weight or offline
  }
}

export function isSingleWeightDisplayFont(fontName: string): boolean {
  return [
    "Anton",
    "Bebas Neue",
    "Archivo Black",
    "Righteous",
    "Pacifico",
    "Satisfy",
    "Shadows Into Light",
    "Silkscreen",
    "Instrument Serif",
  ].includes(fontName);
}
