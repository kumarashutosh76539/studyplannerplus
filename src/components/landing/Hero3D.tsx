import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Icosahedron, MeshDistortMaterial, Sphere, TorusKnot } from "@react-three/drei";
import type { Mesh } from "three";

type Breakpoint = "mobile" | "tablet" | "desktop";

const useBreakpoint = (): Breakpoint => {
  const [bp, setBp] = useState<Breakpoint>(() => {
    if (typeof window === "undefined") return "desktop";
    const w = window.innerWidth;
    return w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
  });
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setBp(w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop");
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return bp;
};

const SpinningKnot = ({ scale }: { scale: number }) => {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.x += dt * 0.25;
      ref.current.rotation.y += dt * 0.35;
    }
  });
  return (
    <Float speed={1.6} rotationIntensity={0.6} floatIntensity={1.2}>
      <TorusKnot ref={ref} args={[0.9, 0.28, 160, 24]} position={[0, 0, 0]} scale={scale}>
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
  scale = 1,
}: {
  position: [number, number, number];
  color: string;
  scale?: number;
}) => (
  <Float speed={2} rotationIntensity={2.5} floatIntensity={1.5}>
    <Icosahedron args={[0.35, 0]} position={position} scale={scale}>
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
  const bp = useBreakpoint();

  // Responsive tuning — pull objects toward edges on small screens so the
  // hero copy stays readable, and pull the camera back for wider FOV feel.
  const cfg = {
    mobile: {
      camZ: 6.4,
      fov: 55,
      knotScale: 0.55,
      crystalScale: 0.75,
      blobScale: 0.78,
      // x-positions get pushed further out so center stays clear
      spread: 1.55,
      // y-positions pushed up/down to leave middle band empty for text
      vertical: 1.55,
    },
    tablet: {
      camZ: 5.6,
      fov: 50,
      knotScale: 0.8,
      crystalScale: 0.9,
      blobScale: 0.9,
      spread: 1.25,
      vertical: 1.2,
    },
    desktop: {
      camZ: 5,
      fov: 45,
      knotScale: 1,
      crystalScale: 1,
      blobScale: 1,
      spread: 1,
      vertical: 1,
    },
  }[bp];

  const s = cfg.spread;
  const v = cfg.vertical;

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, cfg.camZ], fov: cfg.fov }}
        dpr={[1, bp === "mobile" ? 1.25 : 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.45} />
          <directionalLight position={[5, 5, 5]} intensity={1.1} color="#a5b4fc" />
          <pointLight position={[-4, -2, -2]} intensity={0.9} color="#22d3ee" />
          <pointLight position={[4, -3, 2]} intensity={0.7} color="#f472b6" />

          <SpinningKnot scale={cfg.knotScale} />

          <FloatingBlob position={[-2.6 * s, 1.2 * v, -1]} color="#22d3ee" size={0.55 * cfg.blobScale} speed={1.2} />
          <FloatingBlob position={[2.7 * s, -1.1 * v, -1]} color="#f472b6" size={0.5 * cfg.blobScale} speed={1.4} />
          <FloatingBlob position={[2.2 * s, 1.4 * v, -2]} color="#facc15" size={0.35 * cfg.blobScale} speed={1.6} />
          <FloatingBlob position={[-2.4 * s, -1.3 * v, -2]} color="#34d399" size={0.4 * cfg.blobScale} speed={1.1} />

          <Crystal position={[-1.7 * s, 1.9 * v, 1]} color="#818cf8" scale={cfg.crystalScale} />
          <Crystal position={[1.9 * s, -1.7 * v, 1]} color="#06b6d4" scale={cfg.crystalScale} />
          {bp !== "mobile" && (
            <Crystal position={[0, 2.2 * v, 0.5]} color="#a78bfa" scale={cfg.crystalScale} />
          )}

          {/* Removed drei <Environment preset="city" /> — it fetches an HDR from a CDN that fails behind some networks. Scene lighting is handled by the lights elsewhere in the Canvas. */}
        </Suspense>
      </Canvas>
    </div>
  );
};

export default Hero3D;
