"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const PINK = "#ff66c4";

export type RobotPose = "wave" | "cheer";

function Sparks({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        base: [
          Math.sin(i * 2.1 + 0.4) * 1.05,
          0.5 + Math.cos(i * 1.7) * 0.85,
          Math.sin(i * 3.3) * 0.35,
        ] as [number, number, number],
        phase: i * 1.3,
        speed: 1.1 + (i % 3) * 0.45,
      })),
    [count],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const s = seeds[i];
      if (!s) return;
      const pulse = 0.55 + Math.abs(Math.sin(t * s.speed + s.phase)) * 0.75;
      child.scale.setScalar(pulse);
      child.position.set(s.base[0], s.base[1] + Math.sin(t * 0.9 + s.phase) * 0.12, s.base[2]);
      child.rotation.y = t * 0.9 + s.phase;
      child.rotation.x = t * 0.5;
    });
  });

  return (
    <group ref={group}>
      {seeds.map((s, i) => (
        <mesh key={i} position={s.base}>
          <octahedronGeometry args={[0.085, 0]} />
          <meshStandardMaterial color={PINK} emissive={PINK} emissiveIntensity={1.5} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Robot({ pose }: { pose: RobotPose }) {
  const root = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (root.current) {
      root.current.position.y = Math.sin(t * 1.6) * 0.05;
      root.current.rotation.y = Math.sin(t * 0.5) * 0.16;
    }
    if (pose === "wave") {
      if (armL.current) armL.current.rotation.z = -2.9 + Math.sin(t * 5) * 0.2;
    } else {
      if (armL.current) armL.current.rotation.z = -2.9 + Math.sin(t * 4) * 0.18;
      if (armR.current) armR.current.rotation.z = 2.9 - Math.sin(t * 4) * 0.18;
    }
  });

  const body = useMemo(
    () => new THREE.MeshStandardMaterial({ color: PINK, emissive: PINK, emissiveIntensity: 0.95, roughness: 0.35, metalness: 0.1 }),
    [],
  );
  const dark = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#1b0a16", emissive: PINK, emissiveIntensity: 0.12, roughness: 0.7 }),
    [],
  );

  return (
    <group ref={root}>
      {/* Jambes */}
      <mesh position={[-0.2, -1.05, 0]} material={body}>
        <boxGeometry args={[0.2, 0.95, 0.22]} />
      </mesh>
      <mesh position={[0.2, -1.05, 0]} material={body}>
        <boxGeometry args={[0.2, 0.95, 0.22]} />
      </mesh>
      {/* Torse + écran sombre */}
      <mesh position={[0, 0.05, 0]} material={body}>
        <boxGeometry args={[0.78, 1.15, 0.5]} />
      </mesh>
      <mesh position={[0, 0.12, 0.26]} material={dark}>
        <boxGeometry args={[0.44, 0.74, 0.02]} />
      </mesh>
      {/* « S » néon sur le torse */}
      <mesh position={[0, 0.31, 0.28]} material={body}><boxGeometry args={[0.26, 0.06, 0.02]} /></mesh>
      <mesh position={[-0.1, 0.215, 0.28]} material={body}><boxGeometry args={[0.06, 0.19, 0.02]} /></mesh>
      <mesh position={[0, 0.12, 0.28]} material={body}><boxGeometry args={[0.26, 0.06, 0.02]} /></mesh>
      <mesh position={[0.1, 0.025, 0.28]} material={body}><boxGeometry args={[0.06, 0.19, 0.02]} /></mesh>
      <mesh position={[0, -0.07, 0.28]} material={body}><boxGeometry args={[0.26, 0.06, 0.02]} /></mesh>
      {/* Tête + visière (sans chapeau) */}
      <mesh position={[0, 1.05, 0]} material={body}>
        <boxGeometry args={[0.66, 0.72, 0.58]} />
      </mesh>
      <mesh position={[0, 1.08, 0.3]} material={dark}>
        <boxGeometry args={[0.46, 0.22, 0.02]} />
      </mesh>
      {/* Bras gauche (salut / ovation) */}
      <group ref={armL} position={[-0.47, 0.5, 0]}>
        <mesh position={[0, -0.4, 0]} material={body}>
          <boxGeometry args={[0.17, 0.8, 0.17]} />
        </mesh>
      </group>
      {/* Bras droit */}
      <group ref={armR} position={[0.47, 0.5, 0]}>
        <mesh position={[0, -0.4, 0]} material={body}>
          <boxGeometry args={[0.17, 0.8, 0.17]} />
        </mesh>
      </group>
    </group>
  );
}

export function RobotCanvas({ pose = "wave" }: { pose?: RobotPose }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.6], fov: 42 }}
      gl={{ alpha: true, antialias: true }}
      dpr={[1, 1.5]}
      style={{ width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      <pointLight position={[-3, 1.5, 2.5]} intensity={0.8} color={PINK} />
      <Robot pose={pose} />
      <Sparks count={pose === "cheer" ? 6 : 4} />
    </Canvas>
  );
}