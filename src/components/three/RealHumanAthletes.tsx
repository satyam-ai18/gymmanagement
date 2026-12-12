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
  bones: Record<string, THREE.Object3D | undefined>;
  restQuats: Record<string, THREE.Quaternion>;
}

const BONE_NAMES = [
  "mixamorig:Hips",
  "mixamorig:Spine",
  "mixamorig:Spine1",
  "mixamorig:Head",
  "mixamorig:LeftArm",
  "mixamorig:LeftForeArm",
  "mixamorig:RightArm",
  "mixamorig:RightForeArm",
  "mixamorig:LeftUpLeg",
  "mixamorig:LeftLeg",
  "mixamorig:LeftFoot",
  "mixamorig:RightUpLeg",
  "mixamorig:RightLeg",
  "mixamorig:RightFoot",
];

const PLACEMENTS: Array<{
  pos: [number, number, number];
  rotY: number;
  activity: ActivityType;
  phaseOffset: number;
  tint: string;
}> = [
  // Runner 1 on Treadmill #2
  { pos: [5.95, 0.25, -47.0], rotY: -Math.PI / 2, activity: "run", phaseOffset: 0.0, tint: "#75B8CF" },
  // Runner 2 on Treadmill #4
  { pos: [5.95, 0.25, -53.0], rotY: -Math.PI / 2, activity: "run", phaseOffset: 1.7, tint: "#B9F43A" },
  // Strength Athlete doing Dumbbell Curls near mirrors & benches
  { pos: [-3.5, 0.0, -23.0], rotY: -Math.PI / 2, activity: "curl", phaseOffset: 0.4, tint: "#242A32" },
  // Functional Athlete doing Squats near Kettlebell Rack
  { pos: [3.4, 0.0, -33.0], rotY: -0.6, activity: "squat", phaseOffset: 0.9, tint: "#75B8CF" },
];

const _euler = new THREE.Euler();
const _deltaQ = new THREE.Quaternion();

function setBoneOffset(
  inst: RigInstance,
  boneName: string,
  rx: number,
  ry: number,
  rz: number
) {
  const bone = inst.bones[boneName];
  const rest = inst.restQuats[boneName];
  if (!bone || !rest) return;
  _euler.set(rx, ry, rz, "XYZ");
  _deltaQ.setFromEuler(_euler);
  bone.quaternion.copy(rest).multiply(_deltaQ);
}

/**
 * Loads the real Mixamo-rigged human character GLB (public/assets/3d/athlete-female.glb),
 * clones it with SkeletonUtils, and drives anatomical skeletal bone rotations for
 * running on treadmills, dumbbell curls, and squats.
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

        // Compute normalized human height (~1.68m)
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = 1.68 / Math.max(size.y, 0.001);

        PLACEMENTS.forEach((cfg) => {
          const cloned = cloneSkeleton(gltf.scene);
          cloned.scale.setScalar(scale);
          cloned.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
          cloned.rotation.y = cfg.rotY;

          cloned.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              if (mesh.material instanceof THREE.MeshStandardMaterial) {
                const clonedMat = mesh.material.clone();
                clonedMat.color.lerp(new THREE.Color(cfg.tint), 0.14);
                clonedMat.roughness = Math.max(clonedMat.roughness, 0.55);
                mesh.material = clonedMat;
              }
            }
          });

          const bones: Record<string, THREE.Object3D | undefined> = {};
          const restQuats: Record<string, THREE.Quaternion> = {};
          BONE_NAMES.forEach((bName) => {
            const found = cloned.getObjectByName(bName);
            if (found) {
              bones[bName] = found;
              restQuats[bName] = found.quaternion.clone();
            }
          });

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
    if (reducedMotion || instancesRef.current.length === 0) return;
    const t = clock.getElapsedTime();

    instancesRef.current.forEach((inst) => {
      const p = t + inst.phaseOffset;

      if (inst.activity === "run") {
        const w = p * 6.4;
        const s = Math.sin(w);
        const c = Math.cos(w);
        inst.root.position.y = inst.baseY + Math.abs(Math.sin(w)) * 0.045;

        setBoneOffset(inst, "mixamorig:Spine", 0.14, s * 0.06, 0);
        setBoneOffset(inst, "mixamorig:Head", -0.1, -s * 0.04, 0);

        // Opposite arm-leg running swing with bent elbows
        setBoneOffset(inst, "mixamorig:LeftArm", 0.15 - s * 0.55, 0, 1.15);
        setBoneOffset(inst, "mixamorig:LeftForeArm", -1.25, 0, 0);
        setBoneOffset(inst, "mixamorig:RightArm", 0.15 + s * 0.55, 0, -1.15);
        setBoneOffset(inst, "mixamorig:RightForeArm", -1.25, 0, 0);

        // Running stride + knee flexion
        setBoneOffset(inst, "mixamorig:LeftUpLeg", s * 0.55, 0, 0);
        setBoneOffset(inst, "mixamorig:LeftLeg", Math.max(0, -c) * 0.85 + 0.12, 0, 0);
        setBoneOffset(inst, "mixamorig:RightUpLeg", -s * 0.55, 0, 0);
        setBoneOffset(inst, "mixamorig:RightLeg", Math.max(0, c) * 0.85 + 0.12, 0, 0);
      } else if (inst.activity === "curl") {
        const w = p * 2.1;
        const curlL = (Math.sin(w) + 1) * 0.5;
        const curlR = (Math.sin(w + Math.PI) + 1) * 0.5;
        setBoneOffset(inst, "mixamorig:Spine", 0.04, 0, 0);
        setBoneOffset(inst, "mixamorig:LeftArm", 0.12, 0, 1.32);
        setBoneOffset(inst, "mixamorig:LeftForeArm", -0.25 - curlL * 1.35, 0, 0);
        setBoneOffset(inst, "mixamorig:RightArm", 0.12, 0, -1.32);
        setBoneOffset(inst, "mixamorig:RightForeArm", -0.25 - curlR * 1.35, 0, 0);
      } else if (inst.activity === "squat") {
        const sq = Math.pow((Math.sin(p * 1.6 - Math.PI / 2) + 1) * 0.5, 1.3);
        inst.root.position.y = inst.baseY - sq * 0.36;
        setBoneOffset(inst, "mixamorig:Spine", sq * 0.34, 0, 0);
        setBoneOffset(inst, "mixamorig:LeftUpLeg", -sq * 0.95, 0, 0);
        setBoneOffset(inst, "mixamorig:LeftLeg", sq * 1.15, 0, 0);
        setBoneOffset(inst, "mixamorig:RightUpLeg", -sq * 0.95, 0, 0);
        setBoneOffset(inst, "mixamorig:RightLeg", sq * 1.15, 0, 0);
        // Arms counterbalance forward as hips drop
        setBoneOffset(inst, "mixamorig:LeftArm", -sq * 0.85, 0, 1.2);
        setBoneOffset(inst, "mixamorig:RightArm", -sq * 0.85, 0, -1.2);
      }
    });
  });

  return <group ref={containerRef} />;
}
