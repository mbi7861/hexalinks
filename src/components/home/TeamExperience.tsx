"use client";

import Image from "next/image";
import Reveal from "@/components/motion/Reveal";
import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import FlipCard3D, { FlipLayer } from "@/components/ui/FlipCard3D";
import SectionHeader from "./SectionHeader";
import { optimizable } from "@/components/portfolio/Media";
import { initialsOf, type TeamMember, type TeamSectionContent } from "@/data/team";

function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.65h.05c.53-.95 1.83-1.95 3.77-1.95 4.03 0 4.78 2.5 4.78 5.76V21h-4v-5.6c0-1.34-.03-3.06-1.9-3.06-1.9 0-2.2 1.45-2.2 2.96V21h-4z" />
    </svg>
  );
}

function FlipIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
    </svg>
  );
}

/** The person's photo, or their initials when there isn't one. */
function Avatar({ member, className, sizes }: { member: TeamMember; className: string; sizes: string }) {
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full ${className}`}>
      {member.photo ? <Image src={member.photo} alt="" fill unoptimized={!optimizable(member.photo)} sizes={sizes} className="object-cover" /> : initialsOf(member.name)}
    </span>
  );
}

function Front({ member, index, flip }: { member: TeamMember; index: number; flip: () => void }) {
  const initials = initialsOf(member.name);
  return (
    // No overflow-hidden, blur or opacity on this box: they would flatten the 3D layers.
    <div className="relative flex h-full flex-col rounded-[1.75rem] border border-white bg-white/90 p-7 shadow-[0_24px_60px_-36px_rgba(181,18,27,0.5)] [transform-style:preserve-3d]">
      {/* Decorations clipped in their own layer: dot grid fading down, initials watermark. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]">
        <div className="absolute inset-0 [background-image:radial-gradient(rgba(36,36,36,0.09)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
        <span className="absolute -bottom-10 -right-2 select-none bg-gradient-to-b from-brand/[0.16] to-brand/0 bg-clip-text text-[10rem] font-medium leading-none tracking-[-0.07em] text-transparent">
          {initials}
        </span>
      </div>

      <FlipLayer depth={60} className="relative flex items-start justify-between">
        <span className="rounded-full bg-[conic-gradient(from_200deg,#B5121B,#FFC400,#E51B23,#B5121B)] p-[2px] shadow-[0_14px_30px_-14px_rgba(181,18,27,0.7)]">
          <Avatar member={member} sizes="64px" className="h-16 w-16 bg-white text-[1.25rem] font-medium tracking-[-0.02em] text-brand-deep" />
        </span>
        <span className="text-eyebrow tabular-nums text-ink-faint">{String(index + 1).padStart(2, "0")}</span>
      </FlipLayer>

      <FlipLayer depth={40} className="relative mt-7">
        <h3 className="text-[1.625rem] font-medium leading-[1.1] tracking-[-0.03em] text-ink">{member.name}</h3>
        <p className="mt-2 text-[0.9375rem] text-ink-dim">{member.role || member.focus}</p>
        {member.role && <p className="mt-0.5 text-[0.8125rem] text-ink-faint">{member.focus}</p>}
        {member.bio && <p className="mt-3 text-[0.875rem] leading-[1.55] text-ink-dim">{member.bio}</p>}
      </FlipLayer>

      <FlipLayer depth={24} className="relative mt-auto flex items-center justify-between pt-4">
        <span className="text-[0.75rem] text-ink-faint">
          {member.skills.length > 0 ? `${member.skills.length} skill${member.skills.length === 1 ? "" : "s"}` : "Profile"}
        </span>
        <button
          type="button"
          onClick={flip}
          className="relative inline-flex items-center gap-1.5 rounded-full border border-line bg-white/90 px-3 py-1.5 before:absolute before:-inset-y-1.5 before:inset-x-0 text-[0.75rem] font-medium text-ink-dim transition-colors duration-300 hover:border-brand/40 hover:text-brand"
        >
          <FlipIcon />
          More
        </button>
      </FlipLayer>
    </div>
  );
}

function Back({ member, flip }: { member: TeamMember; flip: () => void }) {
  return (
    <div
      className="relative flex h-full flex-col rounded-[1.75rem] p-7 text-white shadow-[0_40px_80px_-40px_rgba(22,24,27,0.8)] [transform-style:preserve-3d]"
      style={{ background: "linear-gradient(150deg, #1F2226 0%, #B5121B 55%, #E51B23 100%)" }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-[#FFC400]/25 blur-3xl" />
      </div>

      <FlipLayer depth={40} className="relative flex items-center gap-3">
        <Avatar member={member} sizes="44px" className="h-11 w-11 border border-white/25 bg-white/10 text-[0.875rem] font-medium" />
        <span className="min-w-0">
          <span className="block truncate text-[1.0625rem] font-medium tracking-[-0.02em]">{member.name}</span>
          <span className="line-clamp-2 block text-[0.8125rem] leading-[1.35] text-white/70">{member.role || member.focus}</span>
        </span>
      </FlipLayer>

      {/* Takes the space between header and footer; never runs under the buttons. */}
      <FlipLayer depth={28} className="relative mt-5 min-h-0 flex-1 overflow-hidden">
        <p className="text-eyebrow uppercase text-white/55">Focus</p>
        <p className="mt-1 line-clamp-2 text-[0.9375rem] leading-[1.45] text-white/90">{member.focus}</p>
        {member.skills.length > 0 && (
          <>
            <p className="mt-4 text-eyebrow uppercase text-white/55">Skills</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {member.skills.map((skill) => (
                <li key={skill} className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[0.6875rem] text-white/90">
                  {skill}
                </li>
              ))}
            </ul>
          </>
        )}
      </FlipLayer>

      <FlipLayer depth={50} className="relative mt-4 flex items-center justify-between gap-3">
        {member.linkedin ? (
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="relative inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 before:absolute before:-inset-y-1 before:inset-x-0 text-[0.8125rem] font-medium text-brand-deep shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] transition-transform duration-300 hover:-translate-y-0.5"
          >
            <LinkedInIcon size={14} />
            LinkedIn
            <span className="sr-only">profile of {member.name} (opens in a new tab)</span>
          </a>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={flip}
          aria-label={`Flip ${member.name}'s card back`}
          className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/25 before:absolute before:-inset-1 before:rounded-full bg-white/10 text-white transition-colors duration-300 hover:bg-white/20"
        >
          <FlipIcon />
        </button>
      </FlipLayer>
    </div>
  );
}

/**
 * The people behind the studio as 3D flip cards: the front shows who they are,
 * with a short description, the back (hover, tap or "More") shows focus, skills and LinkedIn.
 * Content comes from the admin panel (or the defaults in src/data/team.ts).
 * Nothing here invents a title, a seniority or a tenure.
 */
export default function TeamExperience({ content }: { content: TeamSectionContent }) {
  return (
    <section className="relative py-section" aria-labelledby="team-heading">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/35" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-px bg-line" />

      <div className="mx-auto max-w-shell px-gutter">
        <SectionHeader
          id="team-heading"
          eyebrow={content.eyebrow}
          lines={content.headline.filter((line) => line.trim())}
          description={content.description}
        />

        <Stagger step={0.08} className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {content.members.map((member, index) => (
            <StaggerItem key={`${member.name}-${index}`}>
              <FlipCard3D
                label={member.name}
                className="h-[25rem]"
                front={(flip) => <Front member={member} index={index} flip={flip} />}
                back={(flip) => <Back member={member} flip={flip} />}
              />
            </StaggerItem>
          ))}
        </Stagger>

        {content.note && (
          <Reveal delay={0.1}>
            <p className="mt-8 max-w-[70ch] text-[0.8125rem] leading-[1.65] text-ink-faint">{content.note}</p>
          </Reveal>
        )}
      </div>
    </section>
  );
}
