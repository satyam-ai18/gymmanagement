"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

const FLOOR_GLB_FILES = [
  "/models/floor-0-barbell.glb",
  "/models/floor-1-rack.glb",
  "/models/floor-2-kettlebells.glb",
  "/models/floor-3-plates.glb",
  "/models/floor-4-bench.glb",
  "/models/floor-5-barbell-pro.glb",
];

const FLOOR_PALETTES: Array<[number, number]> = [
  [0xff7a1a, 0x8b5cf6], // 0: orange / purple
  [0xff3b3b, 0xffb020], // 1: red / amber
  [0x22d3ee, 0x3b82f6], // 2: cyan / blue
  [0x22c55e, 0x06b6d4], // 3: green / cyan
  [0xec4899, 0x8b5cf6], // 4: pink / violet
  [0xc6ff3d, 0xff8a1a], // 5: lime / orange
];

export interface ForgeSceneProps {
  dimmed?: boolean;
  routeKey?: string;
  onProgress?: (pct: number) => void;
}

export default function ForgeSceneCanvas({
  dimmed = false,
  routeKey = "/",
  onProgress,
}: ForgeSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const routePulseRef = useRef(0);

  useEffect(() => {
    routePulseRef.current = 1;
  }, [routeKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    let isDisposed = false;
    let isPaused = false;
    let isOffscreen = false;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    const disposables: Array<{ dispose: () => void }> = [];

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      setWebglFailed(true);
      onProgress?.(100);
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    const accColor = new THREE.Color(styles.getPropertyValue("--acc").trim() || "#c6ff3d");
    const bgColor = new THREE.Color(styles.getPropertyValue("--bg").trim() || "#0b0b0c");
    const isDark = bgColor.r < 0.5;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    scene.fog = new THREE.Fog(bgColor, 16, 62);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x333338, 0.9));

    const keyLight = new THREE.PointLight(0xfff0dd, 2.4, 50);
    const rimLight = new THREE.PointLight(accColor, 1.8, 40);
    scene.add(keyLight, rimLight);

    const makeMat = (color: THREE.ColorRepresentation, metalness: number, roughness: number) => {
      const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
      disposables.push(mat);
      return mat;
    };

    const steelMat = makeMat(0xc4c8ce, 0.85, 0.3);
    const rubberMat = makeMat(0x1b1b1e, 0.15, 0.8);
    const accentMat = makeMat(accColor, 0.2, 0.45);
    const ironMat = makeMat(0x25252a, 0.6, 0.45);

    const q = (c: number) => makeMat(c, 0.25, 0.45);
    const RD = q(0xe53935);
    const BL = q(0x1e88e5);
    const YL = q(0xfdd835);
    const GN = q(0x43a047);
    const OR = q(0xfb8c00);
    const CY = q(0x00bcd4);
    const PK = q(0xec407a);
    const PL = [RD, OR, YL, GN, CY, BL, PK];

    const makeCyl = (r: number, t: number, mat: THREE.Material, seg = 48) => {
      const geo = new THREE.CylinderGeometry(r, r, t, seg);
      disposables.push(geo);
      return new THREE.Mesh(geo, mat);
    };

    const makeBox = (w: number, h: number, d: number, mat: THREE.Material) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      disposables.push(geo);
      return new THREE.Mesh(geo, mat);
    };

    const alignX = (m: THREE.Mesh) => {
      m.rotation.z = Math.PI / 2;
      return m;
    };

    const makeAccentRing = (r: number, x: number, side: number) => {
      const geo = new THREE.TorusGeometry(r, 0.03, 8, 56);
      disposables.push(geo);
      const t = new THREE.Mesh(geo, accentMat);
      t.rotation.y = Math.PI / 2;
      t.position.x = x * side;
      return t;
    };

    const buildBarbell = (plateMats: THREE.Material[]) => {
      const g = new THREE.Group();
      g.add(alignX(makeCyl(0.07, 7.6, steelMat, 24)));
      [-1, 1].forEach((side) => {
        [
          [1.15, 0.28, 1.25],
          [0.95, 0.22, 1.58],
          [0.75, 0.2, 1.86],
        ].forEach(([r, t, x], k) => {
          const p = alignX(makeCyl(r, t, plateMats[k] || rubberMat));
          p.position.x = side * x;
          g.add(p, makeAccentRing(r * 0.78, x + t / 2 + 0.01, side));
        });
        const collar = alignX(makeCyl(0.14, 0.16, steelMat));
        collar.position.x = side * 2.15;
        g.add(collar);
      });
      return g;
    };

    const buildDumbbell = (sz: number, headMat: THREE.Material = rubberMat) => {
      const g = new THREE.Group();
      g.add(alignX(makeCyl(0.06, 1.2, steelMat, 20)));
      [-1, 1].forEach((side) => {
        const hex = alignX(makeCyl(0.34 * sz, 0.45, headMat, 6));
        hex.position.x = side * 0.76;
        g.add(hex);
        const cap = alignX(makeCyl(0.12, 0.06, steelMat, 16));
        cap.position.x = side * 1.02;
        g.add(cap);
      });
      return g;
    };

    const buildKettlebell = (x: number, scale: number, mat: THREE.Material) => {
      const g = new THREE.Group();
      const bodyGeo = new THREE.SphereGeometry(1.2, 40, 28);
      const handleGeo = new THREE.TorusGeometry(0.7, 0.16, 16, 40, Math.PI);
      const badgeGeo = new THREE.CircleGeometry(0.42, 32);
      disposables.push(bodyGeo, handleGeo, badgeGeo);

      const body = new THREE.Mesh(bodyGeo, mat);
      const handle = new THREE.Mesh(handleGeo, ironMat);
      const badge = new THREE.Mesh(badgeGeo, accentMat);
      body.position.y = -0.3;
      handle.position.y = 0.78;
      badge.position.set(0, -0.3, 1.19);
      g.add(body, handle, badge);
      g.position.x = x;
      g.scale.setScalar(scale);
      return g;
    };

    const SP = 16;
    const XS = [3.4, -3.4, 3.4, -3.4, 3.4, -3.4];
    const stations = [0, 1, 2, 3, 4, 5].map(() => {
      const g = new THREE.Group();
      scene.add(g);
      return g;
    });

    // 0: Coloured Barbell
    stations[0].add(buildBarbell([RD, BL, YL]));

    // 1: Coloured Dumbbell Rack
    const rackMats = [BL, GN, OR];
    [
      [0.8, -0.9],
      [1.0, 0.1],
      [1.25, 1.1],
    ].forEach(([s, y], idx) => {
      const d = buildDumbbell(s, rackMats[idx]);
      d.position.y = y + 0.4;
      stations[1].add(d);
      const shelf = makeBox(3.4, 0.1, 1.1, ironMat);
      shelf.position.y = y - 0.02;
      stations[1].add(shelf);
    });
    [-1.7, 1.7].forEach((x) => {
      const post = makeBox(0.14, 3.6, 0.9, ironMat);
      post.position.set(x, 0.3, 0);
      stations[1].add(post);
    });

    // 2: Coloured Kettlebells
    stations[2].add(
      buildKettlebell(-2.9, 0.8, RD),
      buildKettlebell(0, 1, BL),
      buildKettlebell(2.9, 0.85, YL)
    );

    // 3: Rainbow Plate Stack
    for (let i = 0; i < 7; i++) {
      const p = makeCyl(1.2, 0.26, PL[i]);
      p.position.y = i * 0.29 - 0.9;
      stations[3].add(p);
    }
    const pin = makeCyl(0.1, 2.6, steelMat, 20);
    pin.position.y = 0.1;
    stations[3].add(pin);
    const topRingGeo = new THREE.TorusGeometry(0.9, 0.03, 8, 56);
    disposables.push(topRingGeo);
    const topRing = new THREE.Mesh(topRingGeo, accentMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = -0.9 + 6 * 0.29 + 0.14;
    stations[3].add(topRing);

    // 4: Blue Weight Bench + Orange Dumbbell
    stations[4].add(makeBox(3.6, 0.32, 1.1, q(0x1e6fd9)));
    [-1.3, 1.3].forEach((x) => {
      const leg = makeBox(0.16, 1.0, 0.9, steelMat);
      leg.position.set(x, -0.66, 0);
      stations[4].add(leg);
    });
    const trim = makeBox(3.62, 0.04, 0.04, accentMat);
    trim.position.set(0, 0.02, 0.56);
    const benchDumb = buildDumbbell(0.8, OR);
    benchDumb.position.y = 0.55;
    stations[4].add(trim, benchDumb);

    // 5: Pro Barbell
    stations[5].add(buildBarbell([GN, CY, PK]));

    // Dark Glossy Rubber Tile Floor + Tinted Seam Grid
    const tileCanvas = document.createElement("canvas");
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx2d = tileCanvas.getContext("2d");
    if (ctx2d) {
      ctx2d.fillStyle = isDark ? "#1b1b20" : "#cbcac4";
      ctx2d.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 600; i++) {
        ctx2d.fillStyle = `rgba(${isDark ? "255,255,255" : "0,0,0"},${Math.random() * 0.05})`;
        ctx2d.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
      ctx2d.strokeStyle = isDark ? "#060607" : "#8d8d88";
      ctx2d.lineWidth = 6;
      ctx2d.strokeRect(0, 0, 256, 256);
      ctx2d.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.55)";
      ctx2d.lineWidth = 2;
      ctx2d.strokeRect(6, 6, 244, 244);
    }
    const floorTex = new THREE.CanvasTexture(tileCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(100, 100);
    floorTex.anisotropy = 8;
    floorTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(floorTex);

    const floorGeo = new THREE.PlaneGeometry(400, 400);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      metalness: 0.15,
      roughness: 0.5,
    });
    disposables.push(floorGeo, floorMat);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.9;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(400, 100, 0xffffff, 0xffffff);
    const gridMat = grid.material as THREE.LineBasicMaterial;
    gridMat.transparent = true;
    gridMat.opacity = isDark ? 0.4 : 0.5;
    disposables.push(grid.geometry, gridMat);
    grid.position.y = -1.89;
    scene.add(grid);

    const paletteColors = FLOOR_PALETTES.map(([h1, h2]) => [
      new THREE.Color(h1),
      new THREE.Color(h2),
    ]);
    const c1 = new THREE.Color();
    const c2 = new THREE.Color();
    const c3 = new THREE.Color();
    const rootStyle = document.documentElement.style;

    // GLTFLoader + DRACOLoader hook for /public/models/*.glb overrides
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    let loadedSteps = 0;
    const totalSteps = FLOOR_GLB_FILES.length + 1;
    const bumpProgress = () => {
      loadedSteps += 1;
      onProgress?.(Math.min(100, Math.round((loadedSteps / totalSteps) * 100)));
    };
    bumpProgress();

    FLOOR_GLB_FILES.forEach(async (url, idx) => {
      try {
        const head = await fetch(url, { method: "HEAD" });
        if (!head.ok || isDisposed) {
          bumpProgress();
          return;
        }
        gltfLoader.load(
          url,
          (gltf) => {
            if (isDisposed) return;
            stations[idx].clear();
            stations[idx].add(gltf.scene);
            bumpProgress();
          },
          undefined,
          () => bumpProgress()
        );
      } catch {
        bumpProgress();
      }
    });

    let centers: number[] = [];
    let wide = true;
    const calcCenters = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>("section[data-floor]"));
      centers = secs.map((s) => s.offsetTop + s.offsetHeight / 2);
    };

    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      wide = w / h > 1.15;
      camera.updateProjectionMatrix();
      calcCenters();
    };

    window.addEventListener("resize", onResize);
    onResize();

    let cur = 0;
    let mx = 0;
    let my = 0;

    const onPointerMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const getTargetFloor = () => {
      if (routeKey !== "/") return 0;
      if (centers.length === 0) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        return Math.min(5, Math.max(0, (window.scrollY / maxScroll) * 5));
      }
      const y = window.scrollY + window.innerHeight / 2;
      if (y <= centers[0]) return 0;
      let i = 0;
      while (i < centers.length - 1 && y > centers[i + 1]) i++;
      if (i >= centers.length - 1) return centers.length - 1;
      return i + (y - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
    };

    const onVisibility = () => {
      isPaused = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new IntersectionObserver(
      (entries) => {
        isOffscreen = !entries[0]?.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const tick = (t: number) => {
      if (isDisposed) return;
      rafId = requestAnimationFrame(tick);
      if (isPaused || isOffscreen || !renderer) return;

      routePulseRef.current *= 0.92;
      const target = getTargetFloor();
      cur += (target - cur) * (reducedMotion ? 1 : 0.07);

      const z = -cur * SP;
      const zo = wide ? 11 : 17;
      const pulse = routePulseRef.current * 1.1;

      camera.position.set(mx * 1.4 + pulse, 1.5 - my * 0.8, z + zo);
      camera.lookAt(0, 0.2, z - 4);

      keyLight.position.set(3, 7, z + 6);
      rimLight.position.set(-6, 2, z - 2);
      floorMesh.position.z = z;
      floorTex.offset.y = -z / 4;
      grid.position.z = Math.round(z / 4) * 4;

      // Dynamic per-floor color interpolation
      const f = Math.max(0, Math.min(5, cur));
      const idx = Math.min(4, Math.floor(f));
      const u = f - idx;
      c1.copy(paletteColors[idx][0]).lerp(paletteColors[idx + 1][0], u);
      c2.copy(paletteColors[idx][1]).lerp(paletteColors[idx + 1][1], u);
      c3.copy(c1).multiplyScalar(isDark ? 1 : 0.6);

      rootStyle.setProperty("--a1", `#${c1.getHexString()}`);
      rootStyle.setProperty("--a2", `#${c2.getHexString()}`);
      rootStyle.setProperty("--acc", `#${c3.getHexString()}`);
      accentMat.color.copy(c1);
      gridMat.color.copy(c1);
      rimLight.color.copy(c2);

      stations.forEach((g, i) => {
        const d = cur - i;
        const bob = reducedMotion ? 0 : Math.sin(t * 0.0012 + i) * 0.08;
        g.position.set(wide ? XS[i] : 0, 0.3 + bob, -i * SP);
        g.rotation.y = (reducedMotion ? 0 : t * 0.00018) + d * 0.7;
        g.scale.setScalar(0.82 + 0.18 * (1 - Math.min(1, Math.abs(d))));
      });

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
      dracoLoader.dispose();
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
    };
  }, [dimmed, onProgress, routeKey]);

  if (webglFailed) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none webgl-fallback-bg" aria-hidden="true" />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full z-0 pointer-events-none transition-opacity duration-500 ${
        dimmed ? "opacity-[0.22]" : "opacity-100"
      }`}
    />
  );
}
