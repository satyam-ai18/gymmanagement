"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

function Dumbbell({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, 0.34, 14]} />
        <meshStandardMaterial color="#D1D5DB" metalness={0.92} roughness={0.2} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 0.08, 6]} />
          <meshStandardMaterial color="#191E25" metalness={0.2} roughness={0.68} />
        </mesh>
      ))}
    </group>
  );
}

function OlympicBarbell({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 2.2, 20]} />
        <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.86, 0.86].map((side) => (
        <group key={side} position={[side, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.225, 0.225, 0.055, 32]} />
            <meshStandardMaterial color="#111419" metalness={0.22} roughness={0.65} />
          </mesh>
          <mesh position={[side > 0 ? 0.065 : -0.065, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.195, 0.195, 0.045, 32]} />
            <meshStandardMaterial color="#242A32" metalness={0.3} roughness={0.58} />
          </mesh>
          {/* Steel Blue Plate Rim */}
          <mesh position={[side > 0 ? 0.095 : -0.095, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.15, 0.008, 8, 28]} />
            <meshStandardMaterial color="#75B8CF" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function GymEquipmentZone() {
  const prop1Ref = useRef<THREE.Group>(null);
  const prop2Ref = useRef<THREE.Group>(null);

  useEffect(() => {
    let disposed = false;
    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    const mountProp = (url: string, target: THREE.Group | null) => {
      if (!target) return;
      loader.load(
        url,
        (gltf) => {
          if (disposed || !gltf.scene) return;
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const s = 1.65 / Math.max(size.x, size.y, size.z, 0.001);
          root.scale.setScalar(s);
          root.position.set(-center.x * s, -box.min.y * s, -center.z * s);
          target.add(root);
        },
        undefined,
        () => {}
      );
    };

    mountProp("/assets/3d/gym-prop-1.glb", prop1Ref.current);
    mountProp("/assets/3d/gym-prop-2.glb", prop2Ref.current);

    return () => {
      disposed = true;
      draco.dispose();
    };
  }, []);

  return (
    <group position={[0, 0, -34]}>
      {/* ================================= */}
      {/* 1. DUMBBELL RACK (LEFT z=+5)      */}
      {/* ================================= */}
      <group position={[-4.2, 0, 5]} rotation={[0, Math.PI / 2, 0]}>
        {/* Uprights & Rails */}
        {[-1.4, 0, 1.4].map((x) => (
          <mesh key={x} position={[x, 0.52, 0]} castShadow>
            <boxGeometry args={[0.07, 1.04, 0.56]} />
            <meshStandardMaterial color="#191E25" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 0.42, 0.14]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[3.1, 0.05, 0.36]} />
          <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.86, -0.06]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[3.1, 0.05, 0.36]} />
          <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
        </mesh>
        {[-1.1, -0.55, 0, 0.55, 1.1].map((x) => (
          <group key={x}>
            <Dumbbell position={[x, 0.53, 0.15]} />
            <Dumbbell position={[x, 0.97, -0.05]} />
          </group>
        ))}
      </group>

      {/* ================================= */}
      {/* 2. SQUAT RACK + BARBELL (LEFT z=0) */}
      {/* ================================= */}
      <group position={[-3.3, 0, 0]}>
        {/* 4 Heavy Steel Posts */}
        {[
          [-0.65, -0.65],
          [0.65, -0.65],
          [-0.65, 0.65],
          [0.65, 0.65],
        ].map(([x, z], idx) => (
          <mesh key={idx} position={[x, 1.25, z]} castShadow>
            <boxGeometry args={[0.09, 2.5, 0.09]} />
            <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.32} />
          </mesh>
        ))}
        {/* Pull-up Crossbar & Side Braces */}
        <mesh position={[0, 2.42, 0.65]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.38, 16]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.92} roughness={0.2} />
        </mesh>
        {[-0.65, 0.65].map((x) => (
          <mesh key={x} position={[x, 2.42, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 1.38]} />
            <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
        {/* Loaded Barbell on J-Cups */}
        <OlympicBarbell position={[0, 1.48, 0.62]} />
      </group>

      {/* ================================= */}
      {/* 3. EXERCISE BENCH (CENTER-LEFT)   */}
      {/* ================================= */}
      <group position={[-1.4, 0, 2.5]} rotation={[0, 0.25, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.14, 0.4, 1.15]} />
          <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.46, 0.22]} castShadow>
          <boxGeometry args={[0.32, 0.09, 0.42]} />
          <meshStandardMaterial color="#242A32" roughness={0.62} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.56, -0.32]} rotation={[-0.36, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.09, 0.78]} />
          <meshStandardMaterial color="#242A32" roughness={0.62} metalness={0.12} />
        </mesh>
      </group>

      {/* ================================= */}
      {/* 4. DUAL CABLE MACHINE (RIGHT z=-2) */}
      {/* ================================= */}
      <group position={[3.6, 0, -2]} rotation={[0, -0.35, 0]}>
        {/* Left & Right Weight Stack Towers */}
        {[-1.1, 1.1].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <boxGeometry args={[0.42, 2.4, 0.42]} />
              <meshStandardMaterial color="#191E25" metalness={0.7} roughness={0.35} />
            </mesh>
            {/* Steel Weight Plates Stack */}
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[0.28, 1.25, 0.28]} />
              <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.28} />
            </mesh>
          </group>
        ))}
        {/* Top Arch Beam */}
        <mesh position={[0, 2.38, 0]} castShadow>
          <boxGeometry args={[2.55, 0.12, 0.22]} />
          <meshStandardMaterial color="#242A32" metalness={0.78} roughness={0.3} />
        </mesh>
      </group>

      {/* ================================= */}
      {/* 5. COMMERCIAL TREADMILLS (RIGHT)  */}
      {/* ================================= */}
      {[3.8, 5.4].map((zOff, idx) => (
        <group key={idx} position={[3.8, 0, zOff]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Running Deck & Belt */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.88, 0.18, 2.05]} />
            <meshStandardMaterial color="#191E25" metalness={0.55} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.24, 0.06]}>
            <boxGeometry args={[0.68, 0.02, 1.65]} />
            <meshStandardMaterial color="#111419" roughness={0.88} />
          </mesh>
          {/* Uprights */}
          {[-0.38, 0.38].map((x) => (
            <mesh key={x} position={[x, 0.78, -0.78]} rotation={[0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.07, 1.22, 0.1]} />
              <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
            </mesh>
          ))}
          {/* Console Screen */}
          <group position={[0, 1.35, -0.66]} rotation={[-0.45, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.78, 0.42, 0.08]} />
              <meshStandardMaterial color="#111419" metalness={0.65} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.045]}>
              <planeGeometry args={[0.64, 0.28]} />
              <meshStandardMaterial color="#75B8CF" emissive="#75B8CF" emissiveIntensity={0.4} />
            </mesh>
          </group>
        </group>
      ))}

      {/* ================================= */}
      {/* 6. KETTLEBELL RACK (CENTER-RIGHT) */}
      {/* ================================= */}
      <group position={[1.9, 0, 4.5]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[1.4, 0.06, 0.48]} />
          <meshStandardMaterial color="#191E25" metalness={0.7} roughness={0.35} />
        </mesh>
        {[-0.46, 0, 0.46].map((x, idx) => (
          <group key={x} position={[x, 0.56, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.13 + idx * 0.018, 22, 18]} />
              <meshStandardMaterial color="#242A32" metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <torusGeometry args={[0.085, 0.018, 10, 22, Math.PI]} />
              <meshStandardMaterial color={idx === 1 ? "#B9F43A" : "#75B8CF"} metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Local GLB Props */}
      <group ref={prop1Ref} position={[-2.2, 0, -4.5]} />
      <group ref={prop2Ref} position={[2.2, 0, -5.0]} />

      <pointLight position={[0, 4.2, 1]} color="#F2F4F5" intensity={11} distance={22} />
    </group>
  );
}
