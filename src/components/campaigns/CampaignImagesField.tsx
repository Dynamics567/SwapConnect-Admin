"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";

export const MAX_CAMPAIGN_IMAGES = 10;
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Up to MAX_CAMPAIGN_IMAGES campaign photos. The first one is the cover
 * (campaign cards and link previews); the rest show on the campaign page.
 */
export default function CampaignImagesField({
  images,
  onChange,
  uploadFile,
}: {
  images: string[];
  onChange: (next: string[]) => void;
  uploadFile: (file: File) => Promise<string>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const room = MAX_CAMPAIGN_IMAGES - images.length;

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    if (files.length > room) toast.error(`You can add ${room} more ${room === 1 ? "image" : "images"} (${MAX_CAMPAIGN_IMAGES} at most).`);
    const picked = files.slice(0, room).filter((f) => {
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name} is over 5 MB.`);
        return false;
      }
      return true;
    });
    if (!picked.length) return;
    setUploading(picked.length);
    // Upload in parallel, keep the order the files were picked in.
    const results = await Promise.allSettled(picked.map((f) => uploadFile(f)));
    setUploading(0);
    const urls: string[] = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") urls.push(r.value);
      else toast.error(`${picked[i].name}: ${(r.reason as Error)?.message || "upload failed"}`);
    });
    if (urls.length) onChange([...images, ...urls.filter((u) => !images.includes(u))].slice(0, MAX_CAMPAIGN_IMAGES));
  };

  const move = (i: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    const [x] = next.splice(i, 1);
    next.splice(to, 0, x);
    onChange(next);
  };

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <span className="block text-[13px] font-semibold text-gray-700">Campaign images</span>
        <span className="text-xs text-[#6b6b6b] tabular-nums">
          {images.length} / {MAX_CAMPAIGN_IMAGES}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
        {images.map((src, i) => (
          <div key={src} className={`group relative aspect-[4/3] rounded-xl overflow-hidden border bg-[#f6f7f9] ${i === 0 ? "border-[#037f44] ring-2 ring-[#037f44]/20" : "border-[#e5e7eb]"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Campaign image ${i + 1}`} className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#037f44] px-2 py-0.5 text-[10px] font-semibold text-white">Cover</span>
            )}
            <button
              type="button"
              onClick={() => onChange(images.filter((_, j) => j !== i))}
              className="absolute right-1.5 top-1.5 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-[#c0392b]"
              aria-label={`Remove image ${i + 1}`}
            >
              <X size={13} />
            </button>
            {images.length > 1 && (
              <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  className="h-6 w-6 rounded-full bg-white/90 text-gray-700 flex items-center justify-center shadow disabled:invisible"
                  aria-label={`Move image ${i + 1} earlier`}
                >
                  <ChevronLeft size={14} />
                </button>
                {i !== 0 && (
                  <button
                    type="button"
                    onClick={() => move(i, 0)}
                    className="h-6 rounded-full bg-white/90 px-2 text-[10px] font-semibold text-gray-700 inline-flex items-center gap-1 shadow"
                  >
                    <Star size={10} /> Cover
                  </button>
                )}
                <button
                  type="button"
                  disabled={i === images.length - 1}
                  onClick={() => move(i, i + 1)}
                  className="h-6 w-6 rounded-full bg-white/90 text-gray-700 flex items-center justify-center shadow disabled:invisible"
                  aria-label={`Move image ${i + 1} later`}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`up-${i}`} className="aspect-[4/3] rounded-xl border border-dashed border-[#d1d5db] bg-[#f6f7f9] flex items-center justify-center">
            <Loader2 size={18} className="animate-spin text-[#6b6b6b]" />
          </div>
        ))}
        {room > uploading && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading > 0}
            className="aspect-[4/3] rounded-xl border border-dashed border-[#c8ccd2] text-[#6b6b6b] hover:border-[#037f44] hover:text-[#037f44] flex flex-col items-center justify-center gap-1 text-xs font-medium disabled:opacity-60"
          >
            <ImagePlus size={20} />
            {images.length ? "Add more" : "Add images"}
          </button>
        )}
      </div>
      <p className="text-xs text-[#6b6b6b] mt-1.5 leading-snug">
        JPG, PNG or WebP, up to 5 MB each. You can pick several at once. The first image is the cover on campaign cards.
      </p>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          addFiles(files);
        }}
      />
    </div>
  );
}
