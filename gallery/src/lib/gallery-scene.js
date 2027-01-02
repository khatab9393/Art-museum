import gsap from 'gsap';
import {
  BufferAttribute, BufferGeometry, HalfFloatType, LinearFilter, LinearSRGBColorSpace, MathUtils, Mesh,
  OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, Vector2, WebGLRenderTarget, WebGLRenderer,
} from 'three';
import { DESKTOP_MIN_PX, mod } from './dom.js';

const SLOTS = 7;
const HALF = Math.floor(SLOTS / 2);
const MAX_SHARP_TEXTURES = 12;

const slideVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Dissolves from a blurred thumbnail to the sharp image through fine grain.
const slideFragment = /* glsl */ `
  uniform sampler2D uThumb;
  uniform sampler2D uSharpMap;
  uniform float uSharp;
  uniform float uAlpha;
  uniform float uZoom;
  uniform vec2 uThumbCover;
  uniform vec2 uSharpCover;
  varying vec2 vUv;

  float grainAt(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  void main() {
    vec2 thumbUv = (vUv - 0.5) * uThumbCover / uZoom + 0.5;
    vec2 sharpUv = (vUv - 0.5) * uSharpCover / uZoom + 0.5;
    const float SOFT = 0.35;
    float grain = grainAt(vUv * 350.0);
    float t = uSharp * (1.0 + 2.0 * SOFT) - SOFT;
    float mixAmount = smoothstep(grain - SOFT, grain + SOFT, t);
    vec3 color = mix(texture2D(uThumb, thumbUv).rgb, texture2D(uSharpMap, sharpUv).rgb, mixAmount);
    gl_FragColor = vec4(mix(vec3(1.0), color, uAlpha), 1.0);
  }
`;

const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Bends the whole frame with scroll speed: the centre sinks and bows against the motion.
const screenFragment = /* glsl */ `
  uniform sampler2D uFrame;
  uniform float uVelocity;
  uniform float uSink;
  uniform float uBow;
  varying vec2 vUv;
  void main() {
    vec2 c = vUv * 2.0 - 1.0;
    vec2 sunken = c * (1.0 + uSink * (1.0 - dot(c, c)));
    vec2 uv = mix(vUv, sunken * 0.5 + 0.5, abs(uVelocity));
    float falloff = (1.0 - c.x * c.x) * (1.0 - c.y * c.y);
    uv.y += uBow * falloff * uVelocity;
    gl_FragColor = vec4(texture2D(uFrame, uv).rgb, 1.0);
  }
`;

const damp = (from, to, lambda, dt) => from + (to - from) * (1 - Math.exp(-lambda * dt));

/**
 * Endless vertical stack of full-screen images.
 * `drive` holds { current, target } in pixels; input handlers move `target`.
 */
export function createGalleryScene({ canvas, works, drive, pointer, onIndex }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // Images are passed through untouched, so colours match the <img> versions exactly.
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor('#fff', 1);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 10;
  const slides = new Scene();
  const screen = new Scene();
  const frame = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter });
  const plane = new PlaneGeometry(1, 1);
  const loader = new TextureLoader();

  const slots = Array.from({ length: SLOTS }, () => {
    const material = new ShaderMaterial({
      vertexShader: slideVertex,
      fragmentShader: slideFragment,
      uniforms: {
        uThumb: { value: null },
        uSharpMap: { value: null },
        uSharp: { value: 0 },
        uAlpha: { value: 0 },
        uZoom: { value: 1.2 },
        uThumbCover: { value: new Vector2(1, 1) },
        uSharpCover: { value: new Vector2(1, 1) },
      },
    });
    const mesh = new Mesh(plane, material);
    slides.add(mesh);
    return { mesh, uniforms: material.uniforms, item: -1, sharp: false, thumb: false, waited: false, zoomed: false };
  });

  const screenMaterial = new ShaderMaterial({
    vertexShader: screenVertex,
    fragmentShader: screenFragment,
    depthTest: false,
    uniforms: { uFrame: { value: frame.texture }, uVelocity: { value: 0 }, uSink: { value: 0.15 }, uBow: { value: 0.075 } },
  });
  const triangle = new BufferGeometry();
  triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  triangle.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const screenMesh = new Mesh(triangle, screenMaterial);
  screenMesh.frustumCulled = false;
  screen.add(screenMesh);

  const thumbs = new Map();
  const sharps = new Map();
  const loading = new Set();
  const failed = new Set();
  let disposed = false;
  let width = 0;
  let height = 0;
  let index = -1;
  let velocity = 0;
  let previous = drive.current;
  let idle = 0;
  let raf = 0;
  let lastTime = performance.now();

  const prepare = (texture) => {
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    return texture;
  };
  // Nearest neighbours of the first slide come first.
  const byDistance = works.map((_, i) => i).sort((a, b) => Math.min(a, works.length - a) - Math.min(b, works.length - b));
  const thumbTimers = byDistance.map((i, n) =>
    setTimeout(() => {
      loader.load(works[i].blur, (texture) => (disposed ? texture.dispose() : thumbs.set(i, prepare(texture))));
    }, 15 * n),
  );

  function loadSharp(i) {
    loading.add(i);
    loader.load(
      works[i].full,
      (texture) => {
        loading.delete(i);
        if (disposed) return texture.dispose();
        renderer.initTexture(prepare(texture));
        sharps.set(i, texture);
        for (const [key, old] of sharps) {
          if (sharps.size <= MAX_SHARP_TEXTURES) break;
          if (slots.some((slot) => slot.item === key)) continue;
          old.dispose();
          sharps.delete(key);
        }
      },
      undefined,
      () => {
        loading.delete(i);
        failed.add(i);
      },
    );
  }

  function setCover(target, texture, aspect) {
    if (!texture) return;
    const imageAspect = texture.image.width / texture.image.height;
    if (aspect > imageAspect) target.set(1, imageAspect / aspect);
    else target.set(aspect / imageAspect, 1);
  }

  function resize() {
    const ratio = height ? innerHeight / height : 1;
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    drive.current *= ratio;
    drive.target *= ratio;
    previous *= ratio;
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    frame.setSize(width * dpr, height * dpr);
    Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    camera.updateProjectionMatrix();
    idle = 0;
  }

  const tween = (uniform, from, to, duration, ease = 'power1.out') =>
    gsap.fromTo(uniform, { value: from }, { value: to, duration, ease, overwrite: true });

  function updateSlot(slot, position, aspect, speed) {
    const { uniforms } = slot;
    const item = mod(position, works.length);
    slot.mesh.position.y = drive.current - position * height;
    slot.mesh.scale.set(width, height, 1);
    let busy = false;
    if (slot.item !== item) {
      busy = true;
      Object.assign(slot, { item, sharp: false, thumb: false, waited: false, zoomed: false });
      gsap.killTweensOf([uniforms.uAlpha, uniforms.uSharp, uniforms.uZoom]);
      uniforms.uSharp.value = 0;
      uniforms.uAlpha.value = 0;
      uniforms.uZoom.value = 1.2;
    }
    const onScreen = Math.abs(slot.mesh.position.y) < height;
    if (onScreen && slot.sharp && !slot.zoomed) {
      busy = slot.zoomed = true;
      tween(uniforms.uZoom, uniforms.uZoom.value, 1, 0.8, 'power2.out');
    }
    if (!slot.thumb) {
      busy = true;
      const texture = thumbs.get(item);
      if (texture) {
        uniforms.uThumb.value = texture;
        if (slot.waited) tween(uniforms.uAlpha, 0, 1, 0.3);
        else uniforms.uAlpha.value = 1;
        slot.thumb = true;
      } else slot.waited = true;
    }
    if (!slot.sharp && !failed.has(item)) {
      busy = true;
      const texture = sharps.get(item);
      if (texture) {
        sharps.delete(item);
        sharps.set(item, texture);
        uniforms.uSharpMap.value = texture;
        if (slot.thumb) tween(uniforms.uSharp, 0, 1, 0.8);
        else {
          uniforms.uSharp.value = 1;
          slot.thumb = true;
          tween(uniforms.uAlpha, 0, 1, 0.4);
        }
        slot.sharp = true;
      } else if (Math.abs(speed) < 2 * height && !loading.has(item)) loadSharp(item);
    }
    setCover(uniforms.uThumbCover.value, uniforms.uThumb.value, aspect);
    setCover(uniforms.uSharpCover.value, uniforms.uSharpMap.value, aspect);
    return busy;
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    drive.current = damp(drive.current, drive.target, 7, dt);
    const speed = (drive.current - previous) / Math.max(dt, 1e-4);
    previous = drive.current;
    velocity = damp(velocity, MathUtils.clamp(speed / 3500, -1, 1), 5, dt);
    const small = width < DESKTOP_MIN_PX;
    screenMaterial.uniforms.uVelocity.value = velocity;
    screenMaterial.uniforms.uSink.value = small ? 0.12 : 0.15;
    screenMaterial.uniforms.uBow.value = small ? 0.06 : 0.075;

    let busy = Math.abs(drive.target - drive.current) > 0.05 || Math.abs(velocity) > 5e-4 || loading.size > 0;
    const center = Math.round(drive.current / height);
    for (let n = 0; n < SLOTS; n++) {
      const position = center + n - HALF;
      busy = updateSlot(slots[mod(position, SLOTS)], position, width / height, speed) || busy;
    }
    const under = mod(Math.round((drive.current + pointer.y - height / 2) / height), works.length);
    if (under !== index) {
      index = under;
      onIndex(index);
    }
    // Keep drawing for a second after the last change so running fades can finish.
    idle = busy ? 0 : idle + dt;
    if (idle > 1) return;
    renderer.setRenderTarget(frame);
    renderer.render(slides, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, camera);
  }

  resize();
  addEventListener('resize', resize);
  raf = requestAnimationFrame(tick);

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    thumbTimers.forEach(clearTimeout);
    removeEventListener('resize', resize);
    slots.forEach(({ uniforms, mesh }) => {
      gsap.killTweensOf([uniforms.uAlpha, uniforms.uSharp, uniforms.uZoom]);
      mesh.material.dispose();
    });
    thumbs.forEach((texture) => texture.dispose());
    sharps.forEach((texture) => texture.dispose());
    [plane, triangle, screenMaterial, frame].forEach((resource) => resource.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
