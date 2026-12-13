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

/**
 * Enclosed Commercial Gym Architecture (x: -8 to +8, y: 0 to 5.0, z: +14 to -82)
 * Zero open void: complete walls, acoustic ceiling trusses, linear architectural LEDs,
 * full-height wall mirrors, storefront glass sliding entrance, sprint turf, and reception.
 */
export function GymArchitecture({
  scrollProgressRef,
  reducedMotion,
}: GymArchitectureProps) {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const glbFloorRef = useRef<THREE.Group>(null);
  const innerGateLeftRef = useRef<Array<{ obj: THREE.Object3D; baseX: number }>>([]);
  const innerGateRightRef = useRef<Array<{ obj: THREE.Object3D; baseX: number }>>([]);

  const floorTexture = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load("/assets/textures/rubber_tiles_1k.jpg");
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 84);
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

    // Load real commercial-gym-floor GLB tile assembly into the main strength zone
    gltfLoader.load(
      "/assets/3d/gym-environment.glb",
      (gltf) => {
        if (disposed || !glbFloorRef.current || !gltf.scene) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const scale = 15 / Math.max(size.x, 0.001);
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale + 0.005, -center.z * scale);
        root.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.receiveShadow = true;
            if (mesh.material instanceof THREE.MeshStandardMaterial) {
              mesh.material.color.lerp(new THREE.Color("#1a1e24"), 0.45);
              mesh.material.roughness = 0.78;
            }
          }
          // Capture center interior partition panels so they slide open like a gate on scroll
          const n = obj.name || "";
          if (
            n === "090-mirror-wall-panel" ||
            n === "091-mirror-wall-panel" ||
            n === "092-mirror-wall-panel" ||
            n === "102-wall-clock"
          ) {
            innerGateLeftRef.current.push({ obj, baseX: obj.position.x });
          } else if (
            n === "093-mirror-wall-panel" ||
            n === "094-mirror-wall-panel"
          ) {
            innerGateRightRef.current.push({ obj, baseX: obj.position.x });
          }
        });
        glbFloorRef.current.add(root);
      },
      undefined,
      () => {}
    );

    return () => {
      disposed = true;
      draco.dispose();
      floorTexture.dispose();
      innerGateLeftRef.current = [];
      innerGateRightRef.current = [];
    };
  }, [floorTexture]);

  useFrame(() => {
    const p = scrollProgressRef.current;
    // Outer glass entrance doors (Scene 01 -> 02)
    const openAmount = reducedMotion
      ? 1
      : THREE.MathUtils.clamp((p - 0.03) / 0.65, 0, 1);
    const eased = 1 - Math.pow(1 - openAmount, 3);
    const slideOffset = eased * 2.1;

    if (leftDoorRef.current) leftDoorRef.current.position.x = -1.1 - slideOffset;
    if (rightDoorRef.current) rightDoorRef.current.position.x = 1.1 + slideOffset;

    // Inner workout-zone gate panels (Scene 03 -> 04)
    const innerOpen = reducedMotion
      ? 1
      : THREE.MathUtils.clamp((p - 1.55) / 0.95, 0, 1);
    const innerEased = 1 - Math.pow(1 - innerOpen, 3);
    const innerSlide = innerEased * 2.6;

    innerGateLeftRef.current.forEach(({ obj, baseX }) => {
      obj.position.x = baseX - innerSlide;
    });
    innerGateRightRef.current.forEach(({ obj, baseX }) => {
      obj.position.x = baseX + innerSlide;
    });
  });

  const bayZs = [4, -4, -12, -20, -28, -36, -44, -52, -60, -68, -76];

  return (
    <group>
      {/* MAIN COMMERCIAL RUBBER TILE FLOOR */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -34]} receiveShadow>
        <planeGeometry args={[16.4, 98]} />
        <meshStandardMaterial
          map={floorTexture}
          color="#3b404a"
          roughness={0.8}
          metalness={0.12}
        />
      </mesh>

      {/* REAL GLB FLOOR TILES IN STRENGTH ZONE */}
      <group ref={glbFloorRef} position={[0, 0, -36]} />

      {/* CENTER-RIGHT SPRINT TURF LANE */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.45, 0.012, -40]} receiveShadow>
        <planeGeometry args={[1.85, 52]} />
        <meshStandardMaterial color="#1a3428" roughness={0.92} metalness={0.02} />
      </mesh>
      {[-18, -26, -34, -42, -50, -58, -64].map((tz) => (
        <mesh key={tz} rotation={[-Math.PI / 2, 0, 0]} position={[1.45, 0.015, tz]}>
          <planeGeometry args={[1.75, 0.06]} />
          <meshStandardMaterial color="#9aa6b5" roughness={0.85} />
        </mesh>
      ))}

      {/* LEFT & RIGHT ENCLOSED ARCHITECTURAL WALLS */}
      <mesh position={[-8.1, 2.5, -36]} receiveShadow>
        <boxGeometry args={[0.3, 5.0, 92]} />
        <meshStandardMaterial color="#1a1f26" roughness={0.72} metalness={0.18} />
      </mesh>
      <mesh position={[8.1, 2.5, -36]} receiveShadow>
        <boxGeometry args={[0.3, 5.0, 92]} />
        <meshStandardMaterial color="#1a1f26" roughness={0.72} metalness={0.18} />
      </mesh>

      {/* BACK END ARCHITECTURAL WALL (z = -82) WITH WARM WALNUT SLATS */}
      <mesh position={[0, 2.5, -82]} receiveShadow>
        <boxGeometry args={[16.5, 5.0, 0.4]} />
        <meshStandardMaterial color="#151920" roughness={0.7} metalness={0.2} />
      </mesh>
      {[-6.5, -5.2, -3.9, -2.6, -1.3, 0, 1.3, 2.6, 3.9, 5.2, 6.5].map((bx) => (
        <mesh key={bx} position={[bx, 2.5, -81.72]}>
          <boxGeometry args={[0.2, 4.6, 0.14]} />
          <meshStandardMaterial color="#4a3426" roughness={0.58} metalness={0.15} />
        </mesh>
      ))}

      {/* ACOUSTIC CEILING DECK WITH ARCHITECTURAL SKYLIGHT BAYS */}
      <mesh position={[0, 5.05, -36]}>
        <boxGeometry args={[16.6, 0.2, 92]} />
        <meshStandardMaterial color="#12161d" roughness={0.85} metalness={0.12} />
      </mesh>
      {[-16, -32, -48, -64].map((sz) => (
        <group key={sz} position={[0, 4.93, sz]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[4.8, 3.0]} />
            <meshStandardMaterial
              color="#26201a"
              emissive="#f5cba0"
              emissiveIntensity={0.28}
              roughness={0.35}
            />
          </mesh>
          <pointLight position={[0, -0.5, 0]} color="#ffe6c7" intensity={14} distance={24} />
        </group>
      ))}

      {/* STRUCTURAL STEEL COLUMNS, CEILING TRUSSES & LINEAR LED LIGHTING */}
      {bayZs.map((bz, idx) => (
        <group key={bz} position={[0, 0, bz]}>
          {/* Left & Right Steel I-Beam Columns */}
          <mesh position={[-7.85, 2.5, 0]} castShadow>
            <boxGeometry args={[0.24, 5.0, 0.28]} />
            <meshStandardMaterial color="#242A32" metalness={0.72} roughness={0.35} />
          </mesh>
          <mesh position={[7.85, 2.5, 0]} castShadow>
            <boxGeometry args={[0.24, 5.0, 0.28]} />
            <meshStandardMaterial color="#242A32" metalness={0.72} roughness={0.35} />
          </mesh>
          {/* Ceiling Truss */}
          <mesh position={[0, 4.82, 0]}>
            <boxGeometry args={[16.0, 0.28, 0.26]} />
            <meshStandardMaterial color="#191E25" metalness={0.65} roughness={0.4} />
          </mesh>
          {/* Recessed Linear Warm Architectural Light */}
          <mesh position={[0, 4.66, 0]}>
            <boxGeometry args={[10.5, 0.03, 0.09]} />
            <meshStandardMaterial
              color="#ffe4c4"
              emissive="#ffd6a5"
              emissiveIntensity={0.9}
            />
          </mesh>
          {idx % 2 === 0 && (
            <pointLight position={[0, 4.35, 0]} color="#ffe4c4" intensity={11} distance={20} />
          )}
        </group>
      ))}

      {/* FULL-HEIGHT WALL MIRRORS ALONG LEFT DUMBBELL & RACK WALL */}
      {[-16, -24, -32, -40, -48, -56].map((mz) => (
        <group key={mz} position={[-7.9, 1.95, mz]}>
          <mesh>
            <boxGeometry args={[0.04, 2.9, 7.4]} />
            <meshStandardMaterial
              color="#9cb2c2"
              metalness={0.95}
              roughness={0.07}
            />
          </mesh>
          <mesh position={[0.03, 1.46, 0]}>
            <boxGeometry args={[0.05, 0.05, 7.5]} />
            <meshStandardMaterial color="#242A32" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.03, -1.46, 0]}>
            <boxGeometry args={[0.05, 0.05, 7.5]} />
            <meshStandardMaterial color="#242A32" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* ========================================= */}
      {/* SCENE 01: GLASS STOREFRONT ENTRANCE z=10  */}
      {/* ========================================= */}
      <group position={[0, 0, 10]}>
        {/* Exterior Approach Deck */}
        <mesh position={[0, 0.01, 5]} receiveShadow>
          <boxGeometry args={[16.4, 0.02, 10]} />
          <meshStandardMaterial color="#191E25" roughness={0.85} metalness={0.1} />
        </mesh>

        {/* Left & Right Storefront Glazing Walls */}
        <mesh position={[-5.1, 2.1, 0]}>
          <boxGeometry args={[5.8, 4.2, 0.08]} />
          <meshPhysicalMaterial
            color="#75B8CF"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.1}
            reflectivity={0.9}
          />
        </mesh>
        <mesh position={[5.1, 2.1, 0]}>
          <boxGeometry args={[5.8, 4.2, 0.08]} />
          <meshPhysicalMaterial
            color="#75B8CF"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.1}
            reflectivity={0.9}
          />
        </mesh>

        {/* Gunmetal Portal Frame & Transom Header */}
        <mesh position={[-2.25, 2.2, 0]} castShadow>
          <boxGeometry args={[0.2, 4.4, 0.25]} />
          <meshStandardMaterial color="#242A32" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[2.25, 2.2, 0]} castShadow>
          <boxGeometry args={[0.2, 4.4, 0.25]} />
          <meshStandardMaterial color="#242A32" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 4.45, 0.1]} castShadow>
          <boxGeometry args={[16.2, 0.9, 0.7]} />
          <meshStandardMaterial color="#111419" roughness={0.45} metalness={0.55} />
        </mesh>
        {/* Subtle Muted Lime Branding Fascia Strip */}
        <mesh position={[0, 4.02, 0.46]}>
          <boxGeometry args={[4.4, 0.035, 0.02]} />
          <meshStandardMaterial
            color="#B9F43A"
            emissive="#B9F43A"
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Automatic Glass Sliding Double Doors */}
        <group ref={leftDoorRef} position={[-1.1, 1.95, 0]}>
          <mesh>
            <boxGeometry args={[2.16, 3.8, 0.06]} />
            <meshPhysicalMaterial
              color="#75B8CF"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.12}
              reflectivity={0.92}
              clearcoat={1}
            />
          </mesh>
          <mesh position={[-1.06, 0, 0]}>
            <boxGeometry args={[0.07, 3.84, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[1.06, 0, 0]}>
            <boxGeometry args={[0.05, 3.84, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0.84, 0, 0.09]}>
            <cylinderGeometry args={[0.024, 0.024, 0.95, 16]} />
            <meshStandardMaterial color="#F2F4F5" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>

        <group ref={rightDoorRef} position={[1.1, 1.95, 0]}>
          <mesh>
            <boxGeometry args={[2.16, 3.8, 0.06]} />
            <meshPhysicalMaterial
              color="#75B8CF"
              transparent
              opacity={0.28}
              roughness={0.08}
              metalness={0.12}
              reflectivity={0.92}
              clearcoat={1}
            />
          </mesh>
          <mesh position={[1.06, 0, 0]}>
            <boxGeometry args={[0.07, 3.84, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-1.06, 0, 0]}>
            <boxGeometry args={[0.05, 3.84, 0.1]} />
            <meshStandardMaterial color="#242A32" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[-0.84, 0, 0.09]}>
            <cylinderGeometry args={[0.024, 0.024, 0.95, 16]} />
            <meshStandardMaterial color="#F2F4F5" metalness={0.95} roughness={0.15} />
          </mesh>
        </group>

        <pointLight position={[0, 3.8, 2.5]} color="#F2F4F5" intensity={8} distance={14} />
      </group>

      {/* ========================================= */}
      {/* SCENE 02: RECEPTION & CHECK-IN DESK z=-4  */}
      {/* ========================================= */}
      <group position={[4.2, 0, -4]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 1.1, 4.4]} />
          <meshStandardMaterial color="#4a3426" roughness={0.52} metalness={0.18} />
        </mesh>
        <mesh position={[-0.08, 1.13, 0]} castShadow>
          <boxGeometry args={[1.28, 0.07, 4.56]} />
          <meshStandardMaterial color="#242A32" roughness={0.22} metalness={0.55} />
        </mesh>
        {/* Warm under-counter architectural strip */}
        <mesh position={[-0.57, 0.96, 0]}>
          <boxGeometry args={[0.02, 0.03, 4.2]} />
          <meshStandardMaterial color="#ffd6a5" emissive="#f6c89f" emissiveIntensity={0.9} />
        </mesh>
        <pointLight position={[-1.2, 1.5, 0]} color="#ffe2bd" intensity={7} distance={10} />
        {/* Reception Check-in Tablet */}
        <group position={[-0.42, 1.38, 1.1]} rotation={[0, -0.5, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.36, 0.52]} />
            <meshStandardMaterial color="#111419" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[-0.03, 0, 0]}>
            <planeGeometry args={[0.46, 0.3]} />
            <meshStandardMaterial
              color="#75B8CF"
              emissive="#75B8CF"
              emissiveIntensity={0.35}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
