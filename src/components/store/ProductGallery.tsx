"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row lg:gap-4">
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto lg:w-20 lg:flex-col lg:overflow-visible">
          {images.map((img, i) => (
            <button
              key={img + i}
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={`aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-lg bg-sand ring-offset-2 ring-offset-canvas transition lg:w-full ${
                i === active ? "ring-2 ring-ink" : "opacity-70 hover:opacity-100"
              }`}
            >
              <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-2xl bg-sand">
        {current ? (
          <img key={current} src={current} alt={name} className="h-full w-full animate-fade-in object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-muted">No image</div>
        )}
      </div>
    </div>
  );
}
