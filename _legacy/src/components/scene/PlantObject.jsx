import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';

const THIRSTY_LEAF = new THREE.Color('#808469');
const LUSH_LEAF = new THREE.Color('#5E8367');

const THIRSTY_LEAF_ACCENT = new THREE.Color('#8E9278');
const LUSH_LEAF_ACCENT = new THREE.Color('#7FA186');

export function PlantObject({ status, isFocused, onInteract }) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef();
  const plantBodyRef = useRef();
  const leafGroupRefs = useRef([]);
  const flowersRef = useRef();
  const leafMatRefs = useRef([]);

  const growthProgress = useRef(status === 'completed' ? 1 : 0);
  const isCompleted = status === 'completed';
  const isReady = status === 'ready_for_virtual';

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const tempColor = useMemo(() => new THREE.Color(), []);

  const leaves = [
    { angle: 0, height: 0.56, len: 0.36, accent: false },
    { angle: Math.PI * 0.4, height: 0.62, len: 0.4, accent: true },
    { angle: Math.PI * 0.85, height: 0.58, len: 0.38, accent: false },
    { angle: Math.PI * 1.25, height: 0.66, len: 0.42, accent: true },
    { angle: Math.PI * 1.65, height: 0.6, len: 0.36, accent: false },
  ];

  const flowers = [
    { pos: [0.05, 1.15, 0.06], color: '#E6C46A', scale: 1 },
    { pos: [-0.14, 1.02, -0.05], color: '#FAF6EE', scale: 0.85 },
    { pos: [0.16, 0.98, -0.08], color: '#E6C46A', scale: 0.8 },
    { pos: [-0.04, 1.08, 0.16], color: '#F3DE9D', scale: 0.78 },
  ];

  useFrame((state, delta) => {
    const target = isCompleted ? 1 : 0;
    growthProgress.current = THREE.MathUtils.lerp(
      growthProgress.current,
      target,
      Math.min(1, delta * 3.8)
    );
    const p = growthProgress.current;
    const sway = Math.sin(state.clock.elapsedTime * 1.6) * 0.03 * p;

    if (plantBodyRef.current) {
      // Plant visibly grows taller & fuller when watered
      const yScale = 0.68 + p * 0.52;
      const xzScale = 0.82 + p * 0.32;
      plantBodyRef.current.scale.set(xzScale, yScale, xzScale);
      plantBodyRef.current.rotation.z = sway;
    }

    // Leaves perk up from droopy downward tilt to vibrant upward fan
    leafGroupRefs.current.forEach((leafGroup, idx) => {
      if (!leafGroup) return;
      const droopyTilt = 0.75;
      const perkyTilt = -0.22;
      const tilt = THREE.MathUtils.lerp(droopyTilt, perkyTilt, p);
      leafGroup.rotation.x = tilt;

      const mat = leafMatRefs.current[idx];
      if (mat) {
        const isAccent = leaves[idx]?.accent;
        tempColor.lerpColors(
          isAccent ? THIRSTY_LEAF_ACCENT : THIRSTY_LEAF,
          isAccent ? LUSH_LEAF_ACCENT : LUSH_LEAF,
          p
        );
        mat.color.copy(tempColor);
      }
    });

    // Flowers pop in after leaves perk up
    if (flowersRef.current) {
      const flowerP = THREE.MathUtils.clamp((p - 0.35) / 0.65, 0, 1);
      flowersRef.current.visible = flowerP > 0.02;
      flowersRef.current.scale.setScalar(flowerP);
    }

    if (groupRef.current) {
      const hoverScale = hovered || isFocused ? 1.04 : 1;
      groupRef.current.scale.lerp(
        new THREE.Vector3(hoverScale, hoverScale, hoverScale),
        Math.min(1, delta * 10)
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
      <group
        ref={groupRef}
        position={[2.18, 0, 1.88]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('plant');
        }}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {/* Little wooden plant stand */}
        <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.32, 0.16, 8]} />
          <meshStandardMaterial color="#8E6747" roughness={0.8} />
        </mesh>

        {/* Terracotta Pot */}
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.19, 0.42, 12]} />
          <meshStandardMaterial color="#C47D5B" roughness={0.75} flatShading />
        </mesh>
        {/* Pot Rim */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.29, 0.28, 0.08, 12]} />
          <meshStandardMaterial color="#CE8966" roughness={0.75} />
        </mesh>
        {/* Soil */}
        <mesh position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.24, 12]} />
          <meshStandardMaterial color={isCompleted ? '#4A3628' : '#736558'} roughness={0.95} />
        </mesh>

        {/* Growing & Blooming Plant Body */}
        <group ref={plantBodyRef}>
          {/* Central stem */}
          <mesh position={[0, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.055, 0.52, 8]} />
            <meshStandardMaterial color="#55795E" />
          </mesh>

          {/* Fan of low-poly leaves */}
          {leaves.map((leaf, idx) => (
            <group key={idx} position={[0, leaf.height, 0]} rotation={[0, leaf.angle, 0]}>
              <group
                ref={(el) => {
                  leafGroupRefs.current[idx] = el;
                }}
              >
                <mesh position={[0, 0.14, 0.14]} rotation={[0.45, 0, 0]} castShadow>
                  <boxGeometry args={[0.14, 0.035, leaf.len]} />
                  <meshStandardMaterial
                    ref={(el) => {
                      leafMatRefs.current[idx] = el;
                    }}
                    color="#808469"
                    roughness={0.75}
                  />
                </mesh>
              </group>
            </group>
          ))}

          {/* Flowers that bloom when watered */}
          <group ref={flowersRef} visible={false}>
            {flowers.map((fl, idx) => (
              <group key={idx} position={fl.pos} scale={fl.scale}>
                <mesh castShadow>
                  <dodecahedronGeometry args={[0.075, 0]} />
                  <meshStandardMaterial
                    color={fl.color}
                    emissive={fl.color}
                    emissiveIntensity={0.22}
                    flatShading
                  />
                </mesh>
                <mesh position={[0, 0.04, 0]}>
                  <sphereGeometry args={[0.03, 8, 8]} />
                  <meshStandardMaterial color="#C47D5B" />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>

      <InteractiveBeacon
        position={[2.18, 1.55, 1.88]}
        active={isReady}
        hovered={hovered && !isCompleted}
        label={isReady ? 'Click plant to water it' : 'Plant'}
      />
    </group>
  );
}
