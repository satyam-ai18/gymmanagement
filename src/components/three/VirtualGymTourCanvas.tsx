"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { GymArchitecture } from "./GymArchitecture";
import { GymEquipmentZone } from "./GymEquipmentZone";
import { GymAthletes } from "./GymAthletes";
import { GymSoftwareStage } from "./GymSoftwareStage";

// Continuous 7-scene camera waypoints along the architectural gym tour
const CAMERA_WAYPOINTS = [
  { pos: new THREE.Vector3(0.0, 1.85, 16.8), look: new THREE.Vector3(0.0, 1.8, 6.0) },     // 0: Scene 01 Entrance
  { pos: new THREE.Vector3(0.4, 1.8, -4.5), look: new THREE.Vector3(0.5, 1.5, -16.0) },     // 1: Scene 02 Corridor & Reception
  { pos: new THREE.Vector3(-0.3, 1.95, -26.5), look: new THREE.Vector3(0.0, 1.3, -36.0) },  // 2: Scene 03 Equipment Zone
  { pos: new THREE.Vector3(0.2, 2.0, -50.0), look: new THREE.Vector3(0.0, 1.3, -60.0) },    // 3: Scene 04 Active Athletes
  { pos: new THREE.Vector3(0.0, 2.1, -74.0), look: new THREE.Vector3(0.0, 1.7, -85.0) },    // 4: Scene 05 Management Modules
  { pos: new THREE.Vector3(-1.4, 2.0, -96.5), look: new THREE.Vector3(1.6, 1.8, -104.0) },  // 5: Scene 06 Dashboard Monitor
  { pos: new THREE.Vector3(0.0, 2.2, -116.5), look: new THREE.Vector3(0.0, 2.3, -126.0) },  // 6: Scene 07 Final Brand Arch
];

const EQUIPMENT_PRESETS = [
  { ox: 0.0, oy: 0.0, oz: 0.0, lx: 0.0, ly: 0.0 },
  { ox: -1.8, oy: -0.2, oz: -4.2, lx: -2.2, ly: -0.1 }, // Squat Rack & Barbell
  { ox: 2.0, oy: 0.1, oz: -5.5, lx: 2.4, ly: 0.0 },    // Cable Machine
  { ox: 2.2, oy: 0.2, oz: -1.5, lx: 2.6, ly: -0.2 },   // Treadmills & Cardio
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
    const clamped = THREE.MathUtils.clamp(scrollProgressRef.current, 0, CAMERA_WAYPOINTS.length - 1);
    const i0 = Math.floor(clamped);
    const i1 = Math.min(CAMERA_WAYPOINTS.length - 1, i0 + 1);
    const alpha = clamped - i0;

    targetPos.current.copy(CAMERA_WAYPOINTS[i0].pos).lerp(CAMERA_WAYPOINTS[i1].pos, alpha);
    targetLook.current.copy(CAMERA_WAYPOINTS[i0].look).lerp(CAMERA_WAYPOINTS[i1].look, alpha);

    // Apply interactive equipment preset offset smoothly
    const presetGoal = EQUIPMENT_PRESETS[presetRef.current];
    presetLerpRef.current.ox += (presetGoal.ox - presetLerpRef.current.ox) * 0.06;
    presetLerpRef.current.oy += (presetGoal.oy - presetLerpRef.current.oy) * 0.06;
    presetLerpRef.current.oz += (presetGoal.oz - presetLerpRef.current.oz) * 0.06;
    presetLerpRef.current.lx += (presetGoal.lx - presetLerpRef.current.lx) * 0.06;
    presetLerpRef.current.ly += (presetGoal.ly - presetLerpRef.current.ly) * 0.06;

    const wide = size.width / Math.max(1, size.height) > 1.15;
    const mobileZPull = wide ? 0 : 3.2;
    const mx = reducedMotion ? 0 : mouseRef.current.x * 0.65;
    const my = reducedMotion ? 0 : mouseRef.current.y * 0.35;

    camera.position.set(
      targetPos.current.x + mx + (wide ? presetLerpRef.current.ox : 0),
      targetPos.current.y - my + (wide ? presetLerpRef.current.oy : 0),
      targetPos.current.z + mobileZPull + (wide ? presetLerpRef.current.oz : 0)
    );
    camera.lookAt(
      targetLook.current.x + (wide ? presetLerpRef.current.lx : 0),
      targetLook.current.y + (wide ? presetLerpRef.current.ly : 0),
      targetLook.current.z
    );
  });

  return (
    <>
      <color attach="background" args={["#111419"]} />
      <fog attach="fog" args={["#111419", 10, 48]} />

      <ambientLight intensity={0.45} color="#F2F4F5" />
      <directionalLight
        position={[6, 14, 10]}
        intensity={1.35}
        color="#F2F4F5"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />

      <Suspense fallback={null}>
        <Environment files="/assets/textures/studio_small_09_1k.hdr" environmentIntensity={0.55} />
      </Suspense>

      <GymArchitecture scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} />
      <GymEquipmentZone />
      <GymAthletes reducedMotion={reducedMotion} />
      <GymSoftwareStage reducedMotion={reducedMotion} />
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

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    onProgress?.(100);
  }, [onProgress]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 44, near: 0.1, far: 160, position: [0, 1.85, 16.8] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.1,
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
