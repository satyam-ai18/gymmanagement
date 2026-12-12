"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface GymSoftwareStageProps {
  reducedMotion: boolean;
}

/**
 * Scenes 05, 06 & 07 (z = -82 to -126):
 * Transitions from physical gym architecture into floating software showcase monoliths & monitor rig.
 */
export function GymSoftwareStage({ reducedMotion }: GymSoftwareStageProps) {
  const monitorRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion || !monitorRef.current) return;
    const t = clock.getElapsedTime();
    monitorRef.current.position.y = 1.9 + Math.sin(t * 0.9) * 0.06;
    monitorRef.current.rotation.y = Math.sin(t * 0.4) * 0.04;
  });

  return (
    <group>
      {/* SCENE 05: ARCHITECTURAL MODULE PILLARS (z = -82) */}
      <group position={[0, 0, -82]}>
        {[-4.2, -2.1, 2.1, 4.2].map((x, idx) => (
          <group key={x} position={[x, 1.8, (idx % 2) * -2.5]}>
            <mesh castShadow>
              <boxGeometry args={[0.9, 3.2, 0.14]} />
              <meshPhysicalMaterial
                color="#191E25"
                roughness={0.22}
                metalness={0.65}
                clearcoat={0.8}
              />
            </mesh>
            <mesh position={[0, 1.52, 0.08]}>
              <boxGeometry args={[0.68, 0.03, 0.02]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? "#75B8CF" : "#B9F43A"}
                emissive={idx % 2 === 0 ? "#75B8CF" : "#B9F43A"}
                emissiveIntensity={0.65}
              />
            </mesh>
          </group>
        ))}
        <pointLight position={[0, 4.2, 0]} color="#75B8CF" intensity={9} distance={22} />
      </group>

      {/* SCENE 06: FLOATING ARCHITECTURAL MONITOR RIG (z = -104) */}
      <group position={[0, 0, -104]}>
        <group ref={monitorRef} position={[2.2, 1.9, 0]} rotation={[0, -0.22, 0]}>
          {/* Outer Aluminum Chassis */}
          <mesh castShadow>
            <boxGeometry args={[4.4, 2.55, 0.12]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.24} />
          </mesh>
          {/* Screen Glass */}
          <mesh position={[0, 0, 0.065]}>
            <planeGeometry args={[4.18, 2.34]} />
            <meshStandardMaterial
              color="#111419"
              emissive="#191E25"
              emissiveIntensity={0.6}
              roughness={0.18}
              metalness={0.25}
            />
          </mesh>
          {/* Subtle Architectural UI Grid Lines inside 3D Monitor */}
          <mesh position={[-1.4, 0.72, 0.07]}>
            <planeGeometry args={[1.1, 0.45]} />
            <meshStandardMaterial color="#75B8CF" emissive="#75B8CF" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0.1, 0.72, 0.07]}>
            <planeGeometry args={[1.6, 0.45]} />
            <meshStandardMaterial color="#242A32" emissive="#75B8CF" emissiveIntensity={0.15} />
          </mesh>
          <mesh position={[1.45, 0.72, 0.07]}>
            <planeGeometry args={[0.8, 0.45]} />
            <meshStandardMaterial color="#B9F43A" emissive="#B9F43A" emissiveIntensity={0.45} />
          </mesh>
          {/* Pedestal Arm */}
          <mesh position={[0, -1.65, -0.15]}>
            <cylinderGeometry args={[0.08, 0.14, 0.9, 16]} />
            <meshStandardMaterial color="#191E25" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>
        <pointLight position={[1.5, 4.0, 3]} color="#F2F4F5" intensity={10} distance={20} />
      </group>

      {/* SCENE 07: FINAL GALLERY ARCH (z = -124) */}
      <group position={[0, 0, -124]}>
        <mesh position={[0, 2.4, -3]} receiveShadow>
          <boxGeometry args={[12, 4.8, 0.4]} />
          <meshStandardMaterial color="#111419" roughness={0.65} metalness={0.25} />
        </mesh>
        <mesh position={[0, 2.5, -2.76]}>
          <ringGeometry args={[1.35, 1.4, 64]} />
          <meshStandardMaterial
            color="#75B8CF"
            emissive="#75B8CF"
            emissiveIntensity={0.45}
          />
        </mesh>
        <pointLight position={[0, 3.8, 1]} color="#75B8CF" intensity={8} distance={18} />
      </group>
    </group>
  );
}
