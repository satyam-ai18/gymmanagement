"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";

type ActivityType = "run" | "curl" | "squat";

interface RigInstance {
  root: THREE.Object3D;
  activity: ActivityType;
  phaseOffset: number;
  baseY: number;
  bones: Record<string, THREE.Object3D>;
  restQuats: Record<string, THREE.Quaternion>;
}

const PLACEMENTS: Array<{
  pos: [number, number, number];
  rotY: number;
  activity: ActivityType;
  phaseOffset: number;
  tint: string;
}> = [
  // Runner 1 on Treadmill #2 (facing +X toward treadmill console)
  { pos: [5.65, 0.25, -47.0], rotY: Math.PI / 2, activity: "run", phaseOffset: 0.0, tint: "#75B8CF" },
  // Runner 2 on Treadmill #3 (facing +X toward treadmill console)
  { pos: [5.65, 0.25, -50.0], rotY: Math.PI / 2, activity: "run", phaseOffset: 1.6, tint: "#B9F43A" },
  // Strength Athlete doing Dumbbell Curls near mirrors & dumbbell rack
  { pos: [-3.8, 0.0, -23.0], rotY: -Math.PI / 2, activity: "curl", phaseOffset: 0.4, tint: "#242A32" },
  // Functional Athlete doing Squats near Cardio & Kettlebell Zone
  { pos: [2.4, 0.0, -45.5], rotY: -0.45, activity: "squat", phaseOffset: 0.9, tint: "#75B8CF" },
];

const _euler = new THREE.Euler();
const _deltaQ = new THREE.Quaternion();

function normalizeBoneKey(name: string): string {
  return name.replace(/^mixamorig:?/i, "").toLowerCase();
}

function setBoneOffset(
  inst: RigInstance,
  key: string,
  rx: number,
  ry: number,
  rz: number,
  order: THREE.EulerOrder = "XYZ"
) {
  const bone = inst.bones[key];
  const rest = inst.restQuats[key];
  if (!bone || !rest) return;
  _euler.set(rx, ry, rz, order);
  _deltaQ.setFromEuler(_euler);
  bone.quaternion.copy(rest).multiply(_deltaQ);
}

function createHandDumbbell(): THREE.Group {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.26, 10),
    new THREE.MeshStandardMaterial({ color: "#D1D5DB", metalness: 0.9, roughness: 0.2 })
  );
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  [-0.1, 0.1].forEach((x) => {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.055, 6),
      new THREE.MeshStandardMaterial({ color: "#191E25", roughness: 0.65 })
    );
    plate.rotation.z = Math.PI / 2;
    plate.position.x = x;
    g.add(plate);
  });
  return g;
}

/**
 * Loads the Mixamo-rigged human character GLB (public/assets/3d/athlete-female.glb),
 * normalizes bone names (handling GLTFLoader colon stripping), and drives anatomical
 * skeletal animations for treadmill running, dumbbell curls, and squats.
 */
export function RealHumanAthletes({ reducedMotion }: { reducedMotion: boolean }) {
  const containerRef = useRef<THREE.Group>(null);
  const instancesRef = useRef<RigInstance[]>([]);

  useEffect(() => {
    let disposed = false;
    const container = containerRef.current;
    if (!container) return;

    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    loader.load(
      "/assets/3d/athlete-female.glb",
      (gltf) => {
        if (disposed || !gltf.scene || !container) return;

        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = 1.68 / Math.max(size.y, 0.001);

        PLACEMENTS.forEach((cfg) => {
          const cloned = cloneSkeleton(gltf.scene);
          cloned.scale.setScalar(scale);
          cloned.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
          cloned.rotation.y = cfg.rotY;

          const bones: Record<string, THREE.Object3D> = {};
          const restQuats: Record<string, THREE.Quaternion> = {};

          cloned.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.frustumCulled = false;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (mesh.material instanceof THREE.MeshStandardMaterial) {
                const clonedMat = mesh.material.clone();
                clonedMat.color.lerp(new THREE.Color(cfg.tint), 0.14);
                clonedMat.roughness = Math.max(clonedMat.roughness, 0.55);
                mesh.material = clonedMat;
              }
            }
            if ((obj as THREE.Bone).isBone || obj.name.toLowerCase().includes("mixamorig")) {
              const k = normalizeBoneKey(obj.name);
              bones[k] = obj;
              restQuats[k] = obj.quaternion.clone();
            }
          });

          // Attach dumbbells to hands for the strength curl athlete
          if (cfg.activity === "curl") {
            const lh = bones["lefthand"];
            const rh = bones["righthand"];
            if (lh) {
              const dbL = createHandDumbbell();
              dbL.scale.setScalar(1 / scale);
              lh.add(dbL);
            }
            if (rh) {
              const dbR = createHandDumbbell();
              dbR.scale.setScalar(1 / scale);
              rh.add(dbR);
            }
          }

          container.add(cloned);
          instancesRef.current.push({
            root: cloned,
            activity: cfg.activity,
            phaseOffset: cfg.phaseOffset,
            baseY: cfg.pos[1],
            bones,
            restQuats,
          });
        });
      },
      undefined,
      () => {}
    );

    return () => {
      disposed = true;
      draco.dispose();
      instancesRef.current.forEach((inst) => container.remove(inst.root));
      instancesRef.current = [];
    };
  }, []);

  useFrame(({ clock }) => {
    if (instancesRef.current.length === 0) return;
    const t = reducedMotion ? 0 : clock.getElapsedTime();

    instancesRef.current.forEach((inst) => {
      const p = t + inst.phaseOffset;

      if (inst.activity === "run") {
        const w = p * 6.0;
        const s = Math.sin(w);
        const c = Math.cos(w);
        inst.root.position.y = inst.baseY + Math.abs(Math.sin(w)) * 0.035;

        setBoneOffset(inst, "spine", 0.1, s * 0.05, 0);
        setBoneOffset(inst, "head", -0.08, -s * 0.04, 0);

        // Lower arms straight down to sides (-1.42 / +1.42 in ZYX), swing cleanly forward/back in X
        setBoneOffset(inst, "leftarm", 0.1 - s * 0.42, 0, -1.42, "ZYX");
        setBoneOffset(inst, "leftforearm", 1.15, 0, 0);
        setBoneOffset(inst, "rightarm", 0.1 + s * 0.42, 0, 1.42, "ZYX");
        setBoneOffset(inst, "rightforearm", 1.15, 0, 0);

        // Natural athletic treadmill jog stride (feet stay close to moving belt)
        setBoneOffset(inst, "leftupleg", s * 0.34, 0, 0);
        setBoneOffset(inst, "leftleg", Math.max(0, -c) * 0.58 + 0.1, 0, 0);
        setBoneOffset(inst, "rightupleg", -s * 0.34, 0, 0);
        setBoneOffset(inst, "rightleg", Math.max(0, c) * 0.58 + 0.1, 0, 0);
      } else if (inst.activity === "curl") {
        const w = p * 2.2;
        const curlL = (Math.sin(w) + 1) * 0.5;
        const curlR = (Math.sin(w + Math.PI) + 1) * 0.5;
        setBoneOffset(inst, "spine", 0.04, 0, 0);
        // Arms relaxed down at sides (-1.42 / +1.42 in ZYX), elbows curling cleanly forward
        setBoneOffset(inst, "leftarm", 0.08, 0, -1.42, "ZYX");
        setBoneOffset(inst, "leftforearm", 0.35 + curlL * 1.15, 0, 0);
        setBoneOffset(inst, "rightarm", 0.08, 0, 1.42, "ZYX");
        setBoneOffset(inst, "rightforearm", 0.35 + curlR * 1.15, 0, 0);
      } else if (inst.activity === "squat") {
        const sq = Math.pow((Math.sin(p * 1.6 - Math.PI / 2) + 1) * 0.5, 1.3);
        inst.root.position.y = inst.baseY - sq * 0.34;
        setBoneOffset(inst, "spine", sq * 0.28, 0, 0);
        setBoneOffset(inst, "leftupleg", -sq * 0.88, 0, 0);
        setBoneOffset(inst, "leftleg", sq * 1.08, 0, 0);
        setBoneOffset(inst, "rightupleg", -sq * 0.88, 0, 0);
        setBoneOffset(inst, "rightleg", sq * 1.08, 0, 0);
        // Arms hang straight down at sides at top, reaching cleanly forward in ZYX as hips drop
        setBoneOffset(inst, "leftarm", sq * 0.55, 0, -1.44, "ZYX");
        setBoneOffset(inst, "leftforearm", 0.35, 0, 0);
        setBoneOffset(inst, "rightarm", sq * 0.55, 0, 1.44, "ZYX");
        setBoneOffset(inst, "rightforearm", 0.35, 0, 0);
      }
    });
  });

  return <group ref={containerRef} />;
}
