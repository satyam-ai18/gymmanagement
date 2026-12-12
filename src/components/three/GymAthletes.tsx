"use client";

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

interface GymAthletesProps {
  reducedMotion: boolean;
}

/**
 * Scene 04 — Active Gym Floor (z = -58)
 * Articulated male & female athletes performing natural biomechanical exercise cycles.
 */
export function GymAthletes({ reducedMotion }: GymAthletesProps) {
  // Athlete 1: Male Squatting with Barbell
  const squatTorsoRef = useRef<THREE.Group>(null);
  const squatPelvisRef = useRef<THREE.Group>(null);
  const squatLeftThighRef = useRef<THREE.Group>(null);
  const squatRightThighRef = useRef<THREE.Group>(null);
  const squatLeftShinRef = useRef<THREE.Group>(null);
  const squatRightShinRef = useRef<THREE.Group>(null);
  const squatBarRef = useRef<THREE.Group>(null);

  // Athlete 2: Female Incline Dumbbell Press
  const pressLeftArmRef = useRef<THREE.Group>(null);
  const pressRightArmRef = useRef<THREE.Group>(null);
  const pressLeftForearmRef = useRef<THREE.Group>(null);
  const pressRightForearmRef = useRef<THREE.Group>(null);

  // Athlete 3: Male Running on Treadmill
  const runnerBodyRef = useRef<THREE.Group>(null);
  const runnerLeftLegRef = useRef<THREE.Group>(null);
  const runnerRightLegRef = useRef<THREE.Group>(null);
  const runnerLeftShinRef = useRef<THREE.Group>(null);
  const runnerRightShinRef = useRef<THREE.Group>(null);
  const runnerLeftArmRef = useRef<THREE.Group>(null);
  const runnerRightArmRef = useRef<THREE.Group>(null);

  // Athlete 4: Female Kettlebell Swing
  const kbTorsoRef = useRef<THREE.Group>(null);
  const kbArmsRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();

    // 1. Barbell Squat Cycle (slow eccentric, brief pause, crisp drive)
    const sqPhase = (Math.sin(t * 1.45 - Math.PI / 2) + 1) * 0.5;
    const sqDepth = Math.pow(sqPhase, 1.35);
    const hipDrop = sqDepth * 0.44;

    if (squatPelvisRef.current) squatPelvisRef.current.position.y = 0.96 - hipDrop;
    if (squatTorsoRef.current) squatTorsoRef.current.rotation.x = sqDepth * 0.42;
    if (squatLeftThighRef.current) squatLeftThighRef.current.rotation.x = -sqDepth * 1.18;
    if (squatRightThighRef.current) squatRightThighRef.current.rotation.x = -sqDepth * 1.18;
    if (squatLeftShinRef.current) squatLeftShinRef.current.rotation.x = sqDepth * 1.32;
    if (squatRightShinRef.current) squatRightShinRef.current.rotation.x = sqDepth * 1.32;
    if (squatBarRef.current) squatBarRef.current.position.y = 1.48 - hipDrop;

    // 2. Dumbbell Press Cycle
    const pressWave = (Math.sin(t * 1.8) + 1) * 0.5;
    if (pressLeftArmRef.current) pressLeftArmRef.current.rotation.x = -0.35 - pressWave * 0.65;
    if (pressRightArmRef.current) pressRightArmRef.current.rotation.x = -0.35 - pressWave * 0.65;
    if (pressLeftForearmRef.current) pressLeftForearmRef.current.rotation.x = 0.95 - pressWave * 0.72;
    if (pressRightForearmRef.current) pressRightForearmRef.current.rotation.x = 0.95 - pressWave * 0.72;

    // 3. Treadmill Running Gait Cycle
    const run = t * 5.2;
    const stride = Math.sin(run);
    if (runnerBodyRef.current) runnerBodyRef.current.position.y = 0.24 + Math.abs(Math.sin(run * 2)) * 0.045;
    if (runnerLeftLegRef.current) runnerLeftLegRef.current.rotation.x = stride * 0.55;
    if (runnerRightLegRef.current) runnerRightLegRef.current.rotation.x = -stride * 0.55;
    if (runnerLeftShinRef.current) runnerLeftShinRef.current.rotation.x = Math.max(0, -stride) * 0.75 + 0.15;
    if (runnerRightShinRef.current) runnerRightShinRef.current.rotation.x = Math.max(0, stride) * 0.75 + 0.15;
    if (runnerLeftArmRef.current) runnerLeftArmRef.current.rotation.x = -stride * 0.52;
    if (runnerRightArmRef.current) runnerRightArmRef.current.rotation.x = stride * 0.52;

    // 4. Kettlebell Swing Hip-Hinge
    const kb = Math.sin(t * 2.1);
    const kbUp = (kb + 1) * 0.5;
    if (kbTorsoRef.current) kbTorsoRef.current.rotation.x = (1 - kbUp) * 0.48;
    if (kbArmsRef.current) kbArmsRef.current.rotation.x = -0.25 - kbUp * 1.15;
  });

  return (
    <group position={[0, 0, -58]}>
      {/* ========================================= */}
      {/* ATHLETE 1: MALE SQUATTING AT RACK (LEFT)  */}
      {/* ========================================= */}
      <group position={[-2.9, 0, 1.5]} rotation={[0, 0.4, 0]}>
        {/* Squat Rack Frame */}
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} position={[x, 1.25, -0.22]} castShadow>
            <boxGeometry args={[0.08, 2.5, 0.08]} />
            <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.32} />
          </mesh>
        ))}

        {/* Pelvis / Torso */}
        <group ref={squatPelvisRef} position={[0, 0.96, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.16, 0.2]} />
            <meshStandardMaterial color="#242A32" roughness={0.75} />
          </mesh>

          <group ref={squatTorsoRef} position={[0, 0.1, 0]}>
            {/* Athletic Torso */}
            <mesh position={[0, 0.24, 0]} castShadow>
              <capsuleGeometry args={[0.17, 0.34, 8, 16]} />
              <meshStandardMaterial color="#191E25" roughness={0.68} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.62, 0.02]} castShadow>
              <sphereGeometry args={[0.115, 18, 16]} />
              <meshStandardMaterial color="#C89D7C" roughness={0.65} />
            </mesh>
            {/* Arms holding barbell */}
            {[-0.24, 0.24].map((x) => (
              <mesh key={x} position={[x, 0.42, -0.05]} rotation={[0.4, 0, x < 0 ? 0.35 : -0.35]} castShadow>
                <capsuleGeometry args={[0.045, 0.28, 6, 12]} />
                <meshStandardMaterial color="#C89D7C" roughness={0.65} />
              </mesh>
            ))}
          </group>

          {/* Left Leg */}
          <group ref={squatLeftThighRef} position={[-0.12, -0.04, 0]}>
            <mesh position={[0, -0.21, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.34, 6, 12]} />
              <meshStandardMaterial color="#242A32" roughness={0.75} />
            </mesh>
            <group ref={squatLeftShinRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.21, 0]} castShadow>
                <capsuleGeometry args={[0.052, 0.34, 6, 12]} />
                <meshStandardMaterial color="#C89D7C" roughness={0.65} />
              </mesh>
            </group>
          </group>

          {/* Right Leg */}
          <group ref={squatRightThighRef} position={[0.12, -0.04, 0]}>
            <mesh position={[0, -0.21, 0]} castShadow>
              <capsuleGeometry args={[0.068, 0.34, 6, 12]} />
              <meshStandardMaterial color="#242A32" roughness={0.75} />
            </mesh>
            <group ref={squatRightShinRef} position={[0, -0.44, 0]}>
              <mesh position={[0, -0.21, 0]} castShadow>
                <capsuleGeometry args={[0.052, 0.34, 6, 12]} />
                <meshStandardMaterial color="#C89D7C" roughness={0.65} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Moving Barbell on Shoulders */}
        <group ref={squatBarRef} position={[0, 1.48, -0.04]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 2.0, 16]} />
            <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.18} />
          </mesh>
          {[-0.82, 0.82].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
              <meshStandardMaterial color="#111419" roughness={0.65} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ========================================= */}
      {/* ATHLETE 2: FEMALE INCLINE PRESS (CENTER)  */}
      {/* ========================================= */}
      <group position={[-0.4, 0, -2.5]} rotation={[0, 0.3, 0]}>
        {/* Bench */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.32, 0.08, 1.15]} />
          <meshStandardMaterial color="#191E25" roughness={0.65} />
        </mesh>
        {/* Reclined Athlete */}
        <group position={[0, 0.56, -0.1]} rotation={[-1.1, 0, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <capsuleGeometry args={[0.13, 0.32, 8, 14]} />
            <meshStandardMaterial color="#75B8CF" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.52, 0.02]} castShadow>
            <sphereGeometry args={[0.105, 16, 14]} />
            <meshStandardMaterial color="#D4A688" roughness={0.62} />
          </mesh>
          <group ref={pressLeftArmRef} position={[-0.19, 0.34, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.038, 0.22, 6, 10]} />
              <meshStandardMaterial color="#D4A688" roughness={0.62} />
            </mesh>
            <group ref={pressLeftForearmRef} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.034, 0.2, 6, 10]} />
                <meshStandardMaterial color="#D4A688" roughness={0.62} />
              </mesh>
              <mesh position={[0, -0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.055, 0.055, 0.22, 10]} />
                <meshStandardMaterial color="#191E25" roughness={0.6} />
              </mesh>
            </group>
          </group>
          <group ref={pressRightArmRef} position={[0.19, 0.34, 0]}>
            <mesh position={[0, -0.14, 0]} castShadow>
              <capsuleGeometry args={[0.038, 0.22, 6, 10]} />
              <meshStandardMaterial color="#D4A688" roughness={0.62} />
            </mesh>
            <group ref={pressRightForearmRef} position={[0, -0.26, 0]}>
              <mesh position={[0, -0.12, 0]} castShadow>
                <capsuleGeometry args={[0.034, 0.2, 6, 10]} />
                <meshStandardMaterial color="#D4A688" roughness={0.62} />
              </mesh>
              <mesh position={[0, -0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.055, 0.055, 0.22, 10]} />
                <meshStandardMaterial color="#191E25" roughness={0.6} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* ========================================= */}
      {/* ATHLETE 3: MALE RUNNING ON TREADMILL      */}
      {/* ========================================= */}
      <group position={[3.2, 0, 1.2]} rotation={[0, -0.45, 0]}>
        {/* Treadmill Base */}
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.88, 0.18, 2.0]} />
          <meshStandardMaterial color="#191E25" metalness={0.55} roughness={0.45} />
        </mesh>
        <group ref={runnerBodyRef} position={[0, 0.24, 0.15]}>
          {/* Pelvis & Torso */}
          <mesh position={[0, 0.96, 0]} rotation={[0.12, 0, 0]} castShadow>
            <capsuleGeometry args={[0.16, 0.36, 8, 14]} />
            <meshStandardMaterial color="#242A32" roughness={0.7} />
          </mesh>
          <mesh position={[0, 1.38, -0.06]} castShadow>
            <sphereGeometry args={[0.11, 16, 14]} />
            <meshStandardMaterial color="#B88766" roughness={0.65} />
          </mesh>
          {/* Arms */}
          <group ref={runnerLeftArmRef} position={[-0.22, 1.18, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.042, 0.36, 6, 10]} />
              <meshStandardMaterial color="#B88766" roughness={0.65} />
            </mesh>
          </group>
          <group ref={runnerRightArmRef} position={[0.22, 1.18, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow>
              <capsuleGeometry args={[0.042, 0.36, 6, 10]} />
              <meshStandardMaterial color="#B88766" roughness={0.65} />
            </mesh>
          </group>
          {/* Legs */}
          <group ref={runnerLeftLegRef} position={[-0.11, 0.72, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.062, 0.32, 6, 10]} />
              <meshStandardMaterial color="#111419" roughness={0.78} />
            </mesh>
            <group ref={runnerLeftShinRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.18, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.3, 6, 10]} />
                <meshStandardMaterial color="#B88766" roughness={0.65} />
              </mesh>
            </group>
          </group>
          <group ref={runnerRightLegRef} position={[0.11, 0.72, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.062, 0.32, 6, 10]} />
              <meshStandardMaterial color="#111419" roughness={0.78} />
            </mesh>
            <group ref={runnerRightShinRef} position={[0, -0.4, 0]}>
              <mesh position={[0, -0.18, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.3, 6, 10]} />
                <meshStandardMaterial color="#B88766" roughness={0.65} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* ========================================= */}
      {/* ATHLETE 4: FEMALE KETTLEBELL SWING        */}
      {/* ========================================= */}
      <group position={[1.8, 0, -3.5]} rotation={[0, -0.3, 0]}>
        {[-0.14, 0.14].map((x) => (
          <mesh key={x} position={[x, 0.44, 0]} castShadow>
            <capsuleGeometry args={[0.056, 0.72, 6, 10]} />
            <meshStandardMaterial color="#191E25" roughness={0.75} />
          </mesh>
        ))}
        <group ref={kbTorsoRef} position={[0, 0.88, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <capsuleGeometry args={[0.135, 0.34, 8, 14]} />
            <meshStandardMaterial color="#B9F43A" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.56, 0.02]} castShadow>
            <sphereGeometry args={[0.105, 16, 14]} />
            <meshStandardMaterial color="#D4A688" roughness={0.62} />
          </mesh>
          <group ref={kbArmsRef} position={[0, 0.38, 0.08]}>
            <mesh position={[0, -0.26, 0]} castShadow>
              <capsuleGeometry args={[0.05, 0.42, 6, 10]} />
              <meshStandardMaterial color="#D4A688" roughness={0.62} />
            </mesh>
            {/* Kettlebell */}
            <mesh position={[0, -0.56, 0.04]} castShadow>
              <sphereGeometry args={[0.12, 18, 14]} />
              <meshStandardMaterial color="#242A32" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        </group>
      </group>

      <pointLight position={[0, 4.4, -1]} color="#F2F4F5" intensity={11} distance={24} />
    </group>
  );
}
