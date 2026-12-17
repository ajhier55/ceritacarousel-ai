import React, { useRef, useState } from "react";
import { ImagePlus, Sparkles, Trash2, Upload } from "lucide-react";
import { UploadedPhoto } from "../types/carousel";

interface PhotoUploadTrayProps {
  photos: UploadedPhoto[];
  maxPhotos: number;
  isLoadingSamples: boolean;
  onFilesAdded: (files: FileList | File[]) => Promise<void>;
  onLoadSamples: () => Promise<void>;
  onRemovePhoto: (id: string) => void;
  onClearAll: () => void;
}

export const PhotoUploadTray: React.FC<PhotoUploadTrayProps> = ({
  photos,
  maxPhotos,
  isLoadingSamples,
  onFilesAdded,
  onLoadSamples,
  onRemovePhoto,
  onClearAll,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await onFilesAdded(e.dataTransfer.files);
    }
  };

  const remainingSlots = maxPhotos - photos.length;

  return (
    <section
      aria-label="Unggah dan kelola foto"
      className="border-b border-white/10 bg-[#111114] px-4 py-4 sm:px-6"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
          {/* Drag and drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => remainingSlots > 0 && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && remainingSlots > 0) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`flex shrink-0 cursor-pointer flex-col justify-between rounded-xl border border-dashed p-4 transition-colors lg:w-80 ${
              isDragging
                ? "border-[#F2B705] bg-[#F2B705]/10"
                : remainingSlots <= 0
                  ? "cursor-not-allowed border-white/10 bg-white/[0.02] opacity-60"
                  : "border-white/20 bg-white/[0.02] hover:border-white/40 hover:bg-white/[0.04]"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={remainingSlots <= 0}
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void onFilesAdded(e.target.files);
                  e.target.value = "";
                }
              }}
            />
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#F2B705]">
                <Upload className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-100">
                  Seret & lepas foto di sini
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Maksimal {maxPhotos} foto · Deteksi orientasi otomatis
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
              <span className="font-ui-mono text-zinc-400">
                {photos.length} / {maxPhotos} foto
              </span>
              <div className="flex items-center gap-2">
                {photos.length === 0 && (
                  <button
                    type="button"
                    disabled={isLoadingSamples}
                    onClick={(e) => {
                      e.stopPropagation();
                      void onLoadSamples();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/60 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#F2B705]" />
                    {isLoadingSamples ? "Memuat..." : "5 Foto Contoh"}
                  </button>
                )}
                {photos.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearAll();
                    }}
                    className="text-xs font-medium text-zinc-400 transition-colors hover:text-rose-400 whitespace-nowrap shrink-0"
                  >
                    Hapus Semua
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Thumbnail strip */}
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            {photos.length === 0 ? (
              <div className="flex h-full min-h-[116px] flex-col items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.015] px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <div>
                  <h2 className="font-ui-display text-base font-semibold text-zinc-100">
                    Mulai dengan Mengunggah Koleksi Foto Anda
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm text-zinc-400">
                    Unggah foto perjalanan, produk, potret, atau keseharian. AI Art Director akan
                    membaca isi visual tiap foto, mengurutkan alur ceritanya, memilih layout beragam,
                    dan menjaga wajah tetap utuh tanpa terpotong.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2.5 text-sm font-semibold text-[#0A0A0C] transition-colors hover:bg-[#eab308] whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="h-4 w-4" />
                  Pilih Foto
                </button>
              </div>
            ) : (
              <div className="studio-scroll flex items-center gap-3 overflow-x-auto pb-1">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="group relative flex w-28 shrink-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-[#18181C]"
                  >
                    <div className="relative h-20 w-full overflow-hidden bg-black">
                      <img
                        src={photo.url}
                        alt={photo.fileName}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemovePhoto(photo.id)}
                        title="Hapus foto"
                        aria-label={`Hapus ${photo.fileName}`}
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 sm:h-6 sm:w-6 items-center justify-center rounded bg-black/80 text-zinc-200 opacity-100 sm:opacity-0 transition-opacity hover:bg-rose-600 hover:text-white sm:group-hover:opacity-100 focus:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-[11px] text-zinc-300">
                      <span className="font-ui-mono text-zinc-400">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate text-zinc-300">
                        {photo.orientation}
                      </span>
                      <span
                        title={`Warna dominan: ${photo.dominantColor}`}
                        className="h-2.5 w-2.5 shrink-0 rounded-sm border border-white/20"
                        style={{ backgroundColor: photo.dominantColor }}
                      />
                    </div>
                  </div>
                ))}

                {remainingSlots > 0 && (
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="flex h-[112px] w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/15 bg-white/[0.02] text-xs font-medium text-zinc-400 transition-colors hover:border-white/35 hover:text-zinc-200"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span>Tambah</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
