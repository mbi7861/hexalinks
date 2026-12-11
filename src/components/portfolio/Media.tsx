"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { parseVideo, type MediaImage } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/**
 * Local images (paths starting with "/") go through the Next image
 * optimiser — resized per device and served as AVIF/WebP. Any other host an
 * admin pastes in renders as-is; only hosts in `images.remotePatterns`
 * (next.config.mjs) may be optimised.
 */
export const optimizable = (src: string) => src.startsWith("/");

export function ProjectImage({
  image,
  sizes,
  priority = false,
  className,
}: {
  image: MediaImage;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      unoptimized={!optimizable(image.src)}
      priority={priority}
      sizes={sizes}
      className={cn("object-cover", className)}
    />
  );
}

/** Edges fade out on all four sides, so the picture melts into its mirrored backdrop. */
const FEATHER =
  "linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%), linear-gradient(to bottom, transparent 0%, #000 8%, #000 92%, transparent 100%)";

/**
 * The whole image, never cropped, with no visible edge: behind it the same
 * picture fills the frame (a soft "mirror"), and the image itself is sized to
 * its exact contained box with feathered edges, so it blends into its own
 * reflection instead of sitting on a band of blur.
 *
 * `backdropProps` / `subjectProps` expose the two layers (e.g. data attributes)
 * so pages can move them separately. `layer` renders just one of them, for
 * layouts where the backdrop sits in a moving parallax wrapper and the image
 * must stay put — anything that moves or scales the image itself crops it.
 */
export function FramedImage({
  image,
  sizes,
  priority = false,
  inset = "0%",
  backdropClassName,
  subjectClassName,
  backdropProps,
  subjectProps,
  layer = "both",
}: {
  image: MediaImage;
  sizes: string;
  priority?: boolean;
  /** Breathing room around the image inside the frame, e.g. "4%". */
  inset?: string;
  backdropClassName?: string;
  subjectClassName?: string;
  backdropProps?: Record<string, string | boolean>;
  subjectProps?: Record<string, string | boolean>;
  layer?: "both" | "backdrop" | "subject";
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(
    null,
  );

  // Size the image to its contained rectangle so the feather lands on its real edges.
  // ResizeObserver reports layout size, so parallax transforms don't disturb it.
  useEffect(() => {
    const area = areaRef.current;
    if (!area || !ratio) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const fitted = Math.min(width, height * ratio);
      setBox({ width: fitted, height: fitted / ratio });
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, [ratio]);

  return (
    <>
      {layer !== "subject" && (
        <div
          aria-hidden="true"
          className={cn("absolute inset-0 overflow-hidden", backdropClassName)}
          {...backdropProps}
        >
          {/* Blurred 10px, so a small, low-quality copy looks the same. It often fills
              more of the frame than the subject and becomes the LCP element, so it
              loads with the subject's priority instead of lazily. */}
          <Image
            src={image.src}
            alt=""
            fill
            unoptimized={!optimizable(image.src)}
            priority={priority}
            quality={40}
            sizes="384px"
            className="scale-110 object-cover blur-[10px] saturate-[1.1]"
          />
          <div className="absolute inset-0 bg-ink/[0.06]" />
        </div>
      )}
      {layer !== "backdrop" && (
        <div
          ref={areaRef}
          className={cn(
            "absolute flex items-center justify-center",
            subjectClassName,
          )}
          style={{ inset }}
          {...subjectProps}
        >
          <div
            className="relative"
            style={
              box
                ? {
                    width: box.width,
                    height: box.height,
                    WebkitMaskImage: FEATHER,
                    maskImage: FEATHER,
                    WebkitMaskComposite: "source-in",
                    maskComposite: "intersect",
                  }
                : { width: "100%", height: "100%" }
            }
          >
            <Image
              src={image.src}
              alt={image.alt}
              fill
              unoptimized={!optimizable(image.src)}
              priority={priority}
              sizes={sizes}
              className={box ? "object-cover" : "object-contain"}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth && naturalHeight)
                  setRatio(naturalWidth / naturalHeight);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}

/** A phone bezel around a screenshot or video. */
export function PhoneFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[9/19.5] rounded-[2.4rem] border border-ink/10 bg-ink p-[0.45rem] shadow-[0_40px_80px_-40px_rgba(36,36,36,0.55)]",
        className,
      )}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-paper-2">
        {children}
      </div>
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-[0.9rem] h-[1.1rem] w-[32%] -translate-x-1/2 rounded-full bg-ink"
      />
    </div>
  );
}

/** A browser window around a screenshot or video. */
export function BrowserFrame({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[1.1rem] border border-line bg-white shadow-[0_30px_70px_-40px_rgba(181,18,27,0.45)]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex items-center gap-1.5 border-b border-line bg-paper-2/80 px-4 py-2.5"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff6b6b]/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#ffc94d]/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#3ecf8e]/70" />
        {label && (
          <span className="ml-3 truncate rounded-md bg-white px-2.5 py-0.5 text-[0.6875rem] text-ink-faint">
            {label}
          </span>
        )}
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

/**
 * A project video: files play muted and looped only while on screen; YouTube
 * links load a thumbnail first and swap in the privacy-enhanced player on click.
 */
export function ProjectVideo({
  url,
  title,
  poster,
  className,
}: {
  url: string;
  title: string;
  poster?: string;
  className?: string;
}) {
  const video = parseVideo(url);
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void node.play().catch(() => undefined);
        else node.pause();
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!video) return null;

  if (video.kind === "file") {
    return (
      <video
        ref={ref}
        src={video.src}
        // The cover can be a large PNG; posters go through the optimiser too (1200 is one of its widths).
        poster={poster && optimizable(poster) ? `/_next/image?url=${encodeURIComponent(poster)}&w=1200&q=75` : poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`${title} — video`}
        className={cn("h-full w-full object-cover", className)}
      />
    );
  }

  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
        title={`${title} — video`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        className={cn("h-full w-full", className)}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={cn("group/play relative block h-full w-full", className)}
    >
      <Image
        src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
        alt=""
        fill
        unoptimized
        sizes="(max-width: 1024px) 100vw, 60vw"
        className="object-cover"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-ink/25 transition-colors duration-500 group-hover/play:bg-ink/10"
      />
      <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-brand-deep shadow-[0_20px_40px_-16px_rgba(0,0,0,0.6)] transition-transform duration-500 ease-out-expo group-hover/play:scale-110">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 5.5v13l11-6.5-11-6.5Z" />
        </svg>
        <span className="sr-only">Play {title} video</span>
      </span>
    </button>
  );
}
