import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';

const MESSY_BLANKET = new THREE.Color('#847E78');
const NEAT_BLANKET = new THREE.Color('#7FA186');

export function BedObject({
  status,
  isFocused,
  onInteract,
  position = [-1.65, 0, -1.65],
  accentColor = '#7FA186',
}) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef();
  const messyGroupRef = useRef();
  const neatGroupRef = useRef();
  const blanketMatRef = useRef();
  const animProgress = useRef(status === 'completed' ? 1 : 0);

  const isCompleted = status === 'completed';
  const isReady = status === 'ready_for_virtual';

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const neatBlanketColor = useMemo(() => new THREE.Color(accentColor), [accentColor]);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const target = isCompleted ? 1 : 0;
    animProgress.current = THREE.MathUtils.lerp(animProgress.current, target, Math.min(1, delta * 5.5));
    const p = animProgress.current;

    if (messyGroupRef.current) {
      messyGroupRef.current.visible = p < 0.96;
      const s = Math.max(0.001, 1 - p);
      messyGroupRef.current.scale.set(1, s, 1);
    }

    if (neatGroupRef.current) {
      neatGroupRef.current.visible = p > 0.04;
      const bounce = p < 0.98 ? 0.92 + p * 0.08 : 1;
      neatGroupRef.current.scale.set(1, Math.max(0.01, p), bounce);
    }

    if (blanketMatRef.current) {
      tempColor.lerpColors(MESSY_BLANKET, neatBlanketColor, p);
      blanketMatRef.current.color.copy(tempColor);
    }

    if (groupRef.current) {
      const hoverScale = hovered || isFocused ? 1.025 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(hoverScale, hoverScale, hoverScale), Math.min(1, delta * 10));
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
        onClick={(e) => {
          e.stopPropagation();
          onInteract('bed');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* 4 Bed Legs */}
        {[
          [-0.82, 0.12, -1.02],
          [0.82, 0.12, -1.02],
          [-0.82, 0.12, 1.02],
          [0.82, 0.12, 1.02],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos} castShadow>
            <boxGeometry args={[0.12, 0.24, 0.12]} />
            <meshStandardMaterial color="#6E4E37" roughness={0.8} />
          </mesh>
        ))}

        {/* Wooden Base Frame */}
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.16, 2.22]} />
          <meshStandardMaterial color="#9D7452" roughness={0.75} />
        </mesh>

        {/* Headboard */}
        <mesh position={[0, 0.72, -1.06]} castShadow receiveShadow>
          <boxGeometry args={[1.84, 0.88, 0.12]} />
          <meshStandardMaterial color="#8A6244" roughness={0.75} />
        </mesh>

        {/* Mattress */}
        <mesh position={[0, 0.46, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.22, 2.02]} />
          <meshStandardMaterial color="#FAF6EE" roughness={0.85} />
        </mesh>

        {/* MESSY STATE: Rumpled blanket & askew pillows */}
        <group ref={messyGroupRef}>
          {/* Bunched-up diagonal blanket */}
          <mesh position={[0.08, 0.6, 0.22]} rotation={[0.04, 0.18, -0.05]} castShadow>
            <boxGeometry args={[1.54, 0.12, 1.32]} />
            <meshStandardMaterial color="#847E78" roughness={0.9} />
          </mesh>
          {/* Wrinkled ridges */}
          <mesh position={[-0.22, 0.68, 0.15]} rotation={[0.25, 0.3, 0.18]} castShadow>
            <boxGeometry args={[0.72, 0.12, 0.52]} />
            <meshStandardMaterial color="#756F6A" roughness={0.95} />
          </mesh>
          <mesh position={[0.32, 0.66, 0.48]} rotation={[-0.18, -0.25, -0.15]} castShadow>
            <boxGeometry args={[0.62, 0.1, 0.45]} />
            <meshStandardMaterial color="#96908A" roughness={0.95} />
          </mesh>
          {/* Crooked pillows */}
          <mesh position={[-0.38, 0.62, -0.62]} rotation={[0.15, 0.45, 0.12]} castShadow>
            <boxGeometry args={[0.58, 0.12, 0.36]} />
            <meshStandardMaterial color="#DDD6CA" roughness={0.85} />
          </mesh>
          <mesh position={[0.35, 0.6, -0.45]} rotation={[-0.1, -0.5, -0.08]} castShadow>
            <boxGeometry args={[0.56, 0.11, 0.34]} />
            <meshStandardMaterial color="#CFC7BA" roughness={0.85} />
          </mesh>
        </group>

        {/* NEAT STATE: Crisp tucked sage duvet, cream sheet fold, and plump pillows */}
        <group ref={neatGroupRef} visible={false}>
          {/* Main tucked sage blanket */}
          <mesh position={[0, 0.59, 0.24]} castShadow receiveShadow>
            <boxGeometry args={[1.72, 0.11, 1.56]} />
            <meshStandardMaterial ref={blanketMatRef} color="#7FA186" roughness={0.8} />
          </mesh>
          {/* Crisp cream fold-over border */}
          <mesh position={[0, 0.61, -0.45]} castShadow>
            <boxGeometry args={[1.73, 0.12, 0.22]} />
            <meshStandardMaterial color="#FAF6EE" roughness={0.8} />
          </mesh>
          {/* Symmetrical plump pillows */}
          <mesh position={[-0.4, 0.63, -0.76]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.64, 0.14, 0.38]} />
            <meshStandardMaterial color="#FAF6EE" roughness={0.8} />
          </mesh>
          <mesh position={[0.4, 0.63, -0.76]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.64, 0.14, 0.38]} />
            <meshStandardMaterial color="#FAF6EE" roughness={0.8} />
          </mesh>
          {/* Cozy muted yellow accent throw pillow */}
          <mesh position={[0, 0.69, -0.56]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.13, 0.28]} />
            <meshStandardMaterial color="#E6C46A" roughness={0.75} />
          </mesh>
        </group>
      </group>

      <InteractiveBeacon
        position={[position[0] + 0.1, 1.38, position[2] + 0.1]}
        active={isReady}
        hovered={hovered && !isCompleted}
        label={isReady ? 'Click bed to make it' : 'Bed'}
      />
    </group>
  );
}
