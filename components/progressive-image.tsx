"use client";

import { useEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { mediaSizes, mediaSrcSet } from "@/lib/media-url";

type ProgressiveImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "onLoad"> & {
  /** Soft placeholder tone behind the image while it loads. */
  placeholderColor?: string;
};

/**
 * Renders immediately as a muted placeholder, then fades the photograph in
 * once the file has loaded — so page chrome and copy are not blocked by media.
 */
export function ProgressiveImage({
  className,
  style,
  placeholderColor = "#eae6e1",
  loading = "lazy",
  decoding = "async",
  src,
  alt,
  sizes,
  srcSet,
  ...rest
}: ProgressiveImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    const el = ref.current;
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, [src]);

  const mergedStyle: CSSProperties = {
    backgroundColor: placeholderColor,
    ...style,
  };

  return (
    <img
      {...rest}
      ref={ref}
      src={src}
      srcSet={srcSet ?? mediaSrcSet(typeof src === "string" ? src : undefined)}
      sizes={sizes ?? (srcSet || mediaSrcSet(typeof src === "string" ? src : undefined) ? mediaSizes("card") : undefined)}
      alt={alt ?? ""}
      loading={loading}
      decoding={decoding}
      className={cn("progressive-img", loaded && "is-loaded", className)}
      style={mergedStyle}
      onLoad={() => setLoaded(true)}
    />
  );
}
