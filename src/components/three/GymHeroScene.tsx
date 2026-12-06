"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, Environment, Float, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function NormalizedModel({
  url,
  targetSize = 3.2,
  position = [0, 0, 0],
}: {
  url: string;
  targetSize?: number;
  position?: [number, number, number];
}) {
  const { scene } = useGLTF(url);
  const { cloned, scale } = useMemo(() => {
    const c = scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    return { cloned: c, scale: targetSize / maxDim };
  }, [scene, targetSize]);

  return (
    <Center position={position}>
      <primitive object={cloned} scale={scale} />
    </Center>
  );
}

function CameraRig({
  scrollProgress,
  reducedMotion,
}: {
  scrollProgress: number;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(3.8, 2.2, 4.6));

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const angle = scrollProgress * Math.PI * 0.45;
    targetPos.current.set(
      Math.cos(angle) * 4.4 + 0.6,
      2.1 - scrollProgress * 0.4,
      Math.sin(angle) * 4.4 + 1.2
    );
    camera.position.lerp(targetPos.current, Math.min(1, delta * 2.5));
    camera.lookAt(0, 0.2, 0);
  });

  return null;
}

export default function GymHeroScene({
  scrollProgress = 0,
  reducedMotion = false,
}: {
  scrollProgress?: number;
  reducedMotion?: boolean;
}) {
  useEffect(() => {
    useGLTF.preload("/assets/3d/gym-environment.glb");
  }, []);

  const fallbackUI = (
    <div className="w-full h-full relative overflow-hidden rounded-lg border border-[#1F222A] bg-[#111318]">
      <img
        src="/assets/images/gym-interior.webp"
        alt="GymOS 3D Studio Preview"
        className="w-full h-full object-cover opacity-80"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0F] via-transparent to-transparent" />
    </div>
  );

  return (
    <WebGLErrorBoundary fallback={fallbackUI}>
      <div className="w-full h-full rounded-lg overflow-hidden border border-[#1F222A] bg-[#0D0F14]">
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [4.2, 2.2, 4.8], fov: 42, near: 0.1, far: 100 }}
          gl={{ antialias: true, powerPreference: "low-power" }}
        >
          <color attach="background" args={["#0D0F14"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 5]} intensity={1.3} color="#f4f4f5" />
          <pointLight position={[-4, 3, -3]} intensity={0.7} color="#10b981" />

          <Suspense fallback={null}>
            <Environment files="/assets/textures/studio_small_09_1k.hdr" environmentIntensity={0.65} />

            <NormalizedModel url="/assets/3d/gym-environment.glb" targetSize={3.6} position={[0, -0.2, 0]} />

            {!reducedMotion && (
              <>
                <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.45}>
                  <NormalizedModel url="/assets/3d/gym-prop-1.glb" targetSize={0.7} position={[-2.3, 1.1, 0.8]} />
                </Float>
                <Float speed={1.2} rotationIntensity={0.35} floatIntensity={0.4}>
                  <NormalizedModel url="/assets/3d/gym-prop-2.glb" targetSize={0.7} position={[2.3, 1.0, -0.6]} />
                </Float>
              </>
            )}
          </Suspense>

          <CameraRig scrollProgress={scrollProgress} reducedMotion={reducedMotion} />
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate={!reducedMotion}
            autoRotateSpeed={0.65}
            maxPolarAngle={Math.PI / 2}
            minPolarAngle={Math.PI / 4}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
