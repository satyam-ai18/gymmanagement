"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const XS = [3.4, -3.4, 3.4, -3.4, 3.4, -3.4, 3.4, 3.4, 3.4, 3.8, 3.8, 3.8, 3.8, 3.8];

function routeToStationIndex(routeKey: string): number | null {
  if (routeKey === "/" || routeKey === "") return null;
  if (
    routeKey.startsWith("/login") ||
    routeKey.startsWith("/forgot-password") ||
    routeKey.startsWith("/reset-password") ||
    routeKey.startsWith("/admin")
  )
    return 6;
  if (routeKey.startsWith("/register")) return 7;
  if (
    routeKey.startsWith("/setup") ||
    routeKey.startsWith("/change-password") ||
    routeKey.startsWith("/member/set-password")
  )
    return 8;
  if (routeKey.startsWith("/member") || routeKey.startsWith("/scan")) return 10;
  if (
    routeKey.startsWith("/dashboard/workouts") ||
    routeKey.startsWith("/dashboard/diets") ||
    routeKey.startsWith("/dashboard/trainers")
  )
    return 11;
  if (
    routeKey.startsWith("/dashboard/reports") ||
    routeKey.startsWith("/dashboard/expenses") ||
    routeKey.startsWith("/dashboard/payments")
  )
    return 12;
  if (routeKey.startsWith("/dashboard/notifications")) return 13;
  if (routeKey.startsWith("/dashboard") || routeKey.startsWith("/superadmin")) return 9;
  if (routeKey.startsWith("/features")) return 3;
  if (routeKey.startsWith("/how-it-works")) return 2;
  if (routeKey.startsWith("/dashboard-preview")) return 9;
  if (routeKey.startsWith("/about") || routeKey.startsWith("/faq") || routeKey.startsWith("/contact"))
    return 4;
  return 0;
}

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
  const routeKeyRef = useRef(routeKey);

  useEffect(() => {
    routeKeyRef.current = routeKey;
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
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      setWebglFailed(true);
      onProgress?.(100);
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    const accColor = new THREE.Color(styles.getPropertyValue("--acc").trim() || "#B8FF35");
    const bgColor = new THREE.Color(styles.getPropertyValue("--bg").trim() || "#08090B");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.028);
    scene.add(new THREE.HemisphereLight(0xf5f3f0, 0x18181c, 0.85));

    // Restrained studio lighting: neutral key + subtle cool fill + subtle lime rim
    const keyLight = new THREE.PointLight(0xf5f3f0, 2.2, 48);
    const studioLeft = new THREE.PointLight(0xd4d8e0, 1.3, 42);
    const limeRim = new THREE.PointLight(accColor, 0.9, 36);
    scene.add(keyLight, studioLeft, limeRim);

    const mt = (color: THREE.ColorRepresentation, metalness: number, roughness: number) => {
      const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
      disposables.push(m);
      return m;
    };

    // Authentic luxury gym materials: matte rubber, anodized iron, gunmetal, brushed steel, subtle lime trim
    const matteRubber = mt(0x16161a, 0.15, 0.8);
    const anodizedIron = mt(0x23242a, 0.65, 0.44);
    const gunmetal = mt(0x3a3c44, 0.78, 0.34);
    const brushedSteel = mt(0xc8ccd4, 0.88, 0.25);
    const leatherPad = mt(0x1b1c20, 0.1, 0.62);
    const limeTrim = mt(accColor, 0.25, 0.4);
    const chromeTrim = mt(0xe5e7eb, 0.9, 0.22);

    const track = <T extends THREE.BufferGeometry>(g: T) => {
      disposables.push(g);
      return g;
    };
    const cy = (r: number, t: number, m: THREE.Material, s = 48) =>
      new THREE.Mesh(track(new THREE.CylinderGeometry(r, r, t, s)), m);
    const bx = (w: number, h: number, d: number, m: THREE.Material) =>
      new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), m);
    const tor = (r: number, t: number, m: THREE.Material, sg = 64) =>
      new THREE.Mesh(track(new THREE.TorusGeometry(r, t, 16, sg)), m);
    const ax = (m: THREE.Mesh) => {
      m.rotation.z = Math.PI / 2;
      return m;
    };
    const ring = (r: number, x: number, s: number, mat: THREE.Material = chromeTrim) => {
      const t = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.028, 8, 56)), mat);
      t.rotation.y = Math.PI / 2;
      t.position.x = x * s;
      return t;
    };

    function barbell(plateMats: THREE.Material[], trimMat: THREE.Material = limeTrim) {
      const g = new THREE.Group();
      g.add(ax(cy(0.07, 7.6, brushedSteel, 24)));
      [-1, 1].forEach((s) => {
        [
          [1.15, 0.28, 1.25],
          [0.95, 0.22, 1.58],
          [0.75, 0.2, 1.86],
        ].forEach(([r, t, x], i) => {
          const p = ax(cy(r, t, plateMats[i]));
          p.position.x = s * x;
          g.add(p, ring(r * 0.78, x + t / 2 + 0.01, s, i === 0 ? trimMat : chromeTrim));
        });
        const collar = ax(cy(0.14, 0.16, brushedSteel));
        collar.position.x = s * 2.15;
        g.add(collar);
      });
      return g;
    }

    function dumb(sz: number, headMat: THREE.Material) {
      const g = new THREE.Group();
      g.add(ax(cy(0.06, 1.2, brushedSteel, 20)));
      [-1, 1].forEach((s) => {
        const h = ax(cy(0.34 * sz, 0.45, headMat, 6));
        h.position.x = s * 0.76;
        g.add(h);
        const e = ax(cy(0.12, 0.06, brushedSteel, 16));
        e.position.x = s * 1.02;
        g.add(e);
      });
      return g;
    }

    function kb(x: number, s: number, bodyMat: THREE.Material, badgeMat: THREE.Material = limeTrim) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(track(new THREE.SphereGeometry(1.2, 40, 28)), bodyMat);
      const h = new THREE.Mesh(track(new THREE.TorusGeometry(0.7, 0.16, 16, 40, Math.PI)), brushedSteel);
      const f = new THREE.Mesh(track(new THREE.CircleGeometry(0.38, 32)), badgeMat);
      b.position.y = -0.3;
      h.position.y = 0.78;
      f.position.set(0, -0.3, 1.19);
      g.add(b, h, f);
      g.position.x = x;
      g.scale.setScalar(s);
      return g;
    }

    const SP = 16;
    const st = Array.from({ length: 14 }, () => {
      const g = new THREE.Group();
      scene.add(g);
      return g;
    });
    const animations: Array<(t: number) => void> = [];

    // 0: Matte black + brushed steel Olympic barbell with subtle lime outer ring
    st[0].add(barbell([matteRubber, anodizedIron, gunmetal], limeTrim));

    // 1: 3-tier matte dumbbell rack
    (
      [
        [0.8, -0.9],
        [1, 0.1],
        [1.25, 1.1],
      ] as Array<[number, number]>
    ).forEach(([s, y]) => {
      const d = dumb(s, matteRubber);
      d.position.y = y + 0.4;
      st[1].add(d);
      const sh = bx(3.4, 0.1, 1.1, anodizedIron);
      sh.position.y = y - 0.02;
      st[1].add(sh);
    });
    [-1.7, 1.7].forEach((x) => {
      const p = bx(0.14, 3.6, 0.9, gunmetal);
      p.position.set(x, 0.3, 0);
      st[1].add(p);
    });

    // 2: 3 competition matte kettlebells with steel handles
    st[2].add(
      kb(-2.9, 0.8, matteRubber, chromeTrim),
      kb(0, 1, anodizedIron, limeTrim),
      kb(2.9, 0.85, matteRubber, chromeTrim)
    );

    // 3: Calibrated iron plate stack with lime top ring
    const stackMats = [matteRubber, anodizedIron, gunmetal, matteRubber, anodizedIron, gunmetal, matteRubber];
    for (let i = 0; i < 7; i++) {
      const p = cy(1.2, 0.26, stackMats[i]);
      p.position.y = i * 0.29 - 0.9;
      st[3].add(p);
    }
    {
      const pin = cy(0.1, 2.6, brushedSteel, 20);
      pin.position.y = 0.1;
      st[3].add(pin);
      const topRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.9, 0.03, 8, 56)), limeTrim);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = -0.9 + 6 * 0.29 + 0.14;
      st[3].add(topRing);
    }

    // 4: Leather weight bench + dumbbell
    st[4].add(bx(3.6, 0.32, 1.1, leatherPad));
    [-1.3, 1.3].forEach((x) => {
      const l = bx(0.16, 1, 0.9, brushedSteel);
      l.position.set(x, -0.66, 0);
      st[4].add(l);
    });
    {
      const strip = bx(3.62, 0.03, 0.03, limeTrim);
      strip.position.set(0, 0.02, 0.56);
      st[4].add(strip);
      const d = dumb(0.8, matteRubber);
      d.position.y = 0.55;
      st[4].add(d);
    }

    // 5: Heavy steel barbell
    st[5].add(barbell([anodizedIron, matteRubber, gunmetal], limeTrim));

    // 6: Login precision gyroscope + steel padlock
    {
      const a = tor(2.7, 0.08, brushedSteel);
      const b = tor(2.1, 0.08, gunmetal);
      const c = tor(1.5, 0.07, limeTrim);
      const lk = new THREE.Group();
      const bd = bx(1, 0.8, 0.45, anodizedIron);
      const sh = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.07, 12, 24, Math.PI)), brushedSteel);
      sh.position.y = 0.4;
      lk.add(bd, sh);
      st[6].add(a, b, c, lk);
      animations.push((t) => {
        a.rotation.x = t * 0.0007;
        b.rotation.y = t * 0.0011;
        c.rotation.z = t * 0.0015;
        lk.rotation.y = Math.sin(t * 0.001) * 0.6;
      });
    }

    // 7: Register kettlebell + orbiting matte dumbbells
    {
      const k = kb(0, 1.1, anodizedIron, limeTrim);
      const o = new THREE.Group();
      st[7].add(k, o);
      for (let i = 0; i < 5; i++) {
        const d = dumb(0.7, i % 2 === 0 ? matteRubber : gunmetal);
        const ang = (i / 5) * Math.PI * 2;
        d.position.set(Math.cos(ang) * 3.2, 0, Math.sin(ang) * 3.2);
        d.rotation.y = -ang;
        o.add(d);
      }
      animations.push((t) => {
        o.rotation.y = t * 0.0006;
        o.rotation.z = 0.25;
        k.rotation.y = t * 0.0008;
      });
    }

    // 8: Setup steel gears
    {
      st[8].add(cy(0.14, 4.8, brushedSteel, 16));
      const gs = (
        [
          [-1.6, 1.5, anodizedIron],
          [0, 1.3, gunmetal],
          [1.6, 1.1, limeTrim],
        ] as Array<[number, number, THREE.Material]>
      ).map(([y, r, m]) => {
        const o = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.4, 8, 8)), m);
        o.rotation.x = Math.PI / 2;
        o.position.y = y;
        st[8].add(o);
        return o;
      });
      animations.push((t) =>
        gs.forEach((o, i) => {
          o.rotation.z = t * 0.0008 * (i % 2 ? -1 : 1);
        })
      );
    }

    // 9: Dashboard studio timer
    {
      const f = tor(2.4, 0.12, gunmetal);
      const h1 = bx(0.12, 1.3, 0.1, brushedSteel);
      const h2 = bx(0.08, 1.9, 0.08, limeTrim);
      h1.geometry.translate(0, 0.65, 0);
      h2.geometry.translate(0, 0.95, 0);
      const tk = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const b = bx(0.08, 0.3, 0.08, brushedSteel);
        const ang = (i / 12) * Math.PI * 2;
        b.position.set(Math.sin(ang) * 2, Math.cos(ang) * 2, 0);
        b.rotation.z = -ang;
        tk.add(b);
      }
      st[9].add(f, h1, h2, tk);
      animations.push((t) => {
        h2.rotation.z = -t * 0.0012;
        h1.rotation.z = -t * 0.0001;
      });
    }

    // 10: Leaderboard podium + brushed steel trophy
    {
      (
        [
          [-1.5, 1.4, anodizedIron],
          [0, 2, gunmetal],
          [1.5, 1, matteRubber],
        ] as Array<[number, number, THREE.Material]>
      ).forEach(([x, h, m]) => {
        const b = bx(1.4, h, 1.4, m);
        b.position.set(x, -1.6 + h / 2, 0);
        st[10].add(b);
      });
      const tr = new THREE.Group();
      const bs = cy(0.5, 0.15, brushedSteel, 32);
      const sm = cy(0.12, 0.6, brushedSteel, 16);
      const cp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.8, 0.35, 1, 32)), brushedSteel);
      bs.position.y = 0.48;
      sm.position.y = 0.85;
      cp.position.y = 1.65;
      tr.add(bs, sm, cp);
      [-1, 1].forEach((s) => {
        const h = tor(0.35, 0.06, limeTrim, 24);
        h.position.set(s * 0.85, 1.7, 0);
        tr.add(h);
      });
      st[10].add(tr);
      animations.push((t) => {
        tr.rotation.y = t * 0.0012;
      });
    }

    // 11: Medicine ball + speed rope
    {
      const bl = new THREE.Group();
      const b1 = tor(1.3, 0.05, chromeTrim, 48);
      const b2 = tor(1.3, 0.05, chromeTrim, 48);
      const rp = tor(3, 0.045, limeTrim, 80);
      b2.rotation.y = Math.PI / 2;
      bl.add(new THREE.Mesh(track(new THREE.SphereGeometry(1.3, 32, 24)), matteRubber), b1, b2);
      st[11].add(bl, rp);
      animations.push((t) => {
        bl.position.y = Math.abs(Math.sin(t * 0.0022)) * 1.8 - 0.4;
        bl.rotation.x = t * 0.0012;
        bl.rotation.y = t * 0.0008;
        rp.rotation.x = t * 0.0005;
      });
    }

    // 12: Business steel bars + stacked plates
    {
      const bs = [0, 1, 2, 3, 4].map((i) => {
        const h = 1 + i * 0.7;
        const b = bx(0.7, h, 0.7, i === 4 ? limeTrim : gunmetal);
        b.geometry.translate(0, h / 2, 0);
        b.position.set(-1.8 + i * 0.9, -1.7, 0);
        st[12].add(b);
        return b;
      });
      for (let i = 0; i < 6; i++) {
        const c = cy(0.55, 0.12, brushedSteel, 32);
        c.position.set(2.8, -1.65 + i * 0.14, 0);
        st[12].add(c);
      }
      animations.push((t) =>
        bs.forEach((b, i) => {
          b.scale.y = 0.8 + 0.2 * Math.sin(t * 0.0015 + i * 0.8);
        })
      );
    }

    // 13: Alerts brushed steel bell
    {
      const bm = mt(0xc8ccd4, 0.9, 0.26);
      bm.side = THREE.DoubleSide;
      const bell = new THREE.Group();
      const cl = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 16, 12)), limeTrim);
      const tp = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 16, 12)), brushedSteel);
      cl.position.y = -1.15;
      tp.position.y = 1.5;
      const pts = [
        [0, 1.4],
        [0.3, 1.35],
        [0.55, 1.1],
        [0.7, 0.5],
        [0.9, -0.3],
        [1.25, -0.9],
        [1.35, -1],
        [1.35, -1.1],
        [0, -1.1],
      ].map((p) => new THREE.Vector2(p[0], p[1]));
      bell.add(new THREE.Mesh(track(new THREE.LatheGeometry(pts, 40)), bm), cl, tp);
      st[13].add(bell);
      animations.push((t) => {
        bell.rotation.z = Math.sin(t * 0.003) * 0.35;
      });
    }

    // Dark matte rubber gym tile floor + subtle studio pool
    const mkTex = (size: number, draw: (ctx: CanvasRenderingContext2D, d: number) => void) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const ctx = c.getContext("2d");
      if (ctx) draw(ctx, size);
      const tex = new THREE.CanvasTexture(c);
      disposables.push(tex);
      return tex;
    };

    const floorTex = mkTex(256, (ctx, d) => {
      ctx.fillStyle = "#101114";
      ctx.fillRect(0, 0, d, d);
      for (let i = 0; i < 2200; i++) {
        ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
        ctx.fillRect(Math.random() * d, Math.random() * d, 1.5, 1.5);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, d, d);
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(100, 100);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      metalness: 0.25,
      roughness: 0.65,
      transparent: true,
    });
    floorMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <fog_fragment>",
        "gl_FragColor.a *= 1.0 - smoothstep(16.0, 62.0, vFogDepth);"
      );
    };
    disposables.push(floorMat);

    const floor = new THREE.Mesh(track(new THREE.PlaneGeometry(400, 400)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.9;
    floor.renderOrder = -1;
    scene.add(floor);

    const poolTex = mkTex(128, (ctx, d) => {
      const g = ctx.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
      g.addColorStop(0, "rgba(255,255,255,.85)");
      g.addColorStop(0.5, "rgba(255,255,255,.2)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, d, d);
    });
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shadeMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0x000000,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    disposables.push(poolMat, shadeMat);

    const pools: THREE.Mesh[] = [];
    st.forEach((_, i) => {
      (
        [
          [poolMat, 12, -1.88, 1],
          [shadeMat, 7, -1.885, 2],
        ] as Array<[THREE.MeshBasicMaterial, number, number, number]>
      ).forEach(([mat, w, y, order]) => {
        const p = new THREE.Mesh(track(new THREE.PlaneGeometry(w, w)), mat);
        p.rotation.x = -Math.PI / 2;
        p.position.set(0, y, -i * SP);
        p.renderOrder = order;
        scene.add(p);
        pools.push(p);
      });
    });

    // Subtle floating studio dust particles
    const particleCount = 120;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 26;
      particlePos[i * 3 + 1] = Math.random() * 10 - 1.5;
      particlePos[i * 3 + 2] = 10 - Math.random() * 230;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      map: poolTex,
      color: 0xf5f3f0,
      size: 0.2,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(particleGeo, particleMat);
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let sectionCenters: number[] = [];
    const calcSections = () => {
      const secs = Array.from(document.querySelectorAll<HTMLElement>("section[data-floor]"));
      sectionCenters = secs.map((s) => s.offsetTop + s.offsetHeight / 2);
    };

    let wide = true;
    const onResize = () => {
      if (!renderer) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      wide = w / h > 1.15;
      camera.updateProjectionMatrix();
      calcSections();
    };
    window.addEventListener("resize", onResize);
    onResize();

    let mx = 0;
    let my = 0;
    const onPointerMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const scrollFraction = () => {
      if (sectionCenters.length === 0) return 0;
      const y = window.scrollY + window.innerHeight / 2;
      if (y <= sectionCenters[0]) return 0;
      let i = 0;
      while (i < sectionCenters.length - 1 && y > sectionCenters[i + 1]) i++;
      return i >= sectionCenters.length - 1
        ? sectionCenters.length - 1
        : i + (y - sectionCenters[i]) / Math.max(1, sectionCenters[i + 1] - sectionCenters[i]);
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

    let cur = 0;
    onProgress?.(100);

    const tick = (t: number) => {
      if (isDisposed) return;
      rafId = requestAnimationFrame(tick);
      if (isPaused || isOffscreen || !renderer) return;

      const fixedIdx = routeToStationIndex(routeKeyRef.current);
      if (fixedIdx === null && sectionCenters.length === 0) {
        calcSections();
      }
      const target = fixedIdx !== null ? fixedIdx : scrollFraction();
      cur += (target - cur) * 0.07;

      const z = -cur * SP;
      const heroScroll =
        fixedIdx === null && typeof window !== "undefined"
          ? Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 1.1))
          : 0;
      const zoomFactor = 1 + (reducedMotion ? 0 : heroScroll * 0.15);
      const baseZo = wide ? 11 : 17;
      const zo = baseZo / zoomFactor;
      camera.position.set(mx * 1.3, 1.5 - my * 0.7, z + zo);
      camera.lookAt(0, 0.2, z - 4);

      keyLight.position.set(3, 7, z + 6);
      studioLeft.position.set(-7, 2.5, z - 2);
      limeRim.position.set(7, 1.2, z + 2);

      floor.position.z = Math.round(z / 4) * 4;
      pools.forEach((m, i) => {
        m.position.x = st[i >> 1].position.x;
      });

      if (!reducedMotion) {
        particles.position.y = Math.sin(t * 0.00035) * 0.3;
        particles.rotation.z = Math.sin(t * 0.00015) * 0.03;
      }

      st.forEach((g, i) => {
        const d = cur - i;
        const parallaxSpeed = 1 + (i % 3) * 0.16;
        g.position.set(
          wide ? XS[i] : 0,
          0.3 + (reducedMotion ? 0 : Math.sin(t * 0.0012 + i) * 0.08 + d * 0.12 * parallaxSpeed),
          -i * SP
        );
        g.rotation.y = (reducedMotion ? 0 : t * 0.00018) + d * 0.7 * parallaxSpeed;
        g.scale.setScalar(0.82 + 0.18 * (1 - Math.min(1, Math.abs(d))));
      });

      if (!reducedMotion) {
        animations.forEach((fn) => fn(t));
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
    };
  }, [onProgress]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-0 pointer-events-none webgl-fallback-bg transition-opacity duration-500 ${
          dimmed ? "opacity-35" : "opacity-100"
        }`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full z-0 pointer-events-none transition-opacity duration-500 ${
        dimmed ? "opacity-40" : "opacity-100"
      }`}
    />
  );
}
