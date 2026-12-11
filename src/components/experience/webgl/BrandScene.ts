import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { buildFormation, type Formation } from "./formations";
import { auroraFragment, auroraVertex, particleFragment, particleVertex } from "./shaders";

interface BrandSceneOptions {
  reduced: boolean;
}

/** Ease used for the CPU-side snapshot — must match the vertex shader. */
function morphAmount(mix: number, random: number) {
  const m = Math.min(1, Math.max(0, (mix - random * 0.35) / 0.65));
  return m * m * (3 - 2 * m);
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The site-wide WebGL backdrop: a living aurora wash plus a particle system
 * that re-forms into a different shape on each page.
 *
 * Framework-agnostic on purpose — React only creates it, forwards route and
 * pointer changes, and ticks it from gsap.ticker.
 */
export class BrandScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(40, 1, 0.1, 60);
  private backdropScene = new Scene();
  private backdropCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  private aurora: ShaderMaterial;
  private particles: Points<BufferGeometry, ShaderMaterial>;
  private geometry: BufferGeometry;
  private randoms: Float32Array;

  private count: number;
  private reduced: boolean;
  private formation: Formation | null = null;
  private mix = 1;
  private morphStart = 0;
  private morphDuration = 2.1;

  private width = 1;
  private height = 1;
  private isDesktop = true;

  /** Normalised pointer, 0–1. Starts off-screen so touch devices never get a hole in the field. */
  private pointer = { x: -1, y: -1, tx: -1, ty: -1, active: false };
  private scroll = { y: 0, smooth: 0, velocity: 0, last: 0 };
  private rotation = { y: 0, x: 0 };
  private offset = { x: 0, tx: 0, opacity: 0, topacity: 1 };
  private maxScroll = 1;
  private inverse = new Matrix4();
  private ray = new Vector3();
  private pointerWorld = new Vector3(99, 99, 99);

  constructor(canvas: HTMLCanvasElement, { reduced }: BrandSceneOptions) {
    this.reduced = reduced;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;

    const small = window.matchMedia("(max-width: 767px)").matches;
    this.count = small ? 1300 : 2800;

    // ---- Aurora ----
    this.aurora = new ShaderMaterial({
      vertexShader: auroraVertex,
      fragmentShader: auroraFragment,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uAspect: { value: 1 },
        uPointer: { value: [0.5, 0.5] },
        uIntensity: { value: 0 },
      },
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
    });
    this.backdropScene.add(new Mesh(new PlaneGeometry(2, 2), this.aurora));

    // ---- Particles ----
    this.geometry = new BufferGeometry();
    const empty = buildFormation("dust", this.count);
    this.geometry.setAttribute("position", new BufferAttribute(empty.slice(), 3));
    this.geometry.setAttribute("aTo", new BufferAttribute(empty.slice(), 3));

    this.randoms = new Float32Array(this.count * 4);
    let seed = 42;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < this.randoms.length; i += 1) this.randoms[i] = random();
    this.geometry.setAttribute("aRandom", new BufferAttribute(this.randoms, 4));

    const material = new ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uMix: { value: 1 },
        uScatter: { value: 0 },
        uPixelRatio: { value: 1 },
        uSize: { value: small ? 2.2 : 2.6 },
        uPointer: { value: this.pointerWorld },
        uColorA: { value: new Color("#B5121B") },
        uColorB: { value: new Color("#E51B23") },
        uOpacity: { value: 0 },
      },
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    });

    this.particles = new Points(this.geometry, material);
    this.particles.frustumCulled = false;
    this.scene.add(this.particles);
    this.camera.position.set(0, 0, 8);
  }

  resize(width: number, height: number) {
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, this.width < 768 ? 1.5 : 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.aurora.uniforms.uAspect.value = this.width / this.height;
    this.particles.material.uniforms.uPixelRatio.value = dpr;
    this.isDesktop = this.width >= 1024;
    this.applyLayout();
  }

  /** Where the formation sits and how strongly it shows, per viewport. */
  private applyLayout() {
    const ambient = this.formation === "dust";
    // Right-hand side on desktop, behind the copy's open area; centred and
    // quieter on small screens where it sits under the text.
    // The ring is the widest formation, so it sits further out.
    this.offset.tx = ambient || !this.isDesktop ? 0 : this.formation === "ring" ? 2.9 : 2.35;
    this.offset.topacity = ambient ? 0.55 : this.isDesktop ? 1 : 0.5;
    if (this.reduced) {
      this.offset.x = this.offset.tx;
      this.offset.opacity = this.offset.topacity;
    }
  }

  setFormation(name: Formation, time: number) {
    if (name === this.formation) return;
    const target = buildFormation(name, this.count);
    const position = this.geometry.getAttribute("position") as BufferAttribute;
    const to = this.geometry.getAttribute("aTo") as BufferAttribute;

    if (this.formation === null || this.reduced) {
      (position.array as Float32Array).set(target);
      (to.array as Float32Array).set(target);
      this.mix = 1;
    } else {
      // Snapshot where every particle is right now, then morph from there.
      const from = position.array as Float32Array;
      const current = to.array as Float32Array;
      for (let i = 0; i < this.count; i += 1) {
        const m = morphAmount(this.mix, this.randoms[i * 4]);
        for (let axis = 0; axis < 3; axis += 1) {
          const k = i * 3 + axis;
          from[k] = lerp(from[k], current[k], m);
        }
      }
      current.set(target);
      this.mix = 0;
      this.morphStart = time;
    }

    position.needsUpdate = true;
    to.needsUpdate = true;
    this.formation = name;
    this.applyLayout();
  }

  setPointer(clientX: number, clientY: number) {
    this.pointer.tx = clientX / this.width;
    this.pointer.ty = 1 - clientY / this.height;
    if (!this.pointer.active) {
      this.pointer.x = this.pointer.tx;
      this.pointer.y = this.pointer.ty;
      this.pointer.active = true;
    }
  }

  setScroll(y: number) {
    this.scroll.y = y;
  }

  /** Scrollable distance of the current page (updated on ScrollTrigger refresh). */
  setMaxScroll(max: number) {
    this.maxScroll = Math.max(max, 1);
  }

  render(time: number) {
    const uniforms = this.particles.material.uniforms;

    // ---- Morph progress ----
    if (this.mix < 1) {
      const p = Math.min(1, (time - this.morphStart) / this.morphDuration);
      // easeInOutCubic
      this.mix = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    }

    // ---- Scroll: smoothed position + velocity ----
    const viewport = this.height;
    const delta = this.scroll.y - this.scroll.last;
    this.scroll.last = this.scroll.y;
    this.scroll.velocity = lerp(this.scroll.velocity, delta, 0.08);
    this.scroll.smooth = lerp(this.scroll.smooth, this.scroll.y, this.reduced ? 1 : 0.08);

    const heroProgress = Math.min(1, this.scroll.smooth / (viewport * 1.05));
    const pageTravel = Math.min(1, this.scroll.smooth / this.maxScroll);

    // ---- Pointer ----
    const ease = this.reduced ? 1 : 0.06;
    this.pointer.x = lerp(this.pointer.x, this.pointer.tx, ease);
    this.pointer.y = lerp(this.pointer.y, this.pointer.ty, ease);

    // ---- Layout easing ----
    this.offset.x = lerp(this.offset.x, this.offset.tx, this.reduced ? 1 : 0.035);
    this.offset.opacity = lerp(this.offset.opacity, this.offset.topacity, this.reduced ? 1 : 0.03);

    // Parallax "look" follows the pointer; rests at centre until one exists.
    const lookX = this.pointer.active ? this.pointer.x : 0.5;
    const lookY = this.pointer.active ? this.pointer.y : 0.5;

    // ---- Particles transform ----
    if (!this.reduced) {
      this.rotation.y += 0.0009 + Math.abs(this.scroll.velocity) * 0.00045;
      this.rotation.x = lerp(this.rotation.x, (lookY - 0.5) * 0.35, 0.05);
    }
    const formationDrift = this.formation === "dust" ? pageTravel * 2.4 : heroProgress * 1.6;
    this.particles.position.set(this.offset.x, formationDrift, 0);
    this.particles.rotation.set(this.rotation.x, this.rotation.y + (lookX - 0.5) * 0.4, 0);
    this.particles.updateMatrixWorld();

    // Pointer in the particles' local space, projected onto the z = 0 plane.
    const ndcX = this.pointer.x * 2 - 1;
    const ndcY = this.pointer.y * 2 - 1;
    const direction = this.ray.set(ndcX, ndcY, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const distance = -this.camera.position.z / direction.z;
    this.pointerWorld.copy(this.camera.position).addScaledVector(direction, distance);
    this.inverse.copy(this.particles.matrixWorld).invert();
    this.pointerWorld.applyMatrix4(this.inverse);

    uniforms.uTime.value = this.reduced ? 0 : time;
    uniforms.uMix.value = this.mix;
    uniforms.uScatter.value = this.formation === "dust" ? 0 : Math.pow(heroProgress, 1.4) * 0.85;
    uniforms.uOpacity.value = this.offset.opacity;

    // ---- Aurora ----
    this.aurora.uniforms.uTime.value = this.reduced ? 12 : time;
    this.aurora.uniforms.uScroll.value = pageTravel;
    this.aurora.uniforms.uPointer.value = [this.pointer.x, this.pointer.y];
    this.aurora.uniforms.uIntensity.value = lerp(this.aurora.uniforms.uIntensity.value, 1, this.reduced ? 1 : 0.02);

    this.renderer.clear();
    this.renderer.render(this.backdropScene, this.backdropCamera);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
    this.particles.material.dispose();
    this.aurora.dispose();
    this.backdropScene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    this.renderer.dispose();
  }
}
