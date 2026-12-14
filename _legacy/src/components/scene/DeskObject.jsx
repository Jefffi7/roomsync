import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';

export function DeskObject({
  status,
  isFocused,
  progressRatio,
  onInteract,
  position = [1.5, 0, -2.18],
  rotationY = 0,
  lampOn = true,
  onToggleLamp,
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef();
  const clutterRef = useRef();
  const neatItemsRef = useRef();
  const lampGlowRef = useRef();
  const animProgress = useRef(status === 'completed' ? 1 : 0);

  const isCompleted = status === 'completed';
  const isReady = status === 'ready_for_virtual';

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    const target = isCompleted ? 1 : 0;
    animProgress.current = THREE.MathUtils.lerp(
      animProgress.current,
      target,
      Math.min(1, delta * 5.5)
    );
    const p = animProgress.current;

    if (clutterRef.current) {
      clutterRef.current.visible = p < 0.96;
      const scale = Math.max(0.001, 1 - p);
      clutterRef.current.scale.setScalar(scale);
      clutterRef.current.position.y = p * 0.25;
    }

    if (neatItemsRef.current) {
      neatItemsRef.current.visible = p > 0.05;
      neatItemsRef.current.scale.setScalar(Math.max(0.01, p));
    }

    if (lampGlowRef.current) {
      lampGlowRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampGlowRef.current.emissiveIntensity,
        lampOn ? 0.25 + progressRatio * 0.75 + (isCompleted ? 0.25 : 0) : 0.02,
        Math.min(1, delta * 4)
      );
    }

    if (groupRef.current) {
      const s = hovered || isFocused ? 1.02 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 10));
    }
  });

  const handleOver = (e) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handleOut = () => {
    setHovered(false);
    document.body.style.cursor = 'auto';
  };

  return (
    <group>
      <group
        ref={groupRef}
        position={position}
        rotation={[0, rotationY, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('desk');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* 4 Desk Legs */}
        {[
          [-0.86, 0.38, -0.38],
          [0.86, 0.38, -0.38],
          [-0.86, 0.38, 0.38],
          [0.86, 0.38, 0.38],
        ].map((pos, i) => (
          <mesh key={i} position={pos} castShadow>
            <boxGeometry args={[0.08, 0.76, 0.08]} />
            <meshStandardMaterial color="#6E4E37" roughness={0.75} />
          </mesh>
        ))}

        {/* Desk Tabletop */}
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.09, 0.94]} />
          <meshStandardMaterial color="#BD936B" roughness={0.7} />
        </mesh>

        {/* Right Side Drawer Box */}
        <mesh position={[0.62, 0.54, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.44, 0.82]} />
          <meshStandardMaterial color="#9D7452" roughness={0.75} />
        </mesh>

        {/* Laptop / Monitor Setup (always stays on desk) */}
        <group position={[0.02, 0.85, -0.18]}>
          {/* Laptop base */}
          <mesh position={[0, 0.02, 0.08]} castShadow>
            <boxGeometry args={[0.52, 0.03, 0.34]} />
            <meshStandardMaterial color="#3C3833" roughness={0.5} />
          </mesh>
          {/* Laptop screen */}
          <mesh position={[0, 0.19, -0.09]} rotation={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.52, 0.34, 0.03]} />
            <meshStandardMaterial color="#2A2724" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.19, -0.072]} rotation={[-0.18, 0, 0]}>
            <planeGeometry args={[0.46, 0.28]} />
            <meshStandardMaterial
              color={isCompleted ? '#DCE7DC' : '#7C858C'}
              emissive={isCompleted ? '#FAF6EE' : '#3C4247'}
              emissiveIntensity={isCompleted ? 0.35 : 0.1}
            />
          </mesh>
        </group>

        {/* Cozy Desk Lamp (clickable to toggle once desk is synced) */}
        <group
          position={[-0.68, 0.85, -0.22]}
          onClick={(e) => {
            if (isCompleted && onToggleLamp) {
              e.stopPropagation();
              onToggleLamp();
            }
          }}
        >
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.13, 0.04, 12]} />
            <meshStandardMaterial color="#5E8367" />
          </mesh>
          <mesh position={[0, 0.24, 0]} rotation={[0, 0, -0.12]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.44, 8]} />
            <meshStandardMaterial color="#6E4E37" />
          </mesh>
          <mesh position={[0.06, 0.44, 0.04]} rotation={[0.2, 0, -0.35]} castShadow>
            <coneGeometry args={[0.14, 0.18, 12]} />
            <meshStandardMaterial
              ref={lampGlowRef}
              color="#E6C46A"
              emissive="#E6C46A"
              emissiveIntensity={0.2}
              roughness={0.4}
            />
          </mesh>
        </group>

        {/* Desk Chair tucked slightly forward */}
        <group position={[0.05, 0, 0.82]} rotation={[0, 0.15, 0]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <boxGeometry args={[0.54, 0.08, 0.52]} />
            <meshStandardMaterial color="#7FA186" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.74, 0.22]} castShadow>
            <boxGeometry args={[0.52, 0.5, 0.08]} />
            <meshStandardMaterial color="#7FA186" roughness={0.8} />
          </mesh>
          {[
            [-0.22, 0.22, -0.2],
            [0.22, 0.22, -0.2],
            [-0.22, 0.22, 0.2],
            [0.22, 0.22, 0.2],
          ].map((pos, i) => (
            <mesh key={i} position={pos} castShadow>
              <boxGeometry args={[0.06, 0.44, 0.06]} />
              <meshStandardMaterial color="#6E4E37" />
            </mesh>
          ))}
        </group>

        {/* MESSY CLUTTER ON DESK */}
        <group ref={clutterRef}>
          {/* Loose crooked papers */}
          <mesh position={[-0.36, 0.86, 0.16]} rotation={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.26, 0.015, 0.34]} />
            <meshStandardMaterial color="#F2EDE2" />
          </mesh>
          <mesh position={[-0.24, 0.875, 0.22]} rotation={[0, -0.45, 0]} castShadow>
            <boxGeometry args={[0.24, 0.015, 0.32]} />
            <meshStandardMaterial color="#E6DEC8" />
          </mesh>
          <mesh position={[0.42, 0.86, 0.2]} rotation={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[0.22, 0.02, 0.26]} />
            <meshStandardMaterial color="#FAF6EE" />
          </mesh>
          {/* Crooked mess of books */}
          <mesh position={[0.56, 0.9, -0.14]} rotation={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.3, 0.08, 0.22]} />
            <meshStandardMaterial color="#C97B6B" />
          </mesh>
          <mesh position={[0.52, 0.97, -0.12]} rotation={[0, -0.2, 0.08]} castShadow>
            <boxGeometry args={[0.28, 0.07, 0.2]} />
            <meshStandardMaterial color="#7B8C99" />
          </mesh>
          {/* Knocked-over mug & crumpled note */}
          <mesh position={[-0.48, 0.91, -0.02]} rotation={[0.4, 0.2, 1.35]} castShadow>
            <cylinderGeometry args={[0.06, 0.055, 0.14, 10]} />
            <meshStandardMaterial color="#9C7960" />
          </mesh>
          <mesh position={[0.22, 0.9, 0.26]} castShadow>
            <dodecahedronGeometry args={[0.06, 0]} />
            <meshStandardMaterial color="#E8E1D3" flatShading />
          </mesh>
        </group>

        {/* NEAT ITEMS ON DESK (when cleared) */}
        <group ref={neatItemsRef} visible={false}>
          {/* Neat stack of books */}
          <mesh position={[0.64, 0.89, -0.18]} castShadow>
            <boxGeometry args={[0.28, 0.07, 0.22]} />
            <meshStandardMaterial color="#5E8367" />
          </mesh>
          <mesh position={[0.64, 0.96, -0.18]} castShadow>
            <boxGeometry args={[0.26, 0.07, 0.2]} />
            <meshStandardMaterial color="#E6C46A" />
          </mesh>
          {/* Upright mug on coaster */}
          <mesh position={[-0.5, 0.855, 0.14]}>
            <cylinderGeometry args={[0.09, 0.09, 0.015, 12]} />
            <meshStandardMaterial color="#9D7452" />
          </mesh>
          <mesh position={[-0.5, 0.93, 0.14]} castShadow>
            <cylinderGeometry args={[0.06, 0.055, 0.14, 12]} />
            <meshStandardMaterial color="#FAF6EE" />
          </mesh>
        </group>
      </group>

      <InteractiveBeacon
        position={[position[0], 1.55, position[2] + (rotationY === 0 ? 0.18 : 0)]}
        active={isReady}
        hovered={hovered && !isCompleted}
        label={isReady ? 'Click desk clutter to clear' : 'Desk'}
      />
    </group>
  );
}
