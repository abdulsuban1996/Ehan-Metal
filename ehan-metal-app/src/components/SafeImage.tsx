"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

// Optimised image that fills its (relative) parent and falls back to a named placeholder if it fails to load.
export function SafeImage({ src, alt, className = "", sizes = "(min-width: 1024px) 33vw, 50vw", priority }: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-stone/60 p-4 text-center text-sm text-muted">
        {alt || "ছবি শীঘ্রই আসছে"}
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
