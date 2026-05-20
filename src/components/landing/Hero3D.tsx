import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Icosahedron, MeshDistortMaterial, Sphere, TorusKnot, Environment } from "@react-three/drei";
import type { Mesh } from "three";

const SpinningKnot = () => {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.x += dt * 0.25;
      ref.current.rotation.y += dt * 0.35;
    }
  });
  return (
    <Float speed={1.6} rotationIntensity={0.6} floatIntensity={1.2}>
      <TorusKnot ref={ref} args={[0.9, 0.28, 160, 24]} position={[0, 0, 0]}>
        <MeshDistortMaterial
          color="#6366f1"
          emissive="#4338ca"
          emissiveIntensity={0.35}
          distort={0.35}
          speed={2}
          roughness={0.15}
          metalness={0.7}
        />
      </TorusKnot>
    </Float>
  );
};

const FloatingBlob = ({
  position,
  color,
  size = 0.5,
  speed = 1,
}: {
  position: [number, number, number];
  color: string;
  size?: number;
  speed?: number;
}) => (
  <Float speed={speed} rotationIntensity={1.2} floatIntensity={2.2}>
    <Sphere args={[size, 48, 48]} position={position}>
      <MeshDistortMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.25}
        distort={0.45}
        speed={1.8}
        roughness={0.2}
        metalness={0.4}
      />
    </Sphere>
  </Float>
);

const Crystal = ({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) => (
  <Float speed={2} rotationIntensity={2.5} floatIntensity={1.5}>
    <Icosahedron args={[0.35, 0]} position={position}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.4}
        roughness={0.1}
        metalness={0.85}
        flatShading
      />
    </Icosahedron>
  </Float>
);

const Hero3D = () => {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.45} />
          <directionalLight position={[5, 5, 5]} intensity={1.1} color="#a5b4fc" />
          <pointLight position={[-4, -2, -2]} intensity={0.9} color="#22d3ee" />
          <pointLight position={[4, -3, 2]} intensity={0.7} color="#f472b6" />

          <SpinningKnot />

          <FloatingBlob position={[-2.6, 1.2, -1]} color="#22d3ee" size={0.55} speed={1.2} />
          <FloatingBlob position={[2.7, -1.1, -1]} color="#f472b6" size={0.5} speed={1.4} />
          <FloatingBlob position={[2.2, 1.4, -2]} color="#facc15" size={0.35} speed={1.6} />
          <FloatingBlob position={[-2.4, -1.3, -2]} color="#34d399" size={0.4} speed={1.1} />

          <Crystal position={[-1.7, 1.9, 1]} color="#818cf8" />
          <Crystal position={[1.9, -1.7, 1]} color="#06b6d4" />
          <Crystal position={[0, 2.2, 0.5]} color="#a78bfa" />

          <Environment preset="city" />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default Hero3D;
