"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

interface GymArchitectureProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

export function GymArchitecture({
  scrollProgressRef,
  reducedMotion,
}: GymArchitectureProps) {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const glbAnchorRef = useRef<THREE.Group>(null);

  const floorTexture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load("/assets/textures/rubber_tiles_1k.jpg");
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 65);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    let disposed = false;
    const draco = new DRACOLoader();
    draco.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/"
    );
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(draco);

    gltfLoader.load(
      "/assets/3d/gym-environment.glb",
      (gltf) => {
        if (disposed || !glbAnchorRef.current || !gltf.scene) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const scale = 28 / Math.max(size.x, size.y, size.z, 0.001);
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.receiveShadow = true;
            if (mesh.material instanceof THREE.MeshStandardMaterial) {
              mesh.material.color.lerp(new THREE.Color("#191E25"), 0.5);
              mesh.material.roughness = Math.max(mesh.material.roughness, 0.45);
            }
          }
        });
        glbAnchorRef.current.add(root);
      },
      undefined,
      () => {
        // Architectural geometry below remains complete without external GLB
      }
    );

    return () => {
      disposed = true;
      draco.dispose();
      floorTexture.dispose();
    };
  }, [floorTexture]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    // Scene 01 -> 02: Glass entrance doors slide open smoothly between progress 0.04 and 0.72
    const openAmount = reducedMotion
      ? 1
      : THREE.MathUtils.clamp((p - 0.03) / 0.65, 0, 1);
    const eased = 1 - Math.pow(1 - openAmount, 3);
    const slideOffset = eased * 2.15;

    if (leftDoorRef.current) {
      leftDoorRef.current.position.x = -1.1 - slideOffset;
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.position.x = 1.1 + slideOffset;
    }
  });

  return (
    <group>
      {/* Continuous Commercial Rubber Tile Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -60]}
        receiveShadow
      >
        <planeGeometry args={[28, 175]} />
        <meshStandardMaterial
          map={floorTexture}
          color="#4f5663"
          roughness={0.78}
          metalness={0.14}
        />
      </mesh>

      {/* =========================== */}
      {/* SCENE 01: GYM ENTRANCE z=10 */}
      {/* =========================== */}
      <group position={[0, 0, 10]}>
        {/* Exterior Stone Approach Deck */}
        <mesh position={[0, 0.01, 4]} receiveShadow>
          <boxGeometry args={[14, 0.02, 8]} />
          <meshStandardMaterial color="#191E25" roughness={0.85} metalness={0.1} />
        </mesh>

        {/* Left & Right Architectural Portal Columns */}
        <mesh position={[-3.3, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 4.8, 1.1]} />
          <meshStandardMaterial color="#191E25" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[3.3, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 4.8, 1.1]} />
          <meshStandardMaterial color="#191E25" roughness={0.55} metalness={0.35} />
        </mesh>

        {/* Portal Header Canopy + Illuminated GYMTRIX Architectural Fascia */}
        <mesh position={[0, 4.35, 0.15]} castShadow receiveShadow>
          <boxGeometry args={[8.2, 0.9, 1.5]} />
          <meshStandardMaterial color="#111419" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Subtle Muted Lime Architectural Trim Strip */}
        <mesh position={[0, 3.92, 0.91]}>
          <boxGeometry args={[5.4, 0.04, 0.03]} />
          <meshStandardMaterial
            color="#B9F43A"
            emissive="#B9F43A"
            emissiveIntensity={0.65}
            roughness={0.3}
          />
        </mesh>

        {/* Automatic Glass Sliding Double Doors */}
        {/* Left Door */}
        <group ref={leftDoorRef} position={[-1.1, 1.9, 0]}>
          <mesh>
            <boxGeometry args={[2.16, 3.7, 0.06]} />
            <meshPhysicalMaterial
              color="#75B8CF"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.15}
              reflectivity={0.9}
              clearcoat={1}
            />
          </mesh>
          {/* Aluminum Mullion Frame */}
          <mesh position={[-1.06, 0, 0]}>
            <boxGeometry args={[0.08, 3.76, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[1.06, 0, 0]}>
            <boxGeometry args={[0.06, 3.76, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Brushed Steel Door Handle */}
          <mesh position={[0.82, 0, 0.09]}>
            <cylinderGeometry args={[0.025, 0.025, 0.9, 16]} />
            <meshStandardMaterial color="#F2F4F5" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>

        {/* Right Door */}
        <group ref={rightDoorRef} position={[1.1, 1.9, 0]}>
          <mesh>
            <boxGeometry args={[2.16, 3.7, 0.06]} />
            <meshPhysicalMaterial
              color="#75B8CF"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.15}
              reflectivity={0.9}
              clearcoat={1}
            />
          </mesh>
          <mesh position={[1.06, 0, 0]}>
            <boxGeometry args={[0.08, 3.76, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-1.06, 0, 0]}>
            <boxGeometry args={[0.06, 3.76, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.82, 0, 0.09]}>
            <cylinderGeometry args={[0.025, 0.025, 0.9, 16]} />
            <meshStandardMaterial color="#F2F4F5" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>

        {/* Warm Entrance Interior Spot */}
        <pointLight position={[0, 3.6, 2.2]} color="#F2F4F5" intensity={8} distance={14} />
      </group>

      {/* ========================================= */}
      {/* SCENE 02: CORRIDOR, RECEPTION & MIRRORS   */}
      {/* ========================================= */}
      <group position={[0, 0, -10]}>
        {/* Architectural Ceiling Baffles + Linear LED Fixtures */}
        {[-6, -2, 2, 6, -12, -18, -24, -30, -38, -46, -54].map((zPos, i) => (
          <group key={zPos} position={[0, 4.7, zPos]}>
            <mesh>
              <boxGeometry args={[14, 0.25, 0.35]} />
              <meshStandardMaterial color="#191E25" roughness={0.6} metalness={0.3} />
            </mesh>
            <mesh position={[0, -0.14, 0]}>
              <boxGeometry args={[8.5, 0.03, 0.08]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? "#75B8CF" : "#F2F4F5"}
                emissive={i % 3 === 0 ? "#75B8CF" : "#F2F4F5"}
                emissiveIntensity={0.85}
              />
            </mesh>
          </group>
        ))}

        {/* Left Wall Architectural Mirrors */}
        {[-4, 2, 8].map((zOff) => (
          <group key={zOff} position={[-6.8, 2.1, zOff]}>
            <mesh>
              <boxGeometry args={[0.08, 3.2, 4.4]} />
              <meshStandardMaterial
                color="#75B8CF"
                metalness={0.92}
                roughness={0.08}
                opacity={0.42}
                transparent
              />
            </mesh>
            <mesh position={[0.02, 0, 0]}>
              <boxGeometry args={[0.04, 3.3, 4.5]} />
              <meshStandardMaterial color="#242A32" metalness={0.7} roughness={0.3} wireframe />
            </mesh>
          </group>
        ))}

        {/* Right Side: Reception Desk & Gate QR Terminal */}
        <group position={[3.6, 0, -2]}>
          {/* Desk Base */}
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.2, 1.1, 3.8]} />
            <meshStandardMaterial color="#191E25" roughness={0.45} metalness={0.3} />
          </mesh>
          {/* Stone Countertop */}
          <mesh position={[-0.08, 1.12, 0]} castShadow>
            <boxGeometry args={[1.38, 0.08, 3.95]} />
            <meshStandardMaterial color="#242A32" roughness={0.25} metalness={0.5} />
          </mesh>
          {/* Gate QR Kiosk Tablet Stand */}
          <group position={[-0.45, 1.48, 0.9]} rotation={[0, -0.5, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.06, 0.42, 0.62]} />
              <meshStandardMaterial color="#111419" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[-0.035, 0, 0]}>
              <planeGeometry args={[0.54, 0.34]} />
              <meshStandardMaterial
                color="#B9F43A"
                emissive="#B9F43A"
                emissiveIntensity={0.45}
              />
            </mesh>
          </group>
        </group>

        <pointLight position={[0, 4.1, -2]} color="#F2F4F5" intensity={10} distance={18} />
      </group>

      {/* Optional Real GLB Architectural Framing */}
      <group ref={glbAnchorRef} position={[0, 0, -34]} />
    </group>
  );
}
