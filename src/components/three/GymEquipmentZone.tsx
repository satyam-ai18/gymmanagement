"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

function HexDumbbell({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.34, 12]} />
        <meshStandardMaterial color="#D1D5DB" metalness={0.92} roughness={0.2} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.082, 0.082, 0.085, 6]} />
          <meshStandardMaterial color="#191E25" metalness={0.2} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function OlympicBarbell({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.017, 0.017, 2.2, 18]} />
        <meshStandardMaterial color="#E5E7EB" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.86, 0.86].map((side) => (
        <group key={side} position={[side, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.225, 0.225, 0.05, 28]} />
            <meshStandardMaterial color="#111419" metalness={0.2} roughness={0.68} />
          </mesh>
          <mesh position={[side > 0 ? 0.06 : -0.06, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.195, 0.195, 0.042, 28]} />
            <meshStandardMaterial color="#242A32" metalness={0.3} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DumbbellRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      {[-2.2, -0.75, 0.75, 2.2].map((x) => (
        <mesh key={x} position={[x, 0.54, 0]} castShadow>
          <boxGeometry args={[0.07, 1.08, 0.58]} />
          <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
        </mesh>
      ))}
      {[0.38, 0.74, 1.06].map((y, tier) => (
        <group key={tier}>
          <mesh position={[0, y, 0.16 - tier * 0.12]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[4.7, 0.045, 0.32]} />
            <meshStandardMaterial color="#242A32" metalness={0.76} roughness={0.3} />
          </mesh>
          {[-1.95, -1.3, -0.65, 0, 0.65, 1.3, 1.95].map((dx, i) => (
            <HexDumbbell
              key={dx}
              position={[dx, y + 0.1, 0.16 - tier * 0.12]}
              scale={0.85 + (2 - tier) * 0.1 + i * 0.02}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

function SquatRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      {[
        [-0.65, -0.65],
        [0.65, -0.65],
        [-0.65, 0.65],
        [0.65, 0.65],
      ].map(([x, z], idx) => (
        <mesh key={idx} position={[x, 1.25, z]} castShadow>
          <boxGeometry args={[0.09, 2.5, 0.09]} />
          <meshStandardMaterial color="#191E25" metalness={0.78} roughness={0.32} />
        </mesh>
      ))}
      <mesh position={[0, 2.42, 0.65]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, 1.38, 16]} />
        <meshStandardMaterial color="#D1D5DB" metalness={0.92} roughness={0.2} />
      </mesh>
      {[-0.65, 0.65].map((x) => (
        <mesh key={x} position={[x, 2.42, 0]} castShadow>
          <boxGeometry args={[0.08, 0.08, 1.38]} />
          <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <OlympicBarbell position={[0, 1.48, 0.62]} />
    </group>
  );
}

function AdjustableBench({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.14, 0.36, 1.15]} />
        <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.42, 0.24]} castShadow>
        <boxGeometry args={[0.32, 0.08, 0.42]} />
        <meshStandardMaterial color="#242A32" roughness={0.62} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.52, -0.32]} rotation={[-0.32, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.08, 0.78]} />
        <meshStandardMaterial color="#242A32" roughness={0.62} metalness={0.12} />
      </mesh>
    </group>
  );
}

function WeightPlateTree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.12, 1.24, 0.12]} />
        <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.65, 0.06, 0.65]} />
        <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.35} />
      </mesh>
      {[0.32, 0.72, 1.05].map((y, i) => (
        <group key={y} position={[0, y, 0]}>
          {[-0.18, 0.18].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.21 - i * 0.03, 0.21 - i * 0.03, 0.1, 24]} />
              <meshStandardMaterial color="#111419" roughness={0.68} metalness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Treadmill({
  position,
  beltTexture,
}: {
  position: [number, number, number];
  beltTexture: THREE.Texture;
}) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.18, 2.05]} />
        <meshStandardMaterial color="#191E25" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.24, 0.06]}>
        <boxGeometry args={[0.68, 0.02, 1.65]} />
        <meshStandardMaterial map={beltTexture} color="#404752" roughness={0.86} />
      </mesh>
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0.78, -0.78]} rotation={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.07, 1.22, 0.1]} />
          <meshStandardMaterial color="#242A32" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <group position={[0, 1.35, -0.66]} rotation={[-0.45, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.78, 0.42, 0.08]} />
          <meshStandardMaterial color="#111419" metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[0.64, 0.28]} />
          <meshStandardMaterial color="#1c2a35" emissive="#75B8CF" emissiveIntensity={0.28} />
        </mesh>
      </group>
    </group>
  );
}

function StationaryBike({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[0.52, 0.08, 1.15]} />
        <meshStandardMaterial color="#191E25" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Heavy Flywheel */}
      <mesh position={[0, 0.42, -0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.08, 24]} />
        <meshStandardMaterial color="#242A32" metalness={0.82} roughness={0.28} />
      </mesh>
      {/* Seat Post & Saddle */}
      <mesh position={[0, 0.56, 0.32]} rotation={[-0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.06, 0.9, 0.08]} />
        <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.02, 0.36]} castShadow>
        <boxGeometry args={[0.22, 0.07, 0.28]} />
        <meshStandardMaterial color="#111419" roughness={0.65} />
      </mesh>
      {/* Handlebar Stem */}
      <mesh position={[0, 0.65, -0.35]} rotation={[0.2, 0, 0]} castShadow>
        <boxGeometry args={[0.06, 0.96, 0.08]} />
        <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.12, -0.26]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.48, 12]} />
        <meshStandardMaterial color="#D1D5DB" metalness={0.85} roughness={0.25} />
      </mesh>
    </group>
  );
}

function LegPressMachine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[1.05, 0.2, 2.1]} />
        <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
      </mesh>
      {/* Angled Guide Rails */}
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0.85, -0.15]} rotation={[0.68, 0, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 1.85, 12]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.92} roughness={0.2} />
        </mesh>
      ))}
      {/* Footplate Sled */}
      <mesh position={[0, 1.15, -0.35]} rotation={[-0.7, 0, 0]} castShadow>
        <boxGeometry args={[0.78, 0.56, 0.08]} />
        <meshStandardMaterial color="#242A32" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Seat & Backrest */}
      <mesh position={[0, 0.58, 0.62]} rotation={[-0.45, 0, 0]} castShadow>
        <boxGeometry args={[0.52, 0.12, 0.85]} />
        <meshStandardMaterial color="#111419" roughness={0.65} />
      </mesh>
    </group>
  );
}

function ChestPressMachine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.95, -0.45]} castShadow>
        <boxGeometry args={[0.58, 1.9, 0.45]} />
        <meshStandardMaterial color="#191E25" metalness={0.74} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.46, 0.35]} castShadow>
        <boxGeometry args={[0.38, 0.1, 0.46]} />
        <meshStandardMaterial color="#242A32" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.92, 0.14]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.36, 0.78, 0.1]} />
        <meshStandardMaterial color="#242A32" roughness={0.62} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 1.05, 0.25]} castShadow>
          <boxGeometry args={[0.06, 0.85, 0.08]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function KettlebellRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[1.8, 0.06, 0.5]} />
        <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[1.8, 0.06, 0.44]} />
        <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
      </mesh>
      {[-0.65, -0.22, 0.22, 0.65].map((x, idx) => (
        <group key={x}>
          <group position={[x, 0.57, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.125 + idx * 0.01, 18, 14]} />
              <meshStandardMaterial color="#242A32" metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.13, 0]}>
              <torusGeometry args={[0.08, 0.016, 8, 20, Math.PI]} />
              <meshStandardMaterial color="#75B8CF" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
          <group position={[x, 0.96, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.1 + idx * 0.008, 18, 14]} />
              <meshStandardMaterial color="#191E25" metalness={0.65} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <torusGeometry args={[0.065, 0.014, 8, 18, Math.PI]} />
              <meshStandardMaterial color="#B9F43A" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

/**
 * Dense, Realistic Commercial Gym Floor (z = -16 to -72)
 */
export function GymEquipmentZone({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const prop1Ref = useRef<THREE.Group>(null);
  const prop2Ref = useRef<THREE.Group>(null);

  const beltTexture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#14181e";
      ctx.fillRect(0, 0, 64, 128);
      ctx.fillStyle = "#2b323d";
      for (let y = 0; y < 128; y += 16) {
        ctx.fillRect(4, y, 56, 3);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 7);
    return tex;
  }, []);

  useFrame((_, delta) => {
    if (!reducedMotion) {
      beltTexture.offset.y -= delta * 1.45;
    }
  });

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
          const s = 0.55 / Math.max(size.x, size.y, size.z, 0.001);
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
    <group>
      {/* LEFT WALL: 2 LONG 3-TIER DUMBBELL RACKS + 4 BENCHES */}
      <DumbbellRack position={[-6.7, 0, -20]} />
      <DumbbellRack position={[-6.7, 0, -28]} />
      <AdjustableBench position={[-4.2, 0, -19]} rotationY={1.3} />
      <AdjustableBench position={[-4.2, 0, -23]} rotationY={1.3} />
      <AdjustableBench position={[-4.2, 0, -27]} rotationY={1.3} />
      <AdjustableBench position={[-4.2, 0, -31]} rotationY={1.3} />

      {/* LEFT-CENTER STRENGTH BAY: 3 SQUAT RACKS + WEIGHT PLATE TREES */}
      <SquatRack position={[-5.6, 0, -40]} />
      <WeightPlateTree position={[-5.6, 0, -44]} />
      <SquatRack position={[-5.6, 0, -48]} />
      <WeightPlateTree position={[-5.6, 0, -52]} />
      <SquatRack position={[-5.6, 0, -56]} />

      {/* CENTER-RIGHT: CABLE CROSSOVER + KETTLEBELL RACKS */}
      <group position={[4.5, 0, -24]} rotation={[0, -Math.PI / 2, 0]}>
        {[-1.5, 1.5].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 1.22, 0]} castShadow>
              <boxGeometry args={[0.45, 2.44, 0.45]} />
              <meshStandardMaterial color="#191E25" metalness={0.72} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[0.28, 1.25, 0.28]} />
              <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.28} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.4, 0]} castShadow>
          <boxGeometry args={[3.4, 0.12, 0.24]} />
          <meshStandardMaterial color="#242A32" metalness={0.78} roughness={0.3} />
        </mesh>
      </group>

      <KettlebellRack position={[4.8, 0, -31]} />
      <KettlebellRack position={[4.8, 0, -35]} />

      {/* RIGHT WALL: CHEST PRESS, 2 STATIONARY BIKES & 5 MOVING TREADMILLS */}
      <ChestPressMachine position={[5.6, 0, -19]} />
      <StationaryBike position={[5.8, 0, -39]} />
      <StationaryBike position={[5.8, 0, -41.2]} />
      {[-44, -47, -50, -53, -56].map((tz) => (
        <Treadmill key={tz} position={[5.8, 0, tz]} beltTexture={beltTexture} />
      ))}

      {/* LEFT-BACK: LEG PRESS MACHINE */}
      <LegPressMachine position={[-5.4, 0, -61]} />

      {/* SPRINT TURF PUSH SLED */}
      <group position={[1.45, 0.02, -52]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.72, 0.08, 1.05]} />
          <meshStandardMaterial color="#191E25" metalness={0.75} roughness={0.35} />
        </mesh>
        {[-0.25, 0.25].map((x) => (
          <mesh key={x} position={[x, 0.52, -0.35]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.92, 12]} />
            <meshStandardMaterial color="#242A32" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* REAL GLB DUMBBELL PROPS ON FLOOR NEAR BENCH */}
      <group ref={prop1Ref} position={[-3.3, 0, -21]} />
      <group ref={prop2Ref} position={[-3.3, 0, -25]} />
    </group>
  );
}
