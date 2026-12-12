'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Renderer, Program, Mesh, Triangle, Plane, Texture, RenderTarget } from 'ogl';
import { GalleryCaptionMotion } from './GalleryCaptionMotion';

import './FlexCarousel.css';

type BendPreset = 'liquid' | 'ribbon' | 'vortex' | 'arch';
type CurlMode = 'twist' | 'rise' | 'fall';
type CarouselIntro = 'rise' | 'bloom' | 'spin' | 'deal' | 'none';
type CardFit = 'natural' | 'portrait' | 'square' | 'landscape';

export interface FlexCarouselItem {
  src: string;
  width?: number;
  height?: number;
  alt?: string;
  title?: string;
  subtitle?: string;
}

interface PresetValues {
  lensWidth: number;
  lensHeight: number;
  tilt: number;
  roundness: number;
  bend: number;
  reach: number;
  curl: CurlMode;
  dispersion: number;
  liquid: number;
  followCursor: boolean;
}

export interface FlexCarouselProps extends Partial<PresetValues> {
  ariaLabel?: string;
  onUnavailable?: () => void;
  items?: FlexCarouselItem[];
  preset?: BendPreset;
  intro?: CarouselIntro;
  cardHeight?: number;
  gap?: number;
  radius?: number;
  fit?: CardFit;
  squeeze?: number;
  autoplay?: boolean;
  interval?: number;
  captions?: boolean;
  captureWheel?: boolean;
  axis?: 'x' | 'y';
  onChange?: (index: number, item: FlexCarouselItem) => void;
  className?: string;
  style?: CSSProperties;
}

interface Settings extends PresetValues {
  intro: CarouselIntro;
  cardHeight: number;
  gap: number;
  radius: number;
  fit: CardFit;
  squeeze: number;
  autoplay: boolean;
  interval: number;
  captureWheel: boolean;
  axis: 'x' | 'y';
}

interface Slot {
  item: FlexCarouselItem;
  index: number;
  texture: Texture;
  aspect: number;
  loaded: boolean;
  failed: boolean;
  ready: number;
  color: number[];
  image: number[];
  dispose: () => void;
}

interface Metrics {
  heights: number[];
  widths: number[];
  lengths: number[];
  centers: number[];
  gap: number;
  loop: number;
  vertical: boolean;
}

interface Instance {
  index: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface CardEffect {
  alpha: number;
  x: number;
  y: number;
  scale: number;
}

interface IntroEffects {
  sceneAlpha: number;
  strength: number;
  card: ((rel: number) => CardEffect) | null;
}

interface Draw {
  i: number;
  rel: number;
  x: number;
  y: number;
  cw: number;
  ch: number;
  alpha: number;
}

interface Engine {
  wake: () => void;
  setItems: (items: FlexCarouselItem[]) => void;
}

const photo = (id: string) => `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=max`;

const DEFAULT_ITEMS: FlexCarouselItem[] = [
  {
    src: photo('photo-1737071371043-761e02b1ef95'),
    alt: 'An iridescent chrome sculpture of a head',
    title: 'Iridescence'
  },
  {
    src: photo('photo-1693645325828-62cd35c8da8f'),
    alt: 'A person in dark clothes standing in front of a white backdrop',
    title: 'White Room'
  },
  { src: photo('photo-1739056238917-d89cd05c48d5'), alt: 'A twisted chrome form on black', title: 'Liquid Metal' },
  { src: photo('photo-1747191092806-c7da11881986'), alt: 'A clay bust shown in profile', title: 'Clay Study' },
  { src: photo('photo-1605034313761-73ea4a0cfbf3'), alt: 'Black and white low top sneakers', title: 'Low Tops' },
  { src: photo('photo-1495462911434-be47104d70fa'), alt: 'A woman in a wide black hat', title: 'Brim' },
  {
    src: photo('photo-1786835568925-20cd20007ed0'),
    alt: 'Three swirling shapes in white, gold and silver on grey',
    title: 'Three Forms'
  },
  { src: photo('photo-1770249196550-ff6c641165cb'), alt: 'A chrome humanoid sculpture', title: 'Automaton' },
  {
    src: photo('photo-1787181875088-087d612262a7'),
    alt: 'A black textured sculpture with an opening at its center',
    title: 'Obsidian'
  },
  {
    src: photo('photo-1770062422885-2dfcbe8fb65b'),
    alt: 'A woman in a white shirt crouching on a dark set',
    title: 'Poise'
  },
  { src: photo('photo-1726910133626-9b573eca70ff'), alt: 'Black curved shapes stacked like a fan', title: 'Fins' },
  { src: photo('photo-1604854574958-59047362c165'), alt: 'A white plaster bust on a black table', title: 'Plaster' }
];

const BEND_PRESETS: Record<BendPreset, PresetValues> = {
  liquid: {
    lensWidth: 0.74,
    lensHeight: 1.18,
    tilt: 62,
    roundness: 1,
    bend: 0.34,
    reach: 0.38,
    curl: 'twist',
    dispersion: 0.45,
    liquid: 0,
    followCursor: false
  },
  ribbon: {
    lensWidth: 0.8,
    lensHeight: 0.8,
    tilt: 0,
    roundness: 1,
    bend: 0.34,
    reach: 0.34,
    curl: 'twist',
    dispersion: 0.4,
    liquid: 0,
    followCursor: false
  },
  vortex: {
    lensWidth: 0.7,
    lensHeight: 0.95,
    tilt: 30,
    roundness: 1,
    bend: 0.46,
    reach: 0.3,
    curl: 'twist',
    dispersion: 0.5,
    liquid: 0,
    followCursor: false
  },
  arch: {
    lensWidth: 0.8,
    lensHeight: 0.8,
    tilt: 0,
    roundness: 1,
    bend: 0.3,
    reach: 0.36,
    curl: 'rise',
    dispersion: 0.4,
    liquid: 0,
    followCursor: false
  }
};

const FIT_ASPECT: Record<string, number> = { portrait: 0.75, square: 1, landscape: 4 / 3 };
const TAPS = 12;
const PIXEL_BUDGET = 4.5e6;
const MIN_TOUCH_SWIPE = 24;
const INTRO_DURATION: Record<string, number> = { rise: 2.1, bloom: 1.6, spin: 2.2, deal: 1.5, fade: 0.35 };

const wrap = (value: number, size: number) => ((((value + size / 2) % size) + size) % size) - size / 2;
const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
const easeOut = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);
const easeOutQuint = (value: number) => 1 - Math.pow(1 - clamp01(value), 5);
const easeInOut = (value: number) => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const cardVertex = `#version 300 es
in vec3 position;
in vec2 uv;
uniform vec4 uRect;
uniform vec2 uResolution;
out vec2 vUv;
out vec2 vLocal;
void main() {
  vUv = uv;
  vLocal = vec2(position.x, -position.y) * uRect.zw;
  vec2 px = uRect.xy + vLocal;
  gl_Position = vec4(px.x / uResolution.x * 2.0 - 1.0, 1.0 - px.y / uResolution.y * 2.0, 0.0, 1.0);
}
`;

const cardFragment = `#version 300 es
precision highp float;
uniform sampler2D tMap;
uniform vec2 uSize;
uniform vec2 uImage;
uniform float uRadius;
uniform float uAlpha;
uniform float uReady;
uniform vec2 uShift;
uniform float uTextureZoom;
uniform float uDpr;
uniform vec3 uPlaceholder;
in vec2 vUv;
in vec2 vLocal;
out vec4 fragColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float sd = roundedBox(vLocal, uSize * 0.5, min(uRadius, min(uSize.x, uSize.y) * 0.5));
  float mask = clamp(0.5 - sd * uDpr, 0.0, 1.0);
  vec2 local = vLocal / uSize + 0.5;
  float cardAspect = uSize.x / uSize.y;
  float imageAspect = uImage.x / max(uImage.y, 1.0);
  vec2 scale = imageAspect > cardAspect ? vec2(cardAspect / imageAspect, 1.0) : vec2(1.0, imageAspect / cardAspect);
  scale /= uTextureZoom;
  vec2 uv = vec2(local.x, 1.0 - local.y);
  uv = (uv - 0.5) * scale + 0.5;
  uv += uShift * (1.0 - scale) * 0.5;
  vec3 image = texture(tMap, uv).rgb;
  vec3 color = mix(uPlaceholder, image, uReady);
  float alpha = mask * uAlpha;
  fragColor = vec4(color * alpha, alpha);
}
`;

const lensVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const lensFragment = `#version 300 es
precision highp float;
uniform sampler2D tScene;
uniform vec2 uResolution;
uniform float uDpr;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform vec2 uTrackAxis;
uniform float uAngle;
uniform float uExponent;
uniform float uInner;
uniform float uOuter;
uniform float uFlow;
uniform float uCurl;
uniform float uDispersion;
uniform float uStrength;
uniform vec3 uReadingBand;
uniform float uSceneAlpha;
out vec4 fragColor;

vec4 sampleScene(vec2 uv, vec2 gx, vec2 gy) {
  // The render target clamps to its edge, so fade out samples beyond the scene.
  vec2 edgePixels = min(uv, 1.0 - uv) * uResolution * uDpr;
  vec2 coverage = clamp(edgePixels + 0.5, 0.0, 1.0);
  return textureGrad(tScene, uv, gx, gy) * (coverage.x * coverage.y);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 uv = frag / uResolution;
  vec2 rel = frag - vec2(uCenter.x, uResolution.y - uCenter.y);
  // Apply the same lens in track coordinates while leaving the source cards upright.
  vec2 across = vec2(-uTrackAxis.y, uTrackAxis.x);
  vec2 axial = vec2(dot(rel, uTrackAxis), dot(rel, across));
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 local = vec2(ca * axial.x + sa * axial.y, -sa * axial.x + ca * axial.y);
  vec2 k = max(abs(local) / uHalf, vec2(1e-5));
  float nd = pow(pow(k.x, uExponent) + pow(k.y, uExponent), 1.0 / uExponent);
  vec2 grad = pow(k, vec2(uExponent - 1.0)) * sign(local) / uHalf * pow(nd, 1.0 - uExponent);
  float glen = max(length(grad), 1e-6);
  float edge = (nd - 1.0) / glen;
  vec2 outward = grad / glen;
  vec2 normal = vec2(ca * outward.x - sa * outward.y, sa * outward.x + ca * outward.y);
  vec2 along = vec2(-normal.y, normal.x);

  float t = clamp((edge + uInner) / (uInner + uOuter), 0.0, 1.0);
  float ramp = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  float slope = 16.0 * t * t * (1.0 - t) * (1.0 - t);
  float reachX = axial.x / (dot(uResolution, abs(uTrackAxis)) * 0.5);
  float side = smoothstep(0.02, 0.3, abs(reachX)) * (uCurl == 0.0 ? sign(reachX) : uCurl);
  // Keep the centered screenshot and the space immediately around it readable.
  float distanceFromBand = abs(dot(frag, uTrackAxis) - uReadingBand.x) - uReadingBand.y;
  float strength = uStrength * mix(1.0, smoothstep(2.0, max(3.0, uInner), distanceFromBand), uReadingBand.z);
  float lift = ramp * side * uFlow * strength;
  vec2 swirl = along * along.y * side * slope * uFlow * strength * 0.35;
  vec2 drift = -uTrackAxis * swirl.x - across * (lift + swirl.y);
  vec2 shifted = uv + drift / uResolution;

  vec2 texels = uResolution * uDpr;
  vec2 gx = dFdx(shifted);
  vec2 gy = dFdy(shifted);
  gx *= min(1.0, 3.0 / max(length(gx * texels), 1e-4));
  gy *= min(1.0, 3.0 / max(length(gy * texels), 1e-4));

  vec4 color = sampleScene(shifted, gx, gy);
  vec2 spread = across * (side * slope * uFlow * strength) / uResolution * uDispersion;
  float spreadPx = length(spread * texels);
  if (color.a > 0.002 && spreadPx > 0.25) {
    vec3 base = color.rgb / color.a;
    vec3 sumColor = vec3(0.0);
    vec3 sumWeight = vec3(0.0);
    for (int i = 0; i < ${TAPS}; i++) {
      float s = (float(i) + 0.5) / float(${TAPS});
      vec4 c = sampleScene(shifted + spread * (s - 0.5), gx, gy);
      vec3 w = max(1.0 - abs(vec3(s) - vec3(0.15, 0.5, 0.85)) * 2.6, 0.0) * c.a;
      sumColor += c.rgb * (w / max(c.a, 0.002));
      sumWeight += w;
    }
    vec3 split = mix(base, sumColor / max(sumWeight, vec3(1e-4)), clamp(sumWeight * 2.0, 0.0, 1.0));
    color.rgb = mix(color.rgb, clamp(split, 0.0, 1.0) * color.a, smoothstep(0.25, 1.5, spreadPx));
  }

  fragColor = color * uSceneAlpha;
}
`;

const FlexCarousel = ({
  items = DEFAULT_ITEMS,
  ariaLabel = 'Image carousel',
  onUnavailable,
  preset = 'liquid',
  intro = 'rise',
  cardHeight = 0.5,
  gap = 12,
  radius = 0,
  fit = 'natural',
  lensWidth,
  lensHeight,
  tilt,
  roundness,
  bend,
  reach,
  curl,
  dispersion,
  liquid,
  followCursor,
  squeeze = 0.2,
  autoplay = false,
  interval = 4,
  captions = true,
  captureWheel = true,
  axis = 'x',
  onChange,
  className = '',
  style
}: FlexCarouselProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<Settings | null>(null);
  const itemsRef = useRef<FlexCarouselItem[]>(items);
  const engineRef = useRef<Engine | null>(null);
  const onChangeRef = useRef(onChange);
  const unavailableRef = useRef(onUnavailable);
  const [active, setActive] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const base = BEND_PRESETS[preset] || BEND_PRESETS.liquid;
  const pick = <K extends keyof PresetValues>(value: PresetValues[K] | undefined, key: K): PresetValues[K] =>
    value === undefined || value === null ? base[key] : value;

  const list = items && items.length ? items : DEFAULT_ITEMS;
  const itemsKey = list.map(item => item.src).join('|');

  useEffect(() => {
    itemsRef.current = list;
    onChangeRef.current = onChange;
    unavailableRef.current = onUnavailable;
    settingsRef.current = {
      intro,
      cardHeight,
      gap,
      radius,
      fit,
      lensWidth: pick(lensWidth, 'lensWidth'),
      lensHeight: pick(lensHeight, 'lensHeight'),
      tilt: pick(tilt, 'tilt'),
      roundness: pick(roundness, 'roundness'),
      bend: pick(bend, 'bend'),
      reach: pick(reach, 'reach'),
      curl: pick(curl, 'curl'),
      dispersion: pick(dispersion, 'dispersion'),
      liquid: pick(liquid, 'liquid'),
      followCursor: pick(followCursor, 'followCursor'),
      squeeze,
      autoplay,
      interval,
      captureWheel,
      axis
    };
    engineRef.current?.wake();
  });

  useEffect(() => {
    engineRef.current?.setItems(itemsRef.current);
  }, [itemsKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer: Renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        // The tab sweep samples the last presented carousel frame.
        preserveDrawingBuffer: true,
        depth: false
      });
    } catch {
      unavailableRef.current?.();
      return undefined;
    }
    const gl = renderer.gl;
    if (!renderer.isWebgl2) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      unavailableRef.current?.();
      return undefined;
    }
    gl.clearColor(0, 0, 0, 0);
    const canvas = gl.canvas;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.prepend(canvas);
    const onContextLost = () => unavailableRef.current?.();
    canvas.addEventListener('webglcontextlost', onContextLost);

    const cardProgram = new Program(gl, {
      vertex: cardVertex,
      fragment: cardFragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tMap: { value: new Texture(gl) },
        uRect: { value: [0, 0, 1, 1] },
        uResolution: { value: [1, 1] },
        uSize: { value: [1, 1] },
        uImage: { value: [1, 1] },
        uRadius: { value: 16 },
        uAlpha: { value: 1 },
        uReady: { value: 0 },
        uShift: { value: [0, 0] },
        uTextureZoom: { value: 1.08 },
        uDpr: { value: 1 },
        uPlaceholder: { value: [0.5, 0.5, 0.5] }
      }
    });
    cardProgram.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const cardMesh = new Mesh(gl, { geometry: new Plane(gl), program: cardProgram });

    const target = new RenderTarget(gl, {
      width: 2,
      height: 2,
      depth: false,
      minFilter: gl.LINEAR_MIPMAP_LINEAR,
      magFilter: gl.LINEAR
    });

    const lensUniforms = {
      tScene: { value: target.texture },
      uResolution: { value: [1, 1] },
      uDpr: { value: 1 },
      uCenter: { value: [0, 0] },
      uHalf: { value: [1, 1] },
      uTrackAxis: { value: [1, 0] },
      uAngle: { value: 0 },
      uExponent: { value: 2 },
      uInner: { value: 60 },
      uOuter: { value: 80 },
      uFlow: { value: 0 },
      uCurl: { value: 0 },
      uDispersion: { value: 0 },
      uStrength: { value: 0 },
      uReadingBand: { value: [0, 0, 0] },
      uSceneAlpha: { value: 0 }
    };
    const lensMesh = new Mesh(gl, {
      geometry: new Triangle(gl),
      program: new Program(gl, {
        vertex: lensVertex,
        fragment: lensFragment,
        uniforms: lensUniforms,
        depthTest: false,
        depthWrite: false
      })
    });

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const anisotropy = renderer.getExtension('EXT_texture_filter_anisotropic') ? 8 : 0;

    let slots: Slot[] = [];
    let width = 1;
    let height = 1;
    let pos = 0;
    let vel = 0;
    let goal = 0;
    let mode = 'spring';
    let wheelAt = 0;
    let raf = 0;
    let last = performance.now();
    let visible = true;
    let alive = true;
    let dirty = true;
    let activeIndex = -1;
    let interactedAt = -Infinity;
    let autoplayAt = performance.now();
    let hasFocus = false;
    let deform = 0;
    let deformVel = 0;
    let layout: Metrics | null = null;
    let resnap = false;
    let energy = 0;
    let lastPos = 0;
    let clickReady = false;
    const focus = { index: -1, pending: -1, amount: 0, velocity: 0, target: 0 };
    const lens = { x: 0, y: 0, vx: 0, vy: 0, ready: false };
    const pointer = {
      x: 0,
      y: 0,
      over: false,
      down: false,
      id: -1,
      startX: 0,
      startY: 0,
      startPos: 0,
      dragging: false,
      touch: false,
      samples: [] as { position: number; t: number }[]
    };
    const introState = { kind: 'none', t: 0, speed: 1, running: false, done: false, readyAt: 0 };
    let instances: Instance[] = [];

    const loadSlot = (item: FlexCarouselItem, index: number): Slot => {
      const texture = new Texture(gl, {
        generateMipmaps: true,
        minFilter: gl.LINEAR_MIPMAP_LINEAR,
        magFilter: gl.LINEAR,
        anisotropy
      });
      const aspect = item.width && item.height ? item.width / item.height : undefined;
      const slot: Slot = {
        item,
        index,
        texture,
        aspect: aspect ?? 0.8,
        loaded: false,
        failed: false,
        ready: 0,
        color: [0.5, 0.5, 0.5],
        image: [1, 1],
        dispose: () => {}
      };
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.decoding = 'async';
      image.onload = () => {
        if (!alive || !slots.includes(slot)) return;
        texture.image = image;
        texture.update();
        slot.image = [image.naturalWidth || 1, image.naturalHeight || 1];
        if (aspect === undefined) slot.aspect = slot.image[0] / slot.image[1];
        // A visible placeholder keeps its color while the image fades over it.
        if (!introState.running && !introState.done) {
          try {
            const probe = document.createElement('canvas');
            probe.width = 8;
            probe.height = 8;
            const ctx = probe.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(image, 0, 0, 8, 8);
              const data = ctx.getImageData(0, 0, 8, 8).data;
              const avg = [0, 0, 0];
              for (let i = 0; i < data.length; i += 4) {
                avg[0] += data[i];
                avg[1] += data[i + 1];
                avg[2] += data[i + 2];
              }
              slot.color = avg.map(v => v / 64 / 255);
            }
          } catch {
            // Keep the default color when the image cannot be sampled.
          }
        }
        slot.loaded = true;
        dirty = true;
        start();
      };
      image.onerror = () => {
        if (!alive) return;
        slot.failed = true;
        dirty = true;
        start();
      };
      image.src = item.src;
      slot.dispose = () => {
        image.onload = null;
        image.onerror = null;
        gl.deleteTexture(texture.texture);
      };
      return slot;
    };

    const setItems = (next: FlexCarouselItem[]) => {
      slots.forEach(slot => slot.dispose());
      slots = next.map(loadSlot);
      activeIndex = -1;
      pos = 0;
      goal = 0;
      vel = 0;
      layout = null;
      resnap = true;
      Object.assign(focus, { index: -1, pending: -1, amount: 0, velocity: 0, target: 0 });
      container.removeAttribute('data-focused');
      setActive(0);
      setRevealed(false);
      introState.running = false;
      introState.done = false;
      introState.readyAt = performance.now();
      dirty = true;
      start();
    };

    const metrics = (s: Settings): Metrics => {
      const fixed = FIT_ASPECT[s.fit];
      const aspects = slots.map(slot => fixed || slot.aspect);
      const maximumAspect = Math.max(1, ...aspects);
      const vertical = s.axis === 'y';
      const cardH = vertical
        ? Math.max(1, s.cardHeight * height)
        : Math.max(24, Math.min(s.cardHeight * height, (width - 20) / maximumAspect));
      const heights = aspects.map(aspect => vertical ? Math.min(cardH, width / aspect) : cardH);
      const widths = aspects.map((aspect, index) => aspect * heights[index]);
      const lengths = vertical ? heights : widths;
      const centers: number[] = [];
      let cursor = 0;
      for (const length of lengths) {
        centers.push(cursor + length / 2);
        cursor += length + s.gap;
      }
      return { heights, widths, lengths, centers, gap: s.gap, loop: Math.max(cursor, 1), vertical };
    };

    const nearest = (m: Metrics, at: number) => {
      let best = 0;
      let bestDist = Infinity;
      for (let i = 0; i < m.centers.length; i++) {
        const dist = Math.abs(wrap(m.centers[i] - at, m.loop));
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      }
      return best;
    };

    const snapPoint = (m: Metrics, at: number) => {
      const i = nearest(m, at);
      return at + wrap(m.centers[i] - at, m.loop);
    };

    const remap = (from: Metrics, to: Metrics, at: number) => {
      const i = nearest(from, at);
      const offset = wrap(at - from.centers[i], from.loop);
      const cycles = Math.round((at - offset - from.centers[i]) / from.loop);
      return cycles * to.loop + to.centers[i] + offset * (to.lengths[i] / from.lengths[i]);
    };

    const step = (m: Metrics, delta: number) => {
      let at = snapPoint(m, goal);
      let index = nearest(m, at);
      const n = m.centers.length;
      for (let k = 0; k < Math.abs(delta); k++) {
        const next = (index + (delta > 0 ? 1 : n - 1)) % n;
        const distance =
          delta > 0
            ? m.lengths[index] / 2 + m.gap + m.lengths[next] / 2
            : -(m.lengths[next] / 2 + m.gap + m.lengths[index] / 2);
        at += distance;
        index = next;
      }
      goal = at;
      mode = 'spring';
      dirty = true;
      start();
    };

    const goTo = (m: Metrics, index: number) => {
      const i = ((index % m.centers.length) + m.centers.length) % m.centers.length;
      goal = goal + wrap(m.centers[i] - goal, m.loop);
      mode = 'spring';
      dirty = true;
      start();
    };

    const accelerateIntro = () => {
      if (introState.running) introState.speed = 2;
    };

    const openFocus = (index: number) => {
      focus.index = index;
      focus.pending = -1;
      focus.target = 1;
      container.setAttribute('data-focused', '');
      dirty = true;
      start();
    };

    const closeFocus = () => {
      focus.pending = -1;
      if (!focus.target) return false;
      focus.target = 0;
      container.removeAttribute('data-focused');
      dirty = true;
      start();
      return true;
    };

    const introEffects = (span: number, crossSpan: number, vertical: boolean) => {
      const t = introState.running ? introState.t : introState.done ? 1 : 0;
      const e: IntroEffects = { sceneAlpha: 1, strength: 1, card: null };
      if (!introState.done && !introState.running) {
        e.sceneAlpha = 0;
        e.strength = 0;
        return e;
      }
      if (t >= 1) return e;
      const kind = introState.kind;
      if (kind === 'rise') {
        e.strength = easeInOut((t - 0.3) / 0.65);
        e.card = rel => {
          const delay = Math.min(Math.abs(rel) / (span * 0.6), 1) * 0.34;
          const local = clamp01((t - delay) / 0.6);
          const rise = (1 - easeOutQuint(local)) * crossSpan * 0.62;
          return {
            alpha: clamp01(local * 4),
            x: vertical ? -rise : 0,
            y: vertical ? 0 : rise,
            scale: 0.5 + 0.5 * easeInOut((local - 0.18) / 0.82)
          };
        };
      } else if (kind === 'bloom') {
        e.strength = easeInOut((t - 0.2) / 0.8);
        e.card = rel => {
          const delay = Math.min(Math.abs(rel) / (span * 0.6), 1) * 0.25;
          const local = easeOut((t - delay) / 0.55);
          return { alpha: local, x: 0, y: 0, scale: 0.92 + 0.08 * local };
        };
      } else if (kind === 'spin') {
        e.sceneAlpha = easeOut(t / 0.25);
        e.strength = easeOut((t - 0.55) / 0.45);
      } else if (kind === 'deal') {
        e.strength = easeOut((t - 0.45) / 0.5);
        e.card = rel => {
          const spread = Math.min(Math.abs(rel) / (span * 0.6), 1) * 0.3;
          const local = easeOut((t - 0.12 - spread) / 0.5);
          const offset = -rel * (1 - local);
          return { alpha: easeOut((t - spread) / 0.12), x: vertical ? 0 : offset, y: vertical ? offset : 0, scale: 1 };
        };
      } else {
        e.sceneAlpha = easeOut(t);
        e.strength = easeOut(t);
      }
      return e;
    };

    const beginIntro = (s: Settings, m: Metrics) => {
      const kind = reducedMotion && s.intro !== 'none' ? 'fade' : s.intro;
      introState.kind = INTRO_DURATION[kind] ? kind : 'none';
      introState.running = introState.kind !== 'none';
      introState.done = !introState.running;
      introState.t = 0;
      introState.speed = 1;
      if (introState.done) {
        for (const slot of slots) {
          if (slot.loaded) slot.ready = 1;
        }
        setRevealed(true);
      }
      if (introState.kind === 'spin') {
        const distance = m.loop * 1.6 + (m.vertical ? height : width);
        pos = goal + distance;
        vel = -distance * 3;
        mode = 'spring';
      }
    };

    let resizePending = false;
    const applyResize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
      renderer.setSize(width, height);
      target.setSize(Math.max(2, Math.round(width * renderer.dpr)), Math.max(2, Math.round(height * renderer.dpr)));
      lensUniforms.tScene.value = target.texture;
      dirty = true;
    };

    const resize = () => {
      resizePending = true;
      start();
    };

    const frame = (now: number) => {
      raf = 0;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      if (!alive) return;
      const s = settingsRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!s || !slots.length) {
        if (visible && !raf) raf = requestAnimationFrame(frame);
        return;
      }

      const m = metrics(s);
      const n = slots.length;
      const vertical = s.axis === 'y';
      const span = vertical ? height : width;
      const crossSpan = vertical ? width : height;
      let animating = false;

      if (resnap) {
        goal = snapPoint(m, goal);
        pos = goal;
        lastPos = pos;
        vel = 0;
        resnap = false;
      } else if (layout && (layout.loop !== m.loop || layout.vertical !== m.vertical)) {
        pos = remap(layout, m, pos);
        goal = remap(layout, m, goal);
        lastPos = pos;
        pointer.startPos = pos + (vertical ? pointer.y - pointer.startY : pointer.x - pointer.startX);
        animating = true;
      }
      layout = m;

      if (!introState.running && !introState.done) {
        const allSettled = slots.every(slot => slot.loaded || slot.failed);
        const centerReady = s.intro === 'none' && slots[nearest(m, goal)].loaded;
        if (centerReady || allSettled || now - introState.readyAt > 3500) {
          goal = snapPoint(m, goal);
          pos = goal;
          beginIntro(s, m);
        }
      }
      if (introState.running) {
        introState.t = Math.min(1, introState.t + dt * introState.speed / (INTRO_DURATION[introState.kind] || 1));
        if (introState.t >= 1) {
          introState.running = false;
          introState.done = true;
          setRevealed(true);
        }
        animating = true;
      }

      if (mode === 'wheel' && now - wheelAt > 150) {
        goal = snapPoint(m, goal);
        mode = 'spring';
      }
      if (!pointer.dragging) {
        const spinning = introState.running && introState.kind === 'spin';
        const stiffness = spinning ? 9 : mode === 'wheel' ? 80 : 55;
        const damping = 2 * Math.sqrt(stiffness);
        const steps = Math.ceil(dt / (1 / 240));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const acc = stiffness * (goal - pos) - damping * vel;
          vel += acc * h;
          pos += vel * h;
        }
        if (Math.abs(goal - pos) < 0.05 && Math.abs(vel) < 0.5) {
          pos = goal;
          vel = 0;
        } else {
          animating = true;
        }
      } else {
        animating = true;
      }

      if (Math.abs(pos) > m.loop * 8) {
        const shift = Math.round(pos / m.loop) * m.loop;
        pos -= shift;
        goal -= shift;
        pointer.startPos -= shift;
      }

      const current = nearest(m, pos);
      if (current !== activeIndex) {
        activeIndex = current;
        setActive(current);
        onChangeRef.current?.(current, itemsRef.current[current]);
      }

      if (focus.pending >= 0 && introState.done && !pointer.down && pos === goal) {
        if (focus.pending === current) openFocus(current);
        else focus.pending = -1;
      }

      if (
        s.autoplay &&
        !reducedMotion &&
        !focus.target &&
        introState.done &&
        !pointer.over &&
        !pointer.down &&
        !hasFocus &&
        mode === 'spring' &&
        Math.abs(goal - pos) < 1 &&
        now - interactedAt > 3000 &&
        now - autoplayAt > s.interval * 1000
      ) {
        autoplayAt = now;
        step(m, 1);
      }
      if (s.autoplay && !reducedMotion) animating = true;

      const travel = Math.abs(pos - lastPos) / dt;
      lastPos = pos;
      const energyTarget = reducedMotion ? 0 : Math.min(travel / 2600, 1);
      energy += (energyTarget - energy) * (1 - Math.exp(-dt / (energyTarget > energy ? 0.07 : 0.35)));
      if (energy > 0.001) animating = true;
      const liquidAmount = reducedMotion ? 0 : s.liquid;
      const push = Math.max(-1, Math.min(1, vel / 2200));
      const deformStiffness = 120;
      const deformDamping = 2 * Math.sqrt(deformStiffness) * 0.32;
      deformVel += (deformStiffness * (push - deform) - deformDamping * deformVel) * dt;
      deform += deformVel * dt;
      if (Math.abs(deform) > 0.0005 || Math.abs(deformVel) > 0.005) animating = true;

      const focusStiffness = 64;
      const focusDamping = 2 * Math.sqrt(focusStiffness);
      focus.velocity += (focusStiffness * (focus.target - focus.amount) - focusDamping * focus.velocity) * dt;
      focus.amount += focus.velocity * dt;
      if (Math.abs(focus.target - focus.amount) < 0.0005 && Math.abs(focus.velocity) < 0.001) {
        focus.amount = focus.target;
        focus.velocity = 0;
      } else {
        animating = true;
      }
      const focusAmount = clamp01(focus.amount);
      const focusWidth = m.widths[focus.index] ?? width;
      const focusHeight = m.heights[focus.index] ?? height;
      const focusScale = Math.max(1, Math.min(1.3, height * 0.84 / focusHeight, width * 0.92 / focusWidth));
      const focusLift = 1 + (focusScale - 1) * easeInOut(focusAmount);

      const effects = introEffects(span, crossSpan, vertical);

      const homeX = width / 2;
      const homeY = height / 2;
      const follow = s.followCursor && pointer.over && !pointer.dragging && !pointer.touch && !focus.target;
      const aimX = follow ? pointer.x : homeX;
      const aimY = follow ? pointer.y : homeY;
      if (!lens.ready) {
        lens.x = homeX;
        lens.y = homeY;
        lens.ready = true;
      }
      const lensK = 110;
      const lensC = 2 * Math.sqrt(lensK) * 0.8;
      lens.vx += (lensK * (aimX - lens.x) - lensC * lens.vx) * dt;
      lens.vy += (lensK * (aimY - lens.y) - lensC * lens.vy) * dt;
      lens.x += lens.vx * dt;
      lens.y += lens.vy * dt;
      if (Math.abs(aimX - lens.x) + Math.abs(aimY - lens.y) > 0.2 || Math.abs(lens.vx) + Math.abs(lens.vy) > 0.5)
        animating = true;

      let halfW = (s.lensWidth * span) / 2;
      let halfH = (s.lensHeight * span) / 2;
      const squash = Math.abs(deform) * liquidAmount;
      halfW *= 1 + squash * 0.16;
      halfH *= 1 - squash * 0.08;
      const lensDisplacement = deform * 14 * liquidAmount;

      for (let i = 0; i < n; i++) {
        const slot = slots[i];
        if (slot.loaded && slot.ready < 1) {
          slot.ready = Math.min(1, slot.ready + dt / 0.45);
          animating = true;
        }
      }

      const waiting = !introState.done;
      if (dirty || animating || pointer.dragging) {
        dirty = false;
        instances = [];
        const dpr = renderer.dpr;
        cardProgram.uniforms.uResolution.value = [width, height];
        cardProgram.uniforms.uDpr.value = dpr;
        cardProgram.uniforms.uRadius.value = s.radius;
        const shrink = 1 - clamp01(s.squeeze) * energy;
        const centerOffset = wrap(m.centers[current] - pos, m.loop);
        const centerLength = m.lengths[current];
        const neighbor = (current + (centerOffset > 0 ? n - 1 : 1)) % n;
        // Finish easing at the midpoint where the nearest card changes.
        const handoffDistance = (centerLength + m.lengths[neighbor]) / 4 + m.gap / 2;
        const readingAmount = 1 - easeInOut(Math.abs(centerOffset) / Math.max(handoffDistance, 1));
        const draws: Draw[] = [];
        for (let i = 0; i < n; i++) {
          const w = m.widths[i];
          const cardHeight = m.heights[i];
          const length = m.lengths[i];
          const baseRel = wrap(m.centers[i] - pos, m.loop);
          for (let k = -3; k <= 3; k++) {
            if (vertical && n === 1 && k !== 0) continue;
            const rel = baseRel + k * m.loop;
            if (Math.abs(rel) - length / 2 > span + 40) continue;
            const fx = effects.card ? effects.card(rel) : null;
            let scale = shrink * (fx ? fx.scale : 1);
            let alpha = fx ? fx.alpha : 1;
            if (vertical) alpha *= 1 - 0.28 * Math.min(Math.abs(rel) / length, 1);
            let drawOffset = rel;
            if (focusAmount > 0) {
              if (i === focus.index && k === 0) {
                scale *= focusLift;
              } else {
                const order = Math.min(Math.abs(rel) / span, 1) * 0.25;
                const retreat = easeInOut(focusAmount * 1.25 - order);
                drawOffset += Math.sign(rel) * retreat * span * 0.7;
                alpha *= 1 - retreat;
              }
            }
            const cw = w * scale;
            if (alpha <= 0.001 || Math.abs(drawOffset) - length * scale / 2 > span / 2 + 40) continue;
            draws.push({
              i, rel, cw, ch: cardHeight * scale, alpha,
              x: homeX + (vertical ? 0 : drawOffset) + (fx?.x ?? 0),
              y: homeY + (vertical ? drawOffset : 0) + (fx?.y ?? 0)
            });
          }
        }
        draws.sort((a, b) => Math.abs(b.rel) - Math.abs(a.rel));
        const centeredDraw = draws.findLast(draw => draw.i === current && Math.abs(draw.rel - centerOffset) < 1);
        let first = true;
        for (const draw of draws) {
          const slot = slots[draw.i];
          cardProgram.uniforms.tMap.value = slot.texture;
          cardProgram.uniforms.uRect.value = [draw.x, draw.y, draw.cw + 2, draw.ch + 2];
          cardProgram.uniforms.uSize.value = [draw.cw, draw.ch];
          cardProgram.uniforms.uImage.value = slot.image;
          cardProgram.uniforms.uAlpha.value = draw.alpha;
          cardProgram.uniforms.uReady.value = slot.ready;
          const shift = reducedMotion ? 0 : Math.max(-1, Math.min(1, draw.rel / (span * 0.75)));
          cardProgram.uniforms.uShift.value = vertical ? [0, shift] : [shift, 0];
          cardProgram.uniforms.uTextureZoom.value = draw === centeredDraw ? 1.08 - 0.08 * readingAmount : 1.08;
          cardProgram.uniforms.uPlaceholder.value = slot.color;
          renderer.render({ scene: cardMesh, target, clear: first });
          first = false;
          instances.push({
            index: draw.i,
            x0: draw.x - draw.cw / 2,
            x1: draw.x + draw.cw / 2,
            y0: draw.y - draw.ch / 2,
            y1: draw.y + draw.ch / 2
          });
        }
        if (first) {
          renderer.bindFramebuffer(target);
          gl.viewport(0, 0, target.width, target.height);
          gl.clear(gl.COLOR_BUFFER_BIT);
        }
        renderer.bindFramebuffer();
        target.texture.bind();
        gl.generateMipmap(gl.TEXTURE_2D);

        lensUniforms.uResolution.value = [width, height];
        lensUniforms.uDpr.value = dpr;
        lensUniforms.uCenter.value = vertical
          ? [lens.x, lens.y - lensDisplacement]
          : [lens.x - lensDisplacement, lens.y];
        lensUniforms.uHalf.value = [Math.max(halfW, 1), Math.max(halfH, 1)];
        lensUniforms.uTrackAxis.value = vertical ? [0, -1] : [1, 0];
        lensUniforms.uAngle.value = (s.tilt * Math.PI) / 180;
        lensUniforms.uExponent.value = 2 + Math.pow(1 - clamp01(s.roundness), 1.5) * 10;
        const spanW = Math.max(halfW, 1);
        const spanH = Math.max(halfH, 1);
        const inner = Math.max(4, s.reach * (spanW + spanH) * 0.5);
        lensUniforms.uInner.value = inner;
        lensUniforms.uOuter.value = inner * 1.6;
        lensUniforms.uFlow.value = s.bend * (spanW + spanH) * 0.45;
        lensUniforms.uCurl.value = s.curl === 'rise' ? 1 : s.curl === 'fall' ? -1 : 0;
        lensUniforms.uDispersion.value = s.dispersion * 0.12 * (1 + Math.abs(deform) * liquidAmount * 1.2);
        lensUniforms.uStrength.value = effects.strength;
        lensUniforms.uReadingBand.value = centeredDraw
          ? [vertical ? centeredDraw.y - height : centeredDraw.x,
            (vertical ? centeredDraw.ch : centeredDraw.cw) / 2, readingAmount]
          : [0, 0, 0];
        lensUniforms.uSceneAlpha.value = effects.sceneAlpha;
        renderer.render({ scene: lensMesh });
      }

      if (visible && !raf && (animating || waiting || dirty || pointer.down)) {
        raf = requestAnimationFrame(frame);
      }
    };

    const start = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const localPoint = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button > 0) return;
      clickReady = false;
      accelerateIntro();
      const [x, y] = localPoint(e);
      pointer.down = true;
      pointer.id = e.pointerId;
      pointer.touch = e.pointerType === 'touch';
      pointer.startX = x;
      pointer.startY = y;
      pointer.x = x;
      pointer.y = y;
      pointer.startPos = pos;
      pointer.dragging = false;
      pointer.samples = [{ position: settingsRef.current?.axis === 'y' ? y : x, t: performance.now() }];
      interactedAt = performance.now();
      if (Math.abs(vel) > 40) {
        goal = pos;
        vel = 0;
      }
      dirty = true;
      start();
    };

    const onPointerMove = (e: PointerEvent) => {
      const [x, y] = localPoint(e);
      pointer.x = x;
      pointer.y = y;
      pointer.over = true;
      if (pointer.down && e.pointerId === pointer.id) {
        const vertical = settingsRef.current?.axis === 'y';
        const along = vertical ? y - pointer.startY : x - pointer.startX;
        const across = vertical ? x - pointer.startX : y - pointer.startY;
        const slop = pointer.touch ? 10 : 5;
        if (!pointer.dragging) {
          if (pointer.touch && Math.abs(across) > slop && Math.abs(across) > Math.abs(along)) {
            pointer.down = false;
            return;
          }
          if (Math.abs(along) > slop) {
            closeFocus();
            pointer.dragging = true;
            if (!pointer.touch) {
              pointer.startX = x;
              pointer.startY = y;
              pointer.startPos = pos;
            }
            try {
              container.setPointerCapture(e.pointerId);
            } catch {
              pointer.dragging = true;
            }
            container.setAttribute('data-dragging', '');
          }
        }
        if (pointer.dragging) {
          pos = pointer.startPos - (vertical ? y - pointer.startY : x - pointer.startX);
          goal = pos;
          vel = 0;
          const now = performance.now();
          pointer.samples.push({ position: vertical ? y : x, t: now });
          while (pointer.samples.length > 2 && now - pointer.samples[0].t > 100) pointer.samples.shift();
        }
      }
      dirty = true;
      start();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointer.down || e.pointerId !== pointer.id) return;
      pointer.down = false;
      container.removeAttribute('data-dragging');
      const s = settingsRef.current;
      if (!s) return;
      const m = metrics(s);
      const vertical = s.axis === 'y';
      interactedAt = performance.now();
      if (pointer.dragging) {
        pointer.dragging = false;
        const travel = vertical ? pointer.startY - pointer.y : pointer.startX - pointer.x;
        const origin = snapPoint(m, pointer.startPos);
        if (m.centers.length === 1) {
          goal = origin;
          mode = 'spring';
          start();
          return;
        }
        const now = performance.now();
        const first = pointer.samples[0];
        const lastSample = pointer.samples[pointer.samples.length - 1];
        let velocity = 0;
        if (first && lastSample && lastSample.t > first.t && now - lastSample.t < 70) {
          velocity = -((lastSample.position - first.position) / (lastSample.t - first.t)) * 1000;
        }
        vel = velocity;
        const landing = snapPoint(m, pos + velocity * 0.32);
        goal = landing;
        const direction = Math.sign(travel);
        if (pointer.touch && Math.abs(travel) >= MIN_TOUCH_SWIPE && (landing - origin) * direction <= 1) {
          goal = origin;
          step(m, direction);
        } else if (Math.abs(velocity) > 400 && Math.abs(landing - pos) < 1) {
          step(m, velocity > 0 ? 1 : -1);
        }
        mode = 'spring';
        start();
        return;
      }
      clickReady = true;
    };

    const onClick = (e: MouseEvent) => {
      if (!clickReady) return;
      clickReady = false;
      const s = settingsRef.current;
      if (!s) return;
      if (closeFocus()) return;
      const m = metrics(s);
      const [x, y] = localPoint(e);
      const hit = instances.findLast(inst => x >= inst.x0 && x <= inst.x1 && y >= inst.y0 && y <= inst.y1);
      if (!hit) return;
      const rel = s.axis === 'y' ? (hit.y0 + hit.y1 - height) / 2 : (hit.x0 + hit.x1 - width) / 2;
      if (hit.index === activeIndex && Math.abs(rel) < 2 && Math.abs(goal - pos) < 2) {
        openFocus(hit.index);
        return;
      }
      focus.pending = hit.index;
      goal = snapPoint(m, pos + rel);
      mode = 'spring';
      start();
    };

    const onPointerLeave = () => {
      pointer.over = false;
      dirty = true;
      start();
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId !== pointer.id) return;
      pointer.down = false;
      clickReady = false;
      pointer.dragging = false;
      container.removeAttribute('data-dragging');
      const s = settingsRef.current;
      if (!s) return;
      goal = snapPoint(metrics(s), pos);
      mode = 'spring';
      start();
    };

    const onWheel = (e: WheelEvent) => {
      const s = settingsRef.current;
      if (!s || e.ctrlKey) return;
      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.shiftKey && Math.abs(dx) < Math.abs(dy)) {
        dx = dy;
        dy = 0;
      }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal && !s.captureWheel) return;
      e.preventDefault();
      closeFocus();
      accelerateIntro();
      interactedAt = performance.now();
      const delta = Math.max(-120, Math.min(120, (horizontal ? dx : dy) * unit));
      goal += delta * 1.25;
      mode = 'wheel';
      wheelAt = performance.now();
      start();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = settingsRef.current;
      if (!s) return;
      const m = metrics(s);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        closeFocus();
        accelerateIntro();
        interactedAt = performance.now();
        step(m, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        closeFocus();
        accelerateIntro();
        interactedAt = performance.now();
        step(m, -1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        closeFocus();
        goTo(m, 0);
      } else if (e.key === 'End') {
        e.preventDefault();
        closeFocus();
        goTo(m, slots.length - 1);
      } else if (e.key === 'Escape') {
        if (closeFocus()) e.preventDefault();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (closeFocus() || activeIndex < 0) return;
        accelerateIntro();
        focus.pending = activeIndex;
        goTo(m, activeIndex);
      }
    };

    const onFocus = () => {
      hasFocus = true;
    };
    const onBlur = () => {
      hasFocus = false;
    };
    const onVisibility = () => {
      if (!document.hidden) start();
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('pointercancel', onPointerCancel);
    container.addEventListener('click', onClick);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('keydown', onKeyDown);
    container.addEventListener('focus', onFocus);
    container.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    intersectionObserver.observe(container);

    engineRef.current = {
      wake: () => {
        dirty = true;
        start();
      },
      setItems
    };

    resize();
    setItems(itemsRef.current);

    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost);
      alive = false;
      visible = false;
      engineRef.current = null;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointercancel', onPointerCancel);
      container.removeEventListener('click', onClick);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('keydown', onKeyDown);
      container.removeEventListener('focus', onFocus);
      container.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      container.removeAttribute('data-focused');
      slots.forEach(slot => slot.dispose());
      slots = [];
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    };
  }, []);

  const current = list[active] || list[0];
  const label = current ? current.title || current.alt || `Image ${active + 1}` : '';

  return (
    <div
      ref={containerRef}
      className={`flex-carousel ${className}`.trim()}
      style={{ ...style, '--flex-carousel-half': `${Math.min(Math.max(cardHeight, 0.05), 1) * 50}%` } as CSSProperties}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      aria-busy={!revealed}
      data-axis={axis}
      tabIndex={0}
    >
      {captions && current && (
        <div className="flex-carousel__caption" aria-hidden="true" data-pending={revealed ? undefined : ''}>
          <GalleryCaptionMotion title={current.title || current.alt || ''} subtitle={current.subtitle}
            index={active} total={list.length} />
        </div>
      )}
      <div className="flex-carousel__live" aria-live="polite" aria-atomic="true">
        {`${label}, ${active + 1} of ${list.length}`}
      </div>
    </div>
  );
};

export default FlexCarousel;
