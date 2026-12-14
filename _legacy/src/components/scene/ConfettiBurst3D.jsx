import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const PARTICLE_COUNT = 26;
const COLORS = ['#E6C46A', '#7FA186', '#FAF6EE', '#C49A76', '#5E8367'];

export function ConfettiBurst3D({ burstEvent }) {
  const groupRef = useRef();
  const particlesRef = useRef([]);
  const activeRef = useRef(false);
  const ageRef = useRef(0);

  useEffect(() => {
    if (!burstEvent) return;
    activeRef.current = true;
    ageRef.current = 0;

    particlesRef.current = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const angle = (i / PARTICLE_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 1.2 + Math.random() * 1.9;
      return {
        x: burstEvent.position[0],
        y: burstEvent.position[1],
        z: burstEvent.position[2],
        vx: Math.cos(angle) * speed,
        vy: 2.2 + Math.random() * 2.1,
        vz: Math.sin(angle) * speed,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        color: COLORS[i % COLORS.length],
      };
    });
  }, [burstEvent]);

  useFrame((_, delta) => {
    if (!activeRef.current || !groupRef.current) return;
    ageRef.current += delta;
    const duration = 1.35;

    if (ageRef.current >= duration) {
      activeRef.current = false;
      groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;
    const progress = ageRef.current / duration;
    const scale = Math.max(0, 1 - progress * progress);

    groupRef.current.children.forEach((mesh, idx) => {
      const p = particlesRef.current[idx];
      if (!p) return;
      p.vy -= 6.5 * delta;
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.z += p.vz * delta;
      p.rx += 6 * delta;
      p.ry += 5 * delta;

      mesh.position.set(p.x, Math.max(0.05, p.y), p.z);
      mesh.rotation.set(p.rx, p.ry, 0);
      mesh.scale.setScalar(scale);
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      {Array.from({ length: PARTICLE_COUNT }, (_, idx) => (
        <mesh key={idx}>
          <boxGeometry args={[0.08, 0.08, 0.03]} />
          <meshStandardMaterial
            color={COLORS[idx % COLORS.length]}
            emissive={COLORS[idx % COLORS.length]}
            emissiveIntensity={0.25}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}
