import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';
import { TrashObject } from './TrashObject';
import { PlantObject } from './PlantObject';

export function BreakroomEnvironment({
  taskStates,
  focusedTaskId,
  roomProfile,
  onInteract,
}) {
  const [counterHovered, setCounterHovered] = useState(false);
  const [tableHovered, setTableHovered] = useState(false);
  const [chairsHovered, setChairsHovered] = useState(false);

  const messyCounterRef = useRef();
  const neatCounterRef = useRef();
  const messyTableRef = useRef();
  const chairRefs = useRef([]);

  const counterAnim = useRef(taskStates.counter === 'completed' ? 1 : 0);
  const tableAnim = useRef(taskStates.table === 'completed' ? 1 : 0);
  const chairAnim = useRef(taskStates.chairs === 'completed' ? 1 : 0);

  const accentColor = roomProfile?.accentColor || '#7FA186';

  const chairs = [
    { messyPos: [-1.15, 0, 0.65], neatPos: [-0.8, 0, 0.45], messyRot: 0.7, neatRot: Math.PI / 2 },
    { messyPos: [1.1, 0, 0.75], neatPos: [0.8, 0, 0.45], messyRot: -0.9, neatRot: -Math.PI / 2 },
    { messyPos: [0.15, 0, 1.45], neatPos: [0, 0, 1.08], messyRot: 2.3, neatRot: Math.PI },
  ];

  useEffect(() => () => { document.body.style.cursor = 'auto'; }, []);

  useFrame((_, delta) => {
    const s = Math.min(1, delta * 5);

    counterAnim.current = THREE.MathUtils.lerp(
      counterAnim.current,
      taskStates.counter === 'completed' ? 1 : 0,
      s
    );
    if (messyCounterRef.current) {
      messyCounterRef.current.visible = counterAnim.current < 0.96;
      messyCounterRef.current.scale.setScalar(Math.max(0.001, 1 - counterAnim.current));
    }
    if (neatCounterRef.current) {
      neatCounterRef.current.visible = counterAnim.current > 0.05;
      neatCounterRef.current.scale.setScalar(Math.max(0.01, counterAnim.current));
    }

    tableAnim.current = THREE.MathUtils.lerp(
      tableAnim.current,
      taskStates.table === 'completed' ? 1 : 0,
      s
    );
    if (messyTableRef.current) {
      messyTableRef.current.visible = tableAnim.current < 0.96;
      messyTableRef.current.scale.setScalar(Math.max(0.001, 1 - tableAnim.current));
    }

    chairAnim.current = THREE.MathUtils.lerp(
      chairAnim.current,
      taskStates.chairs === 'completed' ? 1 : 0,
      s
    );
    chairRefs.current.forEach((el, idx) => {
      if (!el) return;
      const c = chairs[idx];
      el.position.set(
        THREE.MathUtils.lerp(c.messyPos[0], c.neatPos[0], chairAnim.current),
        0,
        THREE.MathUtils.lerp(c.messyPos[2], c.neatPos[2], chairAnim.current)
      );
      el.rotation.y = THREE.MathUtils.lerp(c.messyRot, c.neatRot, chairAnim.current);
    });
  });

  return (
    <group>
      {/* Kitchenette Counter along Back Wall */}
      <group
        position={[-0.45, 0, -2.35]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('counter');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCounterHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setCounterHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.9, 0.92]} />
          <meshStandardMaterial color="#EFE6D4" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.08, 0.98]} />
          <meshStandardMaterial color="#C49A76" roughness={0.6} />
        </mesh>
        {/* Kettle / Coffee maker */}
        <mesh position={[-1.05, 1.15, -0.15]} castShadow>
          <boxGeometry args={[0.32, 0.34, 0.28]} />
          <meshStandardMaterial color="#3C3833" />
        </mesh>

        <group ref={messyCounterRef}>
          <mesh position={[-0.2, 1.05, 0.12]} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.14, 10]} />
            <meshStandardMaterial color="#C97B6B" />
          </mesh>
          <mesh position={[0.45, 1.02, 0.08]} castShadow>
            <cylinderGeometry args={[0.16, 0.14, 0.04, 12]} />
            <meshStandardMaterial color="#FAF6EE" />
          </mesh>
          <mesh position={[0.85, 1.06, -0.05]} rotation={[0, 0.4, 1.2]} castShadow>
            <cylinderGeometry args={[0.06, 0.055, 0.14, 10]} />
            <meshStandardMaterial color="#E6C46A" />
          </mesh>
        </group>

        <group ref={neatCounterRef} visible={false}>
          <mesh position={[0.55, 1.06, -0.15]} castShadow>
            <cylinderGeometry args={[0.065, 0.06, 0.14, 10]} />
            <meshStandardMaterial color="#FAF6EE" />
          </mesh>
        </group>
      </group>

      <InteractiveBeacon
        position={[-0.45, 1.48, -2.1]}
        active={taskStates.counter === 'ready_for_virtual'}
        hovered={(counterHovered || focusedTaskId === 'counter') && taskStates.counter !== 'completed'}
        label={taskStates.counter === 'ready_for_virtual' ? 'Tap counter to wipe clean' : 'Counter'}
      />

      {/* Center Dining / Lounge Table */}
      <group
        position={[0, 0, 0.45]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('table');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setTableHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setTableHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.08, 1.1]} />
          <meshStandardMaterial color="#9D7452" roughness={0.7} />
        </mesh>
        {[
          [-0.6, 0.35, -0.44],
          [0.6, 0.35, -0.44],
          [-0.6, 0.35, 0.44],
          [0.6, 0.35, 0.44],
        ].map((p, i) => (
          <mesh key={i} position={p} castShadow>
            <boxGeometry args={[0.08, 0.7, 0.08]} />
            <meshStandardMaterial color="#6E4E37" />
          </mesh>
        ))}

        <group ref={messyTableRef}>
          <mesh position={[-0.25, 0.81, 0.12]} rotation={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.24, 0.09, 0.16]} />
            <meshStandardMaterial color="#C97B6B" />
          </mesh>
          <mesh position={[0.28, 0.85, -0.08]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.18, 10]} />
            <meshStandardMaterial color="#7FA186" />
          </mesh>
          <mesh position={[0.05, 0.8, 0.25]} castShadow>
            <dodecahedronGeometry args={[0.07, 0]} />
            <meshStandardMaterial color="#FAF6EE" flatShading />
          </mesh>
        </group>
      </group>

      <InteractiveBeacon
        position={[0, 1.32, 0.45]}
        active={taskStates.table === 'ready_for_virtual'}
        hovered={(tableHovered || focusedTaskId === 'table') && taskStates.table !== 'completed'}
        label={taskStates.table === 'ready_for_virtual' ? 'Tap table to clear' : 'Dining Table'}
      />

      {/* Lounge Chairs */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('chairs');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setChairsHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setChairsHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {chairs.map((c, idx) => (
          <group
            key={idx}
            ref={(el) => {
              chairRefs.current[idx] = el;
            }}
            position={c.messyPos}
            rotation={[0, c.messyRot, 0]}
          >
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[0.46, 0.07, 0.44]} />
              <meshStandardMaterial color={accentColor} />
            </mesh>
            <mesh position={[0, 0.72, 0.18]} castShadow>
              <boxGeometry args={[0.44, 0.48, 0.07]} />
              <meshStandardMaterial color={accentColor} />
            </mesh>
            {[
              [-0.18, 0.22, -0.17],
              [0.18, 0.22, -0.17],
              [-0.18, 0.22, 0.17],
              [0.18, 0.22, 0.17],
            ].map((p, i) => (
              <mesh key={i} position={p} castShadow>
                <boxGeometry args={[0.05, 0.44, 0.05]} />
                <meshStandardMaterial color="#6E4E37" />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      <InteractiveBeacon
        position={[-0.95, 1.05, 0.55]}
        active={taskStates.chairs === 'ready_for_virtual'}
        hovered={(chairsHovered || focusedTaskId === 'chairs') && taskStates.chairs !== 'completed'}
        label={taskStates.chairs === 'ready_for_virtual' ? 'Tap chairs to tuck in' : 'Lounge Chairs'}
      />

      <TrashObject
        status={taskStates.trash}
        isFocused={focusedTaskId === 'trash'}
        onInteract={onInteract}
        binPosition={[2.2, 0, -0.35]}
        bagPosition={[1.75, 0.24, 0.28]}
      />

      <PlantObject
        status={taskStates.plant}
        isFocused={focusedTaskId === 'plant'}
        onInteract={onInteract}
      />
    </group>
  );
}
