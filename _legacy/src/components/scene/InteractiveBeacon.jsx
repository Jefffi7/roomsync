import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';

export function InteractiveBeacon({
  position = [0, 1.2, 0],
  active = false,
  hovered = false,
  label = 'Click to sync',
}) {
  const gemRef = useRef();
  const ringRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gemRef.current) {
      gemRef.current.position.y = position[1] + Math.sin(t * 3.2) * 0.08;
      gemRef.current.rotation.y = t * 1.8;
    }
    if (ringRef.current) {
      const pulse = 1 + (Math.sin(t * 3.5) * 0.5 + 0.5) * 0.35;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  if (!active && !hovered) return null;

  return (
    <group>
      {active && (
        <>
          {/* Bobbing golden diamond indicator */}
          <mesh ref={gemRef} position={position} castShadow>
            <octahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial
              color="#E6C46A"
              emissive="#E6C46A"
              emissiveIntensity={0.65}
              roughness={0.25}
              flatShading
            />
          </mesh>

          {/* Soft ring near base */}
          <mesh
            ref={ringRef}
            position={[position[0], 0.03, position[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.38, 0.48, 24]} />
            <meshBasicMaterial color="#E6C46A" transparent opacity={0.75} />
          </mesh>
        </>
      )}

      {(active || hovered) && (
        <Html
          position={[position[0], position[1] + 0.36, position[2]]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md border transition-transform ${
              active
                ? 'bg-[#2A2724] text-[#FAF6EE] border-[#E6C46A]'
                : 'bg-[#FFFDF8]/95 text-[#2A2724] border-[#DFD2B9]'
            }`}
          >
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}
