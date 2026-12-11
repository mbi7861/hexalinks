import { FramedImage } from "@/components/portfolio/Media";
import type { MediaImage } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/** Deterministic 0–1 values from a string, so an article's cover never changes. */
function seeded(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (n: number) => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507 + n);
    return ((hash >>> 0) % 10000) / 10000;
  };
}

const PALETTES = [
  ["#1F2226", "#B5121B", "#E51B23"],
  ["#16181B", "#EE3B1F", "#FFC400"],
  ["#B5121B", "#E51B23", "#FFC400"],
] as const;

/**
 * An article's cover. With an image set in the admin panel it shows the whole
 * image, never cropped, framed over a blurred copy of itself (like the Work
 * covers); otherwise a brand-gradient composition (orbit rings, a grid and light blooms)
 * derived from the slug, with the topic set in type. Pure SVG + CSS, no requests.
 */
export default function PostCover({
  post,
  className,
  size = "md",
  priority = false,
  describe = false,
  thumb = false,
  zoom = false,
}: {
  post: { slug: string; topic: string; cover: MediaImage | null };
  className?: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
  /** Give a cover image its alt text (the article page); cards leave it decorative. */
  describe?: boolean;
  /** Tiny admin thumbnail: artwork only, no type. */
  thumb?: boolean;
  /** Ease the background in on hover of a parent `group` — the image itself never moves, so it's never cut off. */
  zoom?: boolean;
}) {
  const zoomClass = zoom ? "transition-transform duration-[1400ms] ease-out-expo group-hover:scale-[1.05]" : undefined;
  const topicPill = (onImage: boolean) =>
    thumb ? null : (
      <span
        className={cn(
          "absolute left-[5%] top-[7%] rounded-full border px-3 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-white",
          onImage ? "border-white/25 bg-ink/55 backdrop-blur-md" : "border-white/30 bg-white/10 backdrop-blur-sm",
        )}
      >
        {post.topic}
      </span>
    );

  if (post.cover?.src) {
    return (
      <div aria-hidden={describe ? undefined : true} className={cn("relative overflow-hidden bg-paper-2", className)}>
        <FramedImage
          image={describe ? post.cover : { src: post.cover.src, alt: "" }}
          priority={priority}
          sizes={size === "lg" ? "(max-width: 1024px) 100vw, 1200px" : thumb ? "96px" : "(max-width: 640px) 100vw, 400px"}
          inset={thumb ? "0%" : size === "lg" ? "4%" : "6%"}
          backdropClassName={zoomClass}
        />
        {topicPill(true)}
      </div>
    );
  }

  const rand = seeded(post.slug);
  const palette = PALETTES[Math.floor(rand(1) * PALETTES.length)];
  const cx = 30 + rand(2) * 40;
  const cy = 30 + rand(3) * 40;
  const rings = 3 + Math.floor(rand(4) * 3);
  const tilt = Math.round(rand(5) * 60 - 30);
  const initials = post.topic
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2);

  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden", className)} style={{ background: `linear-gradient(${135 + tilt}deg, ${palette[0]} 0%, ${palette[1]} 55%, ${palette[2]} 100%)` }}>
      <div className={cn("absolute inset-0", zoomClass)}>
        <div className="nx-grid-lines absolute inset-0 opacity-[0.12]" />
        <div className="absolute rounded-full bg-white/25 blur-3xl" style={{ width: "55%", height: "55%", left: `${cx - 20}%`, top: `${cy - 25}%` }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          {Array.from({ length: rings }, (_, i) => (
            <circle key={i} cx={cx} cy={cy} r={12 + i * 11} fill="none" stroke="white" strokeOpacity={0.28 - i * 0.04} strokeWidth="0.35" strokeDasharray={i % 2 ? "1 2" : undefined} />
          ))}
          <circle cx={cx + Math.cos(rand(6) * 6.28) * (12 + 11)} cy={cy + Math.sin(rand(6) * 6.28) * (12 + 11)} r="1.4" fill="white" fillOpacity="0.9" />
        </svg>
      </div>
      {!thumb && (
        <span
          className={cn(
            "absolute bottom-[8%] right-[6%] font-medium uppercase leading-none tracking-[-0.06em] text-white/15",
            size === "lg" ? "text-[clamp(6rem,14vw,12rem)]" : size === "md" ? "text-[clamp(4rem,8vw,6rem)]" : "text-[3.5rem]",
          )}
        >
          {initials}
        </span>
      )}
      {topicPill(false)}
    </div>
  );
}
