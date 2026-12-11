import {
  CanvasTexture,
  DataTexture,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";
import { flowFragment, liquidFragment, quadVertex } from "./liquidShaders";

export type LiquidTheme = "brand" | "light";

export interface SurfaceLayout {
  /** Surface size in CSS px. */
  width: number;
  height: number;
  /** Optional liquid wordmark: its box inside the surface (CSS px from top-left) and font. */
  wordmark?: {
    box: { x: number; y: number; width: number; height: number };
    font: { text: string; family: string; weight: string; size: number; letterSpacing: number };
  } | null;
}

/** How much empty space surrounds the letters in the texture, for the liquid to spill into. */
const PAD_X = 0.04;
const PAD_Y = 0.35;
const FLOW_SIZE = 160;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * A liquid WebGL surface — flowing background plus an optional liquid-chrome
 * wordmark. The footer uses the "brand" theme; the admin panel uses "light".
 *
 * A small half-float "flowmap" is ping-ponged every frame: the pointer stamps
 * its velocity into it and the buffer slowly dissipates, leaving a trail that
 * drags the letters and the background like a thick fluid.
 */
export class LiquidSurfaceScene {
  private renderer: WebGLRenderer;
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad = new PlaneGeometry(2, 2);

  private flowScene = new Scene();
  private flowMaterial: ShaderMaterial;
  private flowRead: WebGLRenderTarget;
  private flowWrite: WebGLRenderTarget;

  private scene = new Scene();
  private material: ShaderMaterial;
  private textTexture: CanvasTexture | null = null;

  private reduced: boolean;
  private size = { width: 1, height: 1 };
  private pointer = { x: -9999, y: -9999, lastX: 0, lastY: 0, lastTime: 0, inside: false, hover: 0 };
  private velocity = new Vector2();
  private reveal = 0;

  constructor(canvas: HTMLCanvasElement, { reduced, theme = "brand" }: { reduced: boolean; theme?: LiquidTheme }) {
    this.reduced = reduced;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });

    const target = () =>
      new WebGLRenderTarget(FLOW_SIZE, FLOW_SIZE, {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    this.flowRead = target();
    this.flowWrite = target();

    this.flowMaterial = new ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: flowFragment,
      uniforms: {
        uPrev: { value: this.flowRead.texture },
        uMouse: { value: new Vector2(-1, -1) },
        uVelocity: { value: this.velocity },
        uFalloff: { value: 0.16 },
        uDissipation: { value: 0.965 },
        uAspect: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.flowScene.add(new Mesh(this.quad, this.flowMaterial));

    // 1×1 transparent texture until (unless) a wordmark is drawn.
    const empty = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    empty.needsUpdate = true;

    this.material = new ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: liquidFragment,
      defines: theme === "light" ? { LIGHT_THEME: "" } : {},
      uniforms: {
        uText: { value: empty },
        uFlow: { value: this.flowRead.texture },
        uRes: { value: new Vector2(1, 1) },
        uTextRect: { value: new Vector4(0, 0, 1, 1) },
        uPointer: { value: new Vector2(-9999, -9999) },
        uTime: { value: 0 },
        uReveal: { value: reduced ? 1 : 0 },
        uHover: { value: 0 },
        uMirror: { value: 0.8 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.scene.add(new Mesh(this.quad, this.material));
  }

  /** Resize the surface and (re)draw the wordmark texture. */
  layout({ width, height, wordmark }: SurfaceLayout) {
    this.size = { width, height };
    const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.25 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);

    this.material.uniforms.uRes.value.set(width, height);
    this.flowMaterial.uniforms.uAspect.value = width / height;

    if (!wordmark) {
      // No lettering: park the text box far outside the surface.
      this.material.uniforms.uTextRect.value.set(-1e5, -1e5, 1, 1);
      return;
    }
    const { box: text, font } = wordmark;

    const padX = text.width * PAD_X;
    const padY = text.height * PAD_Y;
    const rect = {
      x: text.x - padX,
      y: text.y - padY,
      width: text.width + padX * 2,
      height: text.height + padY * 2,
    };
    this.material.uniforms.uTextRect.value.set(rect.x, rect.y, rect.width, rect.height);

    // ---- Draw the letters into a texture ----
    const scale = Math.min(2, dpr * 1.25, 4096 / rect.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(rect.width * scale));
    canvas.height = Math.max(1, Math.round(rect.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";

    const label = font.text;
    const setFont = (px: number) => {
      ctx.font = `${font.weight} ${px}px ${font.family}`;
      // Keep the DOM's tracking, scaled to the drawn size (where supported).
      if ("letterSpacing" in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${font.letterSpacing * (px / Math.max(font.size, 1))}px`;
      }
    };

    // Fit the word to the box width, then centre its glyph bounds vertically.
    setFont(100);
    const probe = ctx.measureText(label);
    // Edge to edge: the word always spans the full content width.
    const fontSize = (100 * text.width) / Math.max(probe.width, 1);
    setFont(fontSize);
    const metrics = ctx.measureText(label);
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    const baseline = padY + (text.height - (ascent + descent)) / 2 + ascent;
    ctx.fillText(label, padX, baseline);
    this.material.uniforms.uMirror.value = baseline / rect.height;

    this.textTexture?.dispose();
    this.textTexture = new CanvasTexture(canvas);
    this.textTexture.minFilter = LinearFilter;
    this.textTexture.magFilter = LinearFilter;
    this.textTexture.generateMipmaps = false;
    this.material.uniforms.uText.value = this.textTexture;
  }

  /** Pointer position in footer CSS px, or null when it leaves. */
  setPointer(x: number | null, y = 0) {
    if (x === null) {
      this.pointer.inside = false;
      return;
    }
    const now = performance.now();
    if (!this.pointer.inside) {
      this.pointer.lastX = x;
      this.pointer.lastY = y;
      this.pointer.lastTime = now;
    }
    const dt = Math.max(now - this.pointer.lastTime, 8);
    // Velocity in px per ms, y flipped into texture space.
    const vx = (x - this.pointer.lastX) / dt;
    const vy = -(y - this.pointer.lastY) / dt;
    this.velocity.set(lerp(this.velocity.x, Math.max(-4, Math.min(4, vx)), 0.55), lerp(this.velocity.y, Math.max(-4, Math.min(4, vy)), 0.55));
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.lastX = x;
    this.pointer.lastY = y;
    this.pointer.lastTime = now;
    this.pointer.inside = true;
  }

  setReveal(value: number) {
    this.reveal = value;
  }

  render(time: number) {
    const { width, height } = this.size;
    const uniforms = this.material.uniforms;

    // Velocity decays when the pointer rests, so the fluid settles.
    this.velocity.multiplyScalar(0.9);
    this.pointer.hover = lerp(this.pointer.hover, this.pointer.inside ? 1 : 0, 0.05);

    if (!this.reduced) {
      this.flowMaterial.uniforms.uMouse.value.set(this.pointer.x / width, 1 - this.pointer.y / height);
      this.flowMaterial.uniforms.uPrev.value = this.flowRead.texture;
      this.renderer.setRenderTarget(this.flowWrite);
      this.renderer.render(this.flowScene, this.camera);
      this.renderer.setRenderTarget(null);
      [this.flowRead, this.flowWrite] = [this.flowWrite, this.flowRead];
      uniforms.uFlow.value = this.flowRead.texture;
    }

    uniforms.uTime.value = this.reduced ? 8 : time;
    uniforms.uPointer.value.set(this.pointer.x, this.pointer.y);
    uniforms.uHover.value = this.pointer.hover;
    uniforms.uReveal.value = this.reduced ? 1 : lerp(uniforms.uReveal.value, this.reveal, 0.08);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.flowRead.dispose();
    this.flowWrite.dispose();
    this.textTexture?.dispose();
    this.flowMaterial.dispose();
    this.material.dispose();
    this.quad.dispose();
    this.renderer.dispose();
  }
}
