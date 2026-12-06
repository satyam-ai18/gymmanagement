"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

const FLOOR_GLB_FILES = [
  "/models/floor-0-barbell.glb",
  "/models/floor-1-core.glb",
  "/models/floor-2-plates.glb",
  "/models/floor-3-kettlebells.glb",
  "/models/floor-4-dome.glb",
  "/models/floor-5-knot.glb",
];

export interface ForgeSceneProps {
  dimmed?: boolean;
  routeKey?: string;
  onProgress?: (pct: number) => void;
  onFloorChange?: (floorIndex: number, altMeters: number) => void;
}

export default function ForgeSceneCanvas({
  dimmed = false,
  routeKey = "/",
  onProgress,
  onFloorChange,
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
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    const disposables: Array<{ dispose: () => void }> = [];

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    } catch {
      setWebglFailed(true);
      onProgress?.(100);
      return;
    }

    const cssAcc =
      getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#c6ff3d";
    const accColor = new THREE.Color(cssAcc);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.innerWidth < 768;

    const SP = 14;
    const XS = [3.4, 0, -3.4, 3.4, 0, 0];

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const light1 = new THREE.PointLight(accColor, 2.3, 60);
    const light2 = new THREE.PointLight(0x5588ff, 1.8, 60);
    scene.add(light1, light2);

    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x34343a,
      metalness: 0.9,
      roughness: 0.28,
    });
    const wireMat = new THREE.LineBasicMaterial({
      color: accColor,
      transparent: true,
      opacity: 0.78,
    });
    disposables.push(metalMat, wireMat);

    const makeEdge = (mesh: THREE.Mesh) => {
      const geo = new THREE.EdgesGeometry(mesh.geometry);
      disposables.push(geo);
      const seg = new THREE.LineSegments(geo, wireMat);
      seg.position.copy(mesh.position);
      seg.rotation.copy(mesh.rotation);
      seg.scale.copy(mesh.scale);
      return seg;
    };

    const makeWire = (geo: THREE.BufferGeometry) => {
      const wGeo = new THREE.WireframeGeometry(geo);
      disposables.push(geo, wGeo);
      return new THREE.LineSegments(wGeo, wireMat);
    };

    const makeDisc = (r: number, t: number, x: number) => {
      const geo = new THREE.CylinderGeometry(r, r, t, 40);
      disposables.push(geo);
      const m = new THREE.Mesh(geo, metalMat);
      m.rotation.z = Math.PI / 2;
      m.position.x = x;
      return m;
    };

    const floors = [0, 1, 2, 3, 4, 5].map((i) => {
      const g = new THREE.Group();
      g.position.y = -i * SP;
      scene.add(g);
      return g;
    });

    // Floor 0: Barbell
    const barGeo = new THREE.CylinderGeometry(0.07, 0.07, 7, 24);
    disposables.push(barGeo);
    const bar = new THREE.Mesh(barGeo, metalMat);
    bar.rotation.z = Math.PI / 2;
    floors[0].add(bar);
    [-1, 1].forEach((side) => {
      [
        [1.2, 0.2, 1.1],
        [1.0, 0.16, 1.45],
        [0.75, 0.14, 1.75],
      ].forEach(([r, t, x]) => {
        const d = makeDisc(r, t, side * x);
        floors[0].add(d, makeEdge(d));
      });
    });

    // Floor 1: Icosahedron Core
    const icoCoreGeo = new THREE.IcosahedronGeometry(1.3, 1);
    disposables.push(icoCoreGeo);
    floors[1].add(
      makeWire(new THREE.IcosahedronGeometry(2.6, 2)),
      new THREE.Mesh(icoCoreGeo, metalMat)
    );

    // Floor 2: Plate Wheel
    const wheel = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const pGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.18, 32);
      disposables.push(pGeo);
      const m = new THREE.Mesh(pGeo, metalMat);
      m.position.set(Math.cos(a) * 3, Math.sin(a) * 3, 0);
      m.rotation.z = a - Math.PI / 2;
      wheel.add(m, makeEdge(m));
    }
    floors[2].add(wheel);

    // Floor 3: Kettlebells
    [
      [-3.2, 0.7],
      [0, 1],
      [3.2, 0.8],
    ].forEach(([x, s]) => {
      const k = new THREE.Group();
      const bGeo = new THREE.SphereGeometry(1.3, 28, 20);
      const hGeo = new THREE.TorusGeometry(0.75, 0.17, 14, 32, Math.PI);
      disposables.push(bGeo, hGeo);
      const b = new THREE.Mesh(bGeo, metalMat);
      const h = new THREE.Mesh(hGeo, metalMat);
      b.position.y = -0.3;
      h.position.y = 0.9;
      k.add(b, h, makeWire(new THREE.SphereGeometry(1.32, 12, 8)));
      k.position.x = x;
      k.scale.setScalar(s);
      floors[3].add(k);
    });

    // Floor 4: Dome
    const coreSphereGeo = new THREE.SphereGeometry(0.6, 20, 14);
    disposables.push(coreSphereGeo);
    floors[4].add(
      makeWire(new THREE.SphereGeometry(3.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
      new THREE.Mesh(coreSphereGeo, metalMat)
    );

    // Floor 5: Torus Knot
    const knotGeo = new THREE.TorusKnotGeometry(2, 0.45, 110, 12);
    disposables.push(knotGeo);
    const knot = new THREE.Mesh(knotGeo, metalMat);
    floors[5].add(knot, makeWire(new THREE.TorusKnotGeometry(2, 0.5, 48, 8)));

    // Particles (reduced count on mobile)
    const particleCount = isMobile ? 220 : 620;
    const pa = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pa[i * 3] = (Math.random() - 0.5) * 40;
      pa[i * 3 + 1] = 8 - Math.random() * SP * 6;
      pa[i * 3 + 2] = -4 + (Math.random() - 0.5) * 30;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pa, 3));
    const pMat = new THREE.PointsMaterial({
      color: accColor,
      size: 0.06,
      transparent: true,
      opacity: 0.58,
    });
    disposables.push(pGeo, pMat);
    scene.add(new THREE.Points(pGeo, pMat));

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
    bumpProgress(); // Procedural scene ready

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
            floors[idx].clear();
            floors[idx].add(gltf.scene);
            bumpProgress();
          },
          undefined,
          () => bumpProgress()
        );
      } catch {
        bumpProgress();
      }
    });

    // Scroll floor center calculation
    let centers: number[] = [];
    const calcCenters = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>("section[data-floor]"));
      if (secs.length === 0) {
        centers = [];
        return;
      }
      centers = secs.map((s) => s.offsetTop + s.offsetHeight / 2);
    };

    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const wide = w / h > 1.1;
      camera.position.z = wide ? 12 : 19;
      camera.updateProjectionMatrix();
      floors.forEach((g, i) => {
        g.position.x = wide ? XS[i] : 0;
      });
      calcCenters();
    };

    window.addEventListener("resize", onResize);
    onResize();

    let cur = 0;
    let mx = 0;
    let my = 0;
    let lastFloor = -1;

    const onPointerMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const getTargetFloor = () => {
      if (dimmed) return 0.5;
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

      const cy = -cur * SP;
      const pulseOffset = routePulseRef.current * 1.4;
      camera.position.set(
        mx * 2 + Math.sin(cur * 1.3) * 1.2 + pulseOffset,
        cy - my * 1.5,
        camera.position.z
      );
      camera.lookAt(0, cy, 0);

      light1.position.set(6, cy + 4, 8);
      light2.position.set(-6, cy - 3, 6);

      floors.forEach((g, i) => {
        const d = cur - i;
        g.rotation.y = (reducedMotion ? 0 : t * 0.0003) + d * 1.4;
        g.rotation.x = d * 0.35;
        g.scale.setScalar(0.65 + 0.35 * Math.max(0, 1 - Math.abs(d) * 0.8));
      });

      wheel.rotation.z = cur * 1.5 + (reducedMotion ? 0 : t * 0.0004);
      knot.rotation.z = reducedMotion ? 0 : t * 0.0002;

      const k = Math.min(5, Math.max(0, Math.round(cur)));
      const alt = Math.max(0, 25 - cur * 5);
      if (k !== lastFloor) {
        lastFloor = k;
        onFloorChange?.(k, alt);
      } else {
        onFloorChange?.(k, alt);
      }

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
  }, [dimmed, onFloorChange, onProgress]);

  if (webglFailed) {
    return <div className="fixed inset-0 z-0 pointer-events-none webgl-fallback-bg" aria-hidden="true" />;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full z-0 pointer-events-none transition-opacity duration-500 ${
        dimmed ? "opacity-20" : "opacity-100"
      }`}
    />
  );
}
