import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';

const CLOTHES_PIECES = [
  { start: [-0.95, 0.06, 0.65], color: '#C97B6B', size: [0.42, 0.08, 0.32], rot: 0.4 },
  { start: [-0.42, 0.06, 1.15], color: '#6E859E', size: [0.46, 0.08, 0.3], rot: -0.55 },
  { start: [-0.88, 0.07, 1.48], color: '#E3D4B7', size: [0.38, 0.09, 0.34], rot: 0.9 },
  { start: [-0.15, 0.05, 0.72], color: '#D9A75C', size: [0.24, 0.06, 0.16], rot: -0.25 },
];

const WARDROBE_TARGET = new THREE.Vector3(-2.15, 1.05, 1.18);

export function WardrobeAndClothes({ status, isFocused, onInteract }) {
  const [hovered, setHovered] = useState(false);
  const clothesRefs = useRef([]);
  const leftDoorRef = useRef();
  const rightDoorRef = useRef();
  const wardrobeRef = useRef();

  const flightProgress = useRef(status === 'completed' ? 1 : 0);
  const isCompleted = status === 'completed';
  const isReady = status === 'ready_for_virtual';

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    const target = isCompleted ? 1 : 0;
    flightProgress.current = THREE.MathUtils.lerp(
      flightProgress.current,
      target,
      Math.min(1, delta * 3.4)
    );
    const p = flightProgress.current;

    // Animate scattered clothes flying along an arc into the wardrobe
    CLOTHES_PIECES.forEach((piece, idx) => {
      const mesh = clothesRefs.current[idx];
      if (!mesh) return;

      const staggeredP = THREE.MathUtils.clamp((p - idx * 0.07) / 0.78, 0, 1);
      if (staggeredP >= 0.99) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;

      const sx = piece.start[0];
      const sy = piece.start[1];
      const sz = piece.start[2];

      const x = THREE.MathUtils.lerp(sx, WARDROBE_TARGET.x, staggeredP);
      const z = THREE.MathUtils.lerp(sz, WARDROBE_TARGET.z, staggeredP);
      const arcLift = Math.sin(staggeredP * Math.PI) * 1.15;
      const y = THREE.MathUtils.lerp(sy, WARDROBE_TARGET.y, staggeredP) + arcLift;

      mesh.position.set(x, y, z);
      mesh.rotation.set(staggeredP * 3, piece.rot + staggeredP * 4, staggeredP * 2);
      const scale = Math.max(0.01, 1 - staggeredP * 0.85);
      mesh.scale.setScalar(scale);
    });

    // Wardrobe doors open briefly while clothes fly in (p between 0.05 and 0.85)
    const doorOpenAmount =
      p > 0.02 && p < 0.92 ? Math.sin(((p - 0.02) / 0.9) * Math.PI) * 0.85 : 0;

    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = -doorOpenAmount;
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = doorOpenAmount;
    }

    if (wardrobeRef.current) {
      const targetScale = hovered && !isCompleted ? 1.02 : 1;
      wardrobeRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        Math.min(1, delta * 8)
      );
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
      {/* Wardrobe against Left Wall */}
      <group
        ref={wardrobeRef}
        position={[-2.35, 0, 1.18]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('clothes');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* Cabinet legs */}
        {[
          [-0.58, 0.08, -0.34],
          [0.58, 0.08, -0.34],
          [-0.58, 0.08, 0.34],
          [0.58, 0.08, 0.34],
        ].map((pos, i) => (
          <mesh key={i} position={pos} castShadow>
            <boxGeometry args={[0.1, 0.16, 0.1]} />
            <meshStandardMaterial color="#6E4E37" />
          </mesh>
        ))}

        {/* Cabinet body */}
        <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 2.04, 0.82]} />
          <meshStandardMaterial color="#A67C58" roughness={0.78} />
        </mesh>

        {/* Dark interior recess visible when doors swing open */}
        <mesh position={[0, 1.18, 0.39]}>
          <boxGeometry args={[1.22, 1.88, 0.06]} />
          <meshStandardMaterial color="#4D3727" />
        </mesh>

        {/* Top crown trim */}
        <mesh position={[0, 2.24, 0]} castShadow>
          <boxGeometry args={[1.48, 0.1, 0.9]} />
          <meshStandardMaterial color="#8A6244" roughness={0.75} />
        </mesh>

        {/* Left hinged door */}
        <group ref={leftDoorRef} position={[-0.63, 1.18, 0.42]}>
          <mesh position={[0.31, 0, 0]} castShadow>
            <boxGeometry args={[0.61, 1.88, 0.05]} />
            <meshStandardMaterial color="#B58963" roughness={0.75} />
          </mesh>
          {/* Brass knob */}
          <mesh position={[0.53, 0.02, 0.04]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#E6C46A" metalness={0.35} roughness={0.35} />
          </mesh>
        </group>

        {/* Right hinged door */}
        <group ref={rightDoorRef} position={[0.63, 1.18, 0.42]}>
          <mesh position={[-0.31, 0, 0]} castShadow>
            <boxGeometry args={[0.61, 1.88, 0.05]} />
            <meshStandardMaterial color="#B58963" roughness={0.75} />
          </mesh>
          {/* Brass knob */}
          <mesh position={[-0.53, 0.02, 0.04]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#E6C46A" metalness={0.35} roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Scattered Clothes on Floor */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('clothes');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {CLOTHES_PIECES.map((piece, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              clothesRefs.current[idx] = el;
            }}
            position={piece.start}
            rotation={[0, piece.rot, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={piece.size} />
            <meshStandardMaterial
              color={piece.color}
              emissive={hovered || isFocused ? piece.color : '#000000'}
              emissiveIntensity={hovered || isFocused ? 0.2 : 0}
              roughness={0.9}
            />
          </mesh>
        ))}
      </group>

      <InteractiveBeacon
        position={[-0.55, 0.78, 1.05]}
        active={isReady}
        hovered={hovered && !isCompleted}
        label={isReady ? 'Click clothes to put away' : 'Scattered Clothes'}
      />
    </group>
  );
}
