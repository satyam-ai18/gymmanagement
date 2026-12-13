"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { GymArchitecture } from "./GymArchitecture";
import { GymEquipmentZone } from "./GymEquipmentZone";

// Camera waypoints inside the enclosed commercial gym (z = +16.5 to -68)
const CAMERA_WAYPOINTS = [
  { pos: new THREE.Vector3(0.0, 1.85, 16.5), look: new THREE.Vector3(0.0, 1.8, 4.0) },     // 0: Glass Storefront Entrance
  { pos: new THREE.Vector3(0.4, 1.8, 1.5), look: new THREE.Vector3(1.2, 1.5, -14.0) },     // 1: Reception & Entry Corridor
  { pos: new THREE.Vector3(-0.6, 1.9, -15.5), look: new THREE.Vector3(-2.4, 1.2, -25.0) }, // 2: Dumbbell Gallery & Curl Athlete
  { pos: new THREE.Vector3(0.6, 2.05, -39.0), look: new THREE.Vector3(4.0, 1.3, -49.0) },  // 3: Cardio Treadmills & Squat Zone
  { pos: new THREE.Vector3(0.2, 2.1, -46.0), look: new THREE.Vector3(1.5, 1.3, -58.0) },   // 4: Cardio & Turf Conditioning
  { pos: new THREE.Vector3(-1.2, 2.2, -60.0), look: new THREE.Vector3(0.5, 1.4, -72.0) },  // 5: Full Floor Perspective
  { pos: new THREE.Vector3(0.0, 2.35, -70.0), look: new THREE.Vector3(0.0, 1.8, -28.0) },  // 6: Architectural Overview Lookback
];

const EQUIPMENT_PRESETS = [
  { ox: 0.0, oy: 0.0, oz: 0.0, lx: 0.0, ly: 0.0 },
  { ox: -2.0, oy: -0.2, oz: -14.0, lx: -2.6, ly: -0.1 }, // Squat Racks
  { ox: 1.8, oy: 0.1, oz: 2.0, lx: 3.4, ly: 0.0 },     // Cable Crossover
  { ox: 2.2, oy: 0.2, oz: -18.0, lx: 3.8, ly: -0.15 }, // Treadmills
];

function TourRig({
  scrollProgressRef,
  reducedMotion,
}: {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const { camera, size } = useThree();
  const mouseRef = useRef({ x: 0, y: 0 });
  const sectionCentersRef = useRef<number[]>([]);
  const presetRef = useRef(0);
  const presetLerpRef = useRef({ ox: 0, oy: 0, oz: 0, lx: 0, ly: 0 });
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  useEffect(() => {
    const calcSections = () => {
      const secs = Array.from(
        document.querySelectorAll<HTMLElement>("section[data-floor]")
      );
      sectionCentersRef.current = secs.map((s) => s.offsetTop + s.offsetHeight / 2);
    };
    calcSections();

    const onPointerMove = (e: PointerEvent) => {
      mouseRef.current.x = e.clientX / window.innerWidth - 0.5;
      mouseRef.current.y = e.clientY / window.innerHeight - 0.5;
    };
    const onPreset = (ev: Event) => {
      const idx = (ev as CustomEvent<{ index?: number }>).detail?.index;
      if (typeof idx === "number" && idx >= 0 && idx < EQUIPMENT_PRESETS.length) {
        presetRef.current = idx;
      }
    };

    window.addEventListener("resize", calcSections);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("gymtrix-camera-preset", onPreset);

    return () => {
      window.removeEventListener("resize", calcSections);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("gymtrix-camera-preset", onPreset);
    };
  }, []);

  useFrame(() => {
    const centers = sectionCentersRef.current;
    let rawFrac = 0;
    if (centers.length > 0) {
      const y = window.scrollY + window.innerHeight * 0.48;
      if (y > centers[0]) {
        let i = 0;
        while (i < centers.length - 1 && y > centers[i + 1]) i++;
        rawFrac =
          i >= centers.length - 1
            ? centers.length - 1
            : i + (y - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
      }
    }

    scrollProgressRef.current += (rawFrac - scrollProgressRef.current) * 0.08;
    const clamped = THREE.MathUtils.clamp(
      scrollProgressRef.current,
      0,
      CAMERA_WAYPOINTS.length - 1
    );
    const i0 = Math.floor(clamped);
    const i1 = Math.min(CAMERA_WAYPOINTS.length - 1, i0 + 1);
    const alpha = clamped - i0;

    targetPos.current.copy(CAMERA_WAYPOINTS[i0].pos).lerp(CAMERA_WAYPOINTS[i1].pos, alpha);
    targetLook.current.copy(CAMERA_WAYPOINTS[i0].look).lerp(CAMERA_WAYPOINTS[i1].look, alpha);

    const presetGoal = EQUIPMENT_PRESETS[presetRef.current];
    presetLerpRef.current.ox += (presetGoal.ox - presetLerpRef.current.ox) * 0.06;
    presetLerpRef.current.oy += (presetGoal.oy - presetLerpRef.current.oy) * 0.06;
    presetLerpRef.current.oz += (presetGoal.oz - presetLerpRef.current.oz) * 0.06;
    presetLerpRef.current.lx += (presetGoal.lx - presetLerpRef.current.lx) * 0.06;
    presetLerpRef.current.ly += (presetGoal.ly - presetLerpRef.current.ly) * 0.06;

    const wide = size.width / Math.max(1, size.height) > 1.15;
    const pScale = wide ? 1 : 0.65;
    const mobileZPull = wide ? 0 : 2.2;
    const mx = reducedMotion ? 0 : mouseRef.current.x * 0.55;
    const my = reducedMotion ? 0 : mouseRef.current.y * 0.3;

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = wide ? 46 : 54;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * 0.1;
        camera.updateProjectionMatrix();
      }
    }

    camera.position.set(
      targetPos.current.x + mx + presetLerpRef.current.ox * pScale,
      targetPos.current.y - my + presetLerpRef.current.oy * pScale,
      targetPos.current.z + mobileZPull + presetLerpRef.current.oz * pScale
    );
    camera.lookAt(
      targetLook.current.x + presetLerpRef.current.lx * pScale,
      targetLook.current.y + presetLerpRef.current.ly * pScale,
      targetLook.current.z
    );
  });

  return (
    <>
      <color attach="background" args={["#111419"]} />
      <fog attach="fog" args={["#15181e", 22, 68]} />

      <ambientLight intensity={0.62} color="#fff0dc" />
      <hemisphereLight args={["#ffe6c7", "#1e222a", 0.55]} />
      <directionalLight
        position={[5, 12, 8]}
        intensity={1.45}
        color="#fff1de"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      <Suspense fallback={null}>
        <Environment files="/assets/textures/studio_small_09_1k.hdr" environmentIntensity={0.75} />
      </Suspense>

      <GymArchitecture scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} />
      <GymEquipmentZone reducedMotion={reducedMotion} />
    </>
  );
}

export default function VirtualGymTourCanvas({
  onProgress,
}: {
  onProgress?: (pct: number) => void;
}) {
  const scrollProgressRef = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    onProgress?.(100);
    return () => window.removeEventListener("resize", checkMobile);
  }, [onProgress]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        shadows
        dpr={isMobile ? [1, 1.25] : [1, 1.75]}
        camera={{ fov: isMobile ? 54 : 46, near: 0.1, far: 140, position: [0, 1.85, 16.5] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        <TourRig
          scrollProgressRef={scrollProgressRef}
          reducedMotion={reducedMotion}
        />
      </Canvas>
    </div>
  );
}
