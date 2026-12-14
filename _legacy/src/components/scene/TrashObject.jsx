import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';

const BAG_START = new THREE.Vector3(1.88, 0.24, 0.28);
const BIN_TARGET = new THREE.Vector3(2.38, 0.56, -0.45);

export function TrashObject({
  status,
  isFocused,
  onInteract,
  binPosition = [2.38, 0, -0.45],
  bagPosition = [1.88, 0.24, 0.28],
}) {
  const [hovered, setHovered] = useState(false);
  const bagGroupRef = useRef();
  const scrapsRef = useRef();
  const binGroupRef = useRef();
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
      Math.min(1, delta * 3.8)
    );
    const p = animProgress.current;

    if (bagGroupRef.current) {
      if (p >= 0.98) {
        bagGroupRef.current.visible = false;
      } else {
        bagGroupRef.current.visible = true;
        const x = THREE.MathUtils.lerp(bagPosition[0], binPosition[0], p);
        const z = THREE.MathUtils.lerp(bagPosition[2], binPosition[2], p);
        const arc = Math.sin(p * Math.PI) * 0.95;
        const y = THREE.MathUtils.lerp(bagPosition[1], 0.56, p) + arc;
        bagGroupRef.current.position.set(x, y, z);
        bagGroupRef.current.rotation.set(p * 1.4, p * 2.8, 0);
        const s = Math.max(0.05, 1 - p * 0.78);
        bagGroupRef.current.scale.setScalar(s);
      }
    }

    if (scrapsRef.current) {
      scrapsRef.current.visible = p < 0.9;
      scrapsRef.current.scale.setScalar(Math.max(0.001, 1 - p * 1.2));
    }

    if (binGroupRef.current) {
      // Cute squash-and-stretch bounce when the bag lands
      const bounce = p > 0.55 && p < 0.95 ? Math.sin(((p - 0.55) / 0.4) * Math.PI) * 0.12 : 0;
      const hoverScale = hovered && !isCompleted ? 1.04 : 1;
      binGroupRef.current.scale.set(
        hoverScale + bounce * 0.6,
        hoverScale - bounce * 0.6,
        hoverScale + bounce * 0.6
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
      {/* Trash Bin */}
      <group
        ref={binGroupRef}
        position={binPosition}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('trash');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* Bin body */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.21, 0.56, 12]} />
          <meshStandardMaterial color="#5E8367" roughness={0.65} flatShading />
        </mesh>
        {/* Bin top rim */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.05, 12]} />
          <meshStandardMaterial color="#3C3833" roughness={0.6} />
        </mesh>
        {/* Dark interior */}
        <mesh position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.23, 12]} />
          <meshStandardMaterial color="#2A2724" />
        </mesh>
      </group>

      {/* Tied Low-Poly Trash Bag */}
      <group
        ref={bagGroupRef}
        position={bagPosition}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('trash');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        <mesh castShadow receiveShadow>
          <dodecahedronGeometry args={[0.27, 0]} />
          <meshStandardMaterial
            color="#3B3734"
            emissive={hovered || isFocused ? '#E6C46A' : '#000000'}
            emissiveIntensity={hovered || isFocused ? 0.2 : 0}
            roughness={0.75}
            flatShading
          />
        </mesh>
        {/* Bag knot / tie */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <coneGeometry args={[0.1, 0.14, 6]} />
          <meshStandardMaterial color="#4A4541" flatShading />
        </mesh>
        <mesh position={[0, 0.19, 0]}>
          <torusGeometry args={[0.06, 0.018, 6, 10]} />
          <meshStandardMaterial color="#E6C46A" />
        </mesh>
      </group>

      {/* Overflowing crumpled paper scraps around the bin */}
      <group
        ref={scrapsRef}
        position={[
          (binPosition[0] + bagPosition[0]) / 2,
          0.06,
          (binPosition[2] + bagPosition[2]) / 2,
        ]}
      >
        <mesh position={[0, 0, 0]} castShadow>
          <dodecahedronGeometry args={[0.07, 0]} />
          <meshStandardMaterial color="#EAE3D5" flatShading />
        </mesh>
        <mesh position={[0.18, -0.01, -0.12]} castShadow>
          <dodecahedronGeometry args={[0.06, 0]} />
          <meshStandardMaterial color="#DFD6C5" flatShading />
        </mesh>
      </group>

      <InteractiveBeacon
        position={[bagPosition[0], 0.92, bagPosition[2]]}
        active={isReady}
        hovered={hovered && !isCompleted}
        label={isReady ? 'Click trash bag to empty' : 'Trash Bag'}
      />
    </group>
  );
}
