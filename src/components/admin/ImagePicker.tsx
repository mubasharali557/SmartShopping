"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Link2, Loader2, X } from "lucide-react";
import { uploadImage, toast } from "./api";
import { btn, inputCls } from "./ui";

export type PendingImage = { id: string; url: string; file?: File };

const MAX_BYTES = 8 * 1024 * 1024;
// crypto.randomUUID() only exists on HTTPS/localhost; this works everywhere.
const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function validateImageFile(file: File) {
  if (!file.type.startsWith("image/")) return `${file.name} is not an image.`;
  if (file.size > MAX_BYTES) return `${file.name} is larger than 8 MB.`;
  return null;
}

/** Uploads any not-yet-uploaded images and returns the final list of URLs (in order). */
export async function uploadPending(images: PendingImage[]) {
  const urls: string[] = [];
  for (const img of images) urls.push(img.file ? await uploadImage(img.file) : img.url);
  return urls;
}

/**
 * Multi-image manager. New files show a local preview immediately and are only
 * uploaded (and optimized) when the form is saved.
 */
export function MultiImagePicker({ images, onChange, max = 10 }: { images: PendingImage[]; onChange: (v: PendingImage[]) => void; max?: number }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [showUrl, setShowUrl] = useState(false);
  const [dragging, setDragging] = useState(false);

  const addFiles = (files: FileList | File[]) => {
    const next = [...images];
    for (const file of Array.from(files)) {
      const problem = validateImageFile(file);
      if (problem) {
        toast(problem, "error");
        continue;
      }
      if (next.length >= max) {
        toast(`You can add up to ${max} images.`, "error");
        break;
      }
      next.push({ id: newId(), url: URL.createObjectURL(file), file });
    }
    onChange(next);
  };

  const move = (i: number, dir: -1 | 1) => {
    const next = [...images];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div
        className={`grid grid-cols-3 gap-3 rounded-xl sm:grid-cols-4 ${dragging ? "ring-2 ring-stone-900 ring-offset-4" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        {images.map((img, i) => (
          <div key={img.id} className="group relative aspect-[4/5] overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
            <img src={img.url} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-stone-900/80 px-1.5 py-0.5 text-[10px] font-medium text-white">Main</span>}
            {img.file && <span className="absolute bottom-1.5 left-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-medium text-stone-900">Not saved</span>}
            <button type="button" onClick={() => onChange(images.filter((x) => x.id !== img.id))} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-stone-700 shadow hover:text-red-600" aria-label="Remove image">
              <X size={14} />
            </button>
            <div className="absolute bottom-1.5 right-1.5 flex gap-1">
              {i > 0 && <button type="button" onClick={() => move(i, -1)} className="rounded-full bg-white/90 p-1 shadow" aria-label="Move left"><ChevronLeft size={14} /></button>}
              {i < images.length - 1 && <button type="button" onClick={() => move(i, 1)} className="rounded-full bg-white/90 p-1 shadow" aria-label="Move right"><ChevronRight size={14} /></button>}
            </div>
          </div>
        ))}
        {images.length < max && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 text-stone-500 hover:border-stone-500 hover:text-stone-800"
          >
            <ImagePlus size={22} />
            <span className="px-2 text-center text-xs">Upload or drop images</span>
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      <div className="text-xs text-stone-500">
        The first image is the main photo. Images are resized and converted to WebP automatically (max 8 MB each).{" "}
        <button type="button" onClick={() => setShowUrl((s) => !s)} className="inline-flex items-center gap-1 font-medium text-stone-700 underline">
          <Link2 size={12} /> Add by URL
        </button>
      </div>
      {showUrl && (
        <div className="flex gap-2">
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className={inputCls} />
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              if (!/^https?:\/\//i.test(url.trim())) return toast("Enter a full http(s):// image URL", "error");
              onChange([...images, { id: newId(), url: url.trim() }]);
              setUrl("");
            }}
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}

/** Single image field (category cover, hero image...). Uploads immediately. */
export function SingleImagePicker({ value, onChange, aspect = "aspect-video" }: { value: string; onChange: (url: string) => void; aspect?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const pick = async (file: File) => {
    const problem = validateImageFile(file);
    if (problem) return toast(problem, "error");
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setUploading(false);
      setPreview(null);
    }
  };

  const shown = preview ?? value;
  return (
    <div className="space-y-2">
      <div className={`relative ${aspect} overflow-hidden rounded-lg border border-stone-200 bg-stone-100`}>
        {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-stone-400">No image</div>}
        {uploading && <div className="absolute inset-0 flex items-center justify-center bg-white/60"><Loader2 className="animate-spin" /></div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn.secondary} onClick={() => fileRef.current?.click()} disabled={uploading}>
          <ImagePlus size={16} /> {value ? "Replace" : "Upload"}
        </button>
        {value && <button type="button" className={btn.secondary} onClick={() => onChange("")}>Remove</button>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste an image URL" className={`${inputCls} text-xs`} />
    </div>
  );
}
