"use client";

import { useEffect, useRef } from "react";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { cn } from "@/lib/utils";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Depth, 0.35–1. Drives size, opacity and how much the node parallaxes. */
  z: number;
  /** Ring animation progress, 0–1. Idle when >= 1. */
  pulse: number;
}

interface Packet {
  from: number;
  to: number;
  /** 0–1 along the edge. */
  t: number;
  speed: number;
}

const LINK_DISTANCE = 150;
const POINTER_RADIUS = 210;
const MAX_PACKETS = 14;
const SPAWN_EVERY_MS = 260;

const BRAND = "229, 27, 35"; // #E51B23 — brand red
const DEEP = "230, 154, 0"; // #E69A00 — gold, so traffic reads red + gold like the logo

/** Ease used for packet travel and ring expansion. */
const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The hero's brand geometry: a drifting node graph that actually carries
 * traffic.
 *
 * Beyond the usual constellation, this does three things that make it specific
 * to Hexalinks rather than a stock particle field — lanes between hubs:
 *
 *  1. **Signal packets** travel along live edges between nodes, easing rather
 *     than sliding linearly, with a comet trail and a bright core. The edge
 *     they are traversing brightens underneath them.
 *  2. **Arrival pulses** — reaching a node fires an expanding ring, so the
 *     graph visibly reacts to its own traffic. Systems talking to each other,
 *     which is the AI/automation story the page is telling.
 *  3. **Depth** — every node has a z value driving its size, opacity and how
 *     far it parallaxes from the pointer, so the field has layers instead of
 *     sitting on one plane.
 *
 * Performance: one canvas, no DOM churn, DPR capped at 2, node count scaled to
 * viewport area, packets hard-capped, and the loop suspends entirely when the
 * hero scrolls out of view or the tab is hidden. Under `prefers-reduced-motion`
 * it paints a single static frame and stops.
 */
export default function NetworkField({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotionSafe();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let packets: Packet[] = [];
    let frame = 0;
    let running = true;
    let visible = true;
    let lastSpawn = 0;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.round((width * height) / 11000);
      const count = Math.max(22, Math.min(target, width < 640 ? 34 : 88));

      nodes = Array.from({ length: count }, () => {
        const z = 0.35 + Math.random() * 0.65;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.16 * z,
          vy: (Math.random() - 0.5) * 0.16 * z,
          r: (Math.random() * 1.5 + 1.2) * z,
          z,
          pulse: 1,
        };
      });
      packets = [];
    };

    /** Start a packet on a currently-live edge. */
    const spawnPacket = () => {
      if (packets.length >= MAX_PACKETS || nodes.length < 2) return;
      // A handful of random probes is cheaper than building the full edge list.
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const a = Math.floor(Math.random() * nodes.length);
        const b = Math.floor(Math.random() * nodes.length);
        if (a === b) continue;
        const dist = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
        if (dist > LINK_DISTANCE || dist < 30) continue;
        packets.push({ from: a, to: b, t: 0, speed: 0.0055 + Math.random() * 0.006 });
        return;
      }
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.075;
      pointer.y += (pointer.ty - pointer.y) * 0.075;

      // Resolved on-screen positions, including pointer parallax by depth.
      const px: number[] = new Array(nodes.length);
      const py: number[] = new Array(nodes.length);
      const near: number[] = new Array(nodes.length);

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];

        if (!reduced) {
          node.x += node.vx;
          node.y += node.vy;
          if (node.x < -30) node.x = width + 30;
          if (node.x > width + 30) node.x = -30;
          if (node.y < -30) node.y = height + 30;
          if (node.y > height + 30) node.y = -30;
          if (node.pulse < 1) node.pulse = Math.min(1, node.pulse + 0.016);
        }

        const pdx = pointer.x - node.x;
        const pdy = pointer.y - node.y;
        const pDist = Math.hypot(pdx, pdy);
        let ox = 0;
        let oy = 0;
        let proximity = 0;
        if (pDist < POINTER_RADIUS && pDist > 0.001) {
          proximity = 1 - pDist / POINTER_RADIUS;
          // Nearer (higher z) nodes react more — that's the depth cue.
          const pull = proximity * 20 * node.z;
          ox = (pdx / pDist) * pull;
          oy = (pdy / pDist) * pull;
        }
        px[i] = node.x + ox;
        py[i] = node.y + oy;
        near[i] = proximity;
      }

      // ---- Edges ----
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const dx = px[i] - px[j];
          const dy = py[i] - py[j];
          const dist = Math.hypot(dx, dy);
          if (dist > LINK_DISTANCE) continue;

          const strength = 1 - dist / LINK_DISTANCE;
          const depth = (nodes[i].z + nodes[j].z) / 2;
          ctx.strokeStyle = `rgba(${DEEP}, ${(strength * 0.85 * depth).toFixed(3)})`;
          ctx.lineWidth = 0.8 + depth * 0.6;
          ctx.beginPath();
          ctx.moveTo(px[i], py[i]);
          ctx.lineTo(px[j], py[j]);
          ctx.stroke();
        }
      }

      // ---- Packets ----
      if (!reduced) {
        if (time - lastSpawn > SPAWN_EVERY_MS) {
          lastSpawn = time;
          spawnPacket();
        }

        for (let k = packets.length - 1; k >= 0; k -= 1) {
          const packet = packets[k];
          const a = nodes[packet.from];
          const b = nodes[packet.to];
          if (!a || !b) {
            packets.splice(k, 1);
            continue;
          }

          const ax = px[packet.from];
          const ay = py[packet.from];
          const bx = px[packet.to];
          const by = py[packet.to];

          // Drop the packet if its edge stretched past being a real link.
          if (Math.hypot(bx - ax, by - ay) > LINK_DISTANCE * 1.6) {
            packets.splice(k, 1);
            continue;
          }

          packet.t += packet.speed;
          if (packet.t >= 1) {
            b.pulse = 0; // arrival fires a ring
            packets.splice(k, 1);
            continue;
          }

          const eased = smooth(packet.t);
          const cx = ax + (bx - ax) * eased;
          const cy = ay + (by - ay) * eased;

          // Brighten the edge under the packet.
          ctx.strokeStyle = `rgba(${BRAND}, 0.55)`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(cx, cy);
          ctx.stroke();

          // Comet trail behind the head.
          const trail = Math.max(0, eased - 0.16);
          const tx = ax + (bx - ax) * trail;
          const ty = ay + (by - ay) * trail;
          const gradient = ctx.createLinearGradient(tx, ty, cx, cy);
          gradient.addColorStop(0, `rgba(${BRAND}, 0)`);
          gradient.addColorStop(1, `rgba(${BRAND}, 0.9)`);
          ctx.strokeStyle = gradient;
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          ctx.lineCap = "butt";

          // Glow + core.
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 9);
          glow.addColorStop(0, `rgba(${BRAND}, 0.45)`);
          glow.addColorStop(1, `rgba(${BRAND}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, 9, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(${BRAND}, 1)`;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- Nodes + arrival rings ----
      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        const alpha = (0.55 + near[i] * 0.4) * (0.5 + node.z * 0.5);

        if (node.pulse < 1) {
          const ring = smooth(node.pulse);
          ctx.strokeStyle = `rgba(${BRAND}, ${(1 - ring) * 0.55})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px[i], py[i], 3 + ring * 24, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle =
          node.z > 0.75 ? `rgba(${DEEP}, ${alpha})` : `rgba(${BRAND}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px[i], py[i], node.r + near[i] * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = (time: number) => {
      if (!running) return;
      if (visible) draw(time);
      frame = requestAnimationFrame(loop);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.tx = event.clientX - rect.left;
      pointer.ty = event.clientY - rect.top;
    };
    const handlePointerLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
    };
    const handleVisibility = () => {
      visible = !document.hidden;
    };

    build();

    if (reduced) {
      draw(0);
      return () => {};
    }

    frame = requestAnimationFrame(loop);

    const resizeObserver = new ResizeObserver(build);
    resizeObserver.observe(canvas);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && !document.hidden;
      },
      { threshold: 0 }
    );
    intersectionObserver.observe(canvas);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none h-full w-full", className)}
    />
  );
}
