import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InteractiveBeacon } from './InteractiveBeacon';
import { TrashObject } from './TrashObject';

function useHoverCursor() {
  const [hovered, setHovered] = useState(false);
  useEffect(() => () => { document.body.style.cursor = 'auto'; }, []);
  return {
    hovered,
    bind: {
      onPointerOver: (e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      },
      onPointerOut: () => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      },
    },
  };
}

export function ComputerLabEnvironment({
  taskStates,
  focusedTaskId,
  progressRatio,
  roomProfile,
  onInteract,
}) {
  const cableHover = useHoverCursor();
  const stationHover = useHoverCursor();
  const chairHover = useHoverCursor();
  const clutterHover = useHoverCursor();

  const messyCablesRef = useRef();
  const neatCablesRef = useRef();
  const clutterRef = useRef();
  const neatTrayRef = useRef();
  const stationRefs = useRef([]);
  const chairRefs = useRef([]);

  const cableAnim = useRef(taskStates.cables === 'completed' ? 1 : 0);
  const stationAnim = useRef(taskStates.workstations === 'completed' ? 1 : 0);
  const chairAnim = useRef(taskStates.chairs === 'completed' ? 1 : 0);
  const clutterAnim = useRef(taskStates.desk_clutter === 'completed' ? 1 : 0);

  const accentColor = roomProfile?.accentColor || '#5E8367';

  // 3 workstation positions (2 along back wall, 1 on right bench)
  const stations = [
    { pos: [-1.45, 0, -2.15], rotY: 0, messyRot: 0.28, messyKeyRot: -0.35 },
    { pos: [0.35, 0, -2.15], rotY: 0, messyRot: -0.24, messyKeyRot: 0.3 },
    { pos: [1.85, 0, -1.65], rotY: -Math.PI / 4, messyRot: 0.22, messyKeyRot: -0.28 },
  ];

  // 3 swivel chairs paired with stations
  const chairs = [
    {
      messyPos: [-1.75, 0, -0.75],
      neatPos: [-1.45, 0, -1.32],
      messyRot: 0.9,
      neatRot: 0,
    },
    {
      messyPos: [0.68, 0, -0.58],
      neatPos: [0.35, 0, -1.32],
      messyRot: -1.1,
      neatRot: 0,
    },
    {
      messyPos: [0.95, 0, -0.25],
      neatPos: [1.28, 0, -1.08],
      messyRot: 1.4,
      neatRot: -Math.PI / 4,
    },
  ];

  useFrame((_, delta) => {
    const speed = Math.min(1, delta * 5);

    // 1. Cables animation
    cableAnim.current = THREE.MathUtils.lerp(
      cableAnim.current,
      taskStates.cables === 'completed' ? 1 : 0,
      speed
    );
    if (messyCablesRef.current) {
      messyCablesRef.current.visible = cableAnim.current < 0.96;
      messyCablesRef.current.scale.setScalar(Math.max(0.001, 1 - cableAnim.current));
    }
    if (neatCablesRef.current) {
      neatCablesRef.current.visible = cableAnim.current > 0.05;
      neatCablesRef.current.scale.setScalar(Math.max(0.01, cableAnim.current));
    }

    // 2. Workstations alignment animation
    stationAnim.current = THREE.MathUtils.lerp(
      stationAnim.current,
      taskStates.workstations === 'completed' ? 1 : 0,
      speed
    );
    stationRefs.current.forEach((refs, idx) => {
      if (!refs) return;
      const st = stations[idx];
      if (refs.monitor) {
        refs.monitor.rotation.y = THREE.MathUtils.lerp(st.messyRot, 0, stationAnim.current);
      }
      if (refs.keyboard) {
        refs.keyboard.rotation.y = THREE.MathUtils.lerp(st.messyKeyRot, 0, stationAnim.current);
      }
      if (refs.mouse) {
        refs.mouse.position.x = THREE.MathUtils.lerp(0.42, 0.34, stationAnim.current);
        refs.mouse.rotation.y = THREE.MathUtils.lerp(0.65, 0, stationAnim.current);
      }
    });

    // 3. Chairs alignment animation
    chairAnim.current = THREE.MathUtils.lerp(
      chairAnim.current,
      taskStates.chairs === 'completed' ? 1 : 0,
      speed
    );
    chairRefs.current.forEach((chairGroup, idx) => {
      if (!chairGroup) return;
      const c = chairs[idx];
      chairGroup.position.set(
        THREE.MathUtils.lerp(c.messyPos[0], c.neatPos[0], chairAnim.current),
        0,
        THREE.MathUtils.lerp(c.messyPos[2], c.neatPos[2], chairAnim.current)
      );
      chairGroup.rotation.y = THREE.MathUtils.lerp(c.messyRot, c.neatRot, chairAnim.current);
    });

    // 4. Desk clutter animation
    clutterAnim.current = THREE.MathUtils.lerp(
      clutterAnim.current,
      taskStates.desk_clutter === 'completed' ? 1 : 0,
      speed
    );
    if (clutterRef.current) {
      clutterRef.current.visible = clutterAnim.current < 0.96;
      clutterRef.current.scale.setScalar(Math.max(0.001, 1 - clutterAnim.current));
      clutterRef.current.position.y = clutterAnim.current * 0.25;
    }
    if (neatTrayRef.current) {
      neatTrayRef.current.visible = clutterAnim.current > 0.05;
      neatTrayRef.current.scale.setScalar(Math.max(0.01, clutterAnim.current));
    }
  });

  return (
    <group>
      {/* Left Wall Lab Equipment Rack / Server Cabinet */}
      <group position={[-2.48, 0, -0.45]}>
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 2.1, 1.15]} />
          <meshStandardMaterial color="#383E46" roughness={0.6} />
        </mesh>
        {/* Rack unit bays & status LEDs */}
        {[0.45, 0.85, 1.25, 1.65].map((yPos, i) => (
          <group key={i} position={[0.37, yPos, 0]}>
            <mesh>
              <boxGeometry args={[0.04, 0.26, 0.96]} />
              <meshStandardMaterial color="#25292E" />
            </mesh>
            <mesh position={[0.025, 0.04, -0.34]}>
              <boxGeometry args={[0.02, 0.04, 0.06]} />
              <meshStandardMaterial
                color={progressRatio > 0.5 ? '#7FA186' : '#E6C46A'}
                emissive={progressRatio > 0.5 ? '#7FA186' : '#E6C46A'}
                emissiveIntensity={0.8}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Lab Whiteboard on Left Wall */}
      <group position={[-2.92, 1.95, 1.25]}>
        <mesh castShadow>
          <boxGeometry args={[0.06, 1.1, 1.75]} />
          <meshStandardMaterial color="#8E96A0" />
        </mesh>
        <mesh position={[0.025, 0, 0]}>
          <boxGeometry args={[0.03, 0.96, 1.6]} />
          <meshStandardMaterial color="#FAF8F4" roughness={0.4} />
        </mesh>
      </group>

      {/* Long Lab Bench Desks */}
      <group position={[-0.55, 0, -2.18]}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.55, 0.09, 1.02]} />
          <meshStandardMaterial color="#D4CEC4" roughness={0.65} />
        </mesh>
        {[
          [-1.68, 0.38, -0.42],
          [1.68, 0.38, -0.42],
          [-1.68, 0.38, 0.42],
          [1.68, 0.38, 0.42],
        ].map((p, i) => (
          <mesh key={i} position={p} castShadow>
            <boxGeometry args={[0.09, 0.76, 0.09]} />
            <meshStandardMaterial color="#3A3F45" />
          </mesh>
        ))}
      </group>

      {/* Corner Side Lab Desk */}
      <group position={[1.85, 0, -1.65]} rotation={[0, -Math.PI / 4, 0]}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.09, 0.92]} />
          <meshStandardMaterial color="#D4CEC4" roughness={0.65} />
        </mesh>
        {[
          [-0.64, 0.38, -0.38],
          [0.64, 0.38, -0.38],
          [-0.64, 0.38, 0.38],
          [0.64, 0.38, 0.38],
        ].map((p, i) => (
          <mesh key={i} position={p} castShadow>
            <boxGeometry args={[0.08, 0.76, 0.08]} />
            <meshStandardMaterial color="#3A3F45" />
          </mesh>
        ))}
      </group>

      {/* TASK: WORKSTATIONS (Monitors, Keyboards, Mice, PC Towers) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('workstations');
        }}
        {...stationHover.bind}
      >
        {stations.map((st, idx) => (
          <group key={idx} position={st.pos} rotation={[0, st.rotY, 0]}>
            {/* PC Tower */}
            <mesh position={[-0.56, 1.03, -0.18]} castShadow>
              <boxGeometry args={[0.22, 0.42, 0.4]} />
              <meshStandardMaterial color="#2D3136" roughness={0.5} />
            </mesh>
            <mesh position={[-0.56, 1.14, 0.025]}>
              <boxGeometry args={[0.04, 0.08, 0.02]} />
              <meshStandardMaterial
                color={taskStates.workstations === 'completed' ? '#7FA186' : '#E6C46A'}
                emissive={taskStates.workstations === 'completed' ? '#7FA186' : '#E6C46A'}
                emissiveIntensity={0.85}
              />
            </mesh>

            {/* Monitor */}
            <group
              ref={(el) => {
                stationRefs.current[idx] = { ...stationRefs.current[idx], monitor: el };
              }}
              position={[0.04, 0.84, -0.22]}
            >
              <mesh position={[0, 0.03, 0]} castShadow>
                <boxGeometry args={[0.24, 0.04, 0.18]} />
                <meshStandardMaterial color="#2A2E33" />
              </mesh>
              <mesh position={[0, 0.14, -0.04]} castShadow>
                <boxGeometry args={[0.06, 0.22, 0.05]} />
                <meshStandardMaterial color="#2A2E33" />
              </mesh>
              <mesh position={[0, 0.34, 0]} castShadow>
                <boxGeometry args={[0.76, 0.46, 0.05]} />
                <meshStandardMaterial color="#23262A" />
              </mesh>
              {/* Glowing Screen */}
              <mesh position={[0, 0.34, 0.03]}>
                <planeGeometry args={[0.68, 0.38]} />
                <meshStandardMaterial
                  color={taskStates.workstations === 'completed' ? '#CDE8F6' : '#7B8A99'}
                  emissive={taskStates.workstations === 'completed' ? '#9FD4F2' : '#4C5A66'}
                  emissiveIntensity={taskStates.workstations === 'completed' ? 0.55 : 0.22}
                />
              </mesh>
            </group>

            {/* Keyboard */}
            <mesh
              ref={(el) => {
                stationRefs.current[idx] = { ...stationRefs.current[idx], keyboard: el };
              }}
              position={[-0.02, 0.84, 0.16]}
              castShadow
            >
              <boxGeometry args={[0.44, 0.028, 0.16]} />
              <meshStandardMaterial color="#3A3F45" />
            </mesh>

            {/* Mouse */}
            <mesh
              ref={(el) => {
                stationRefs.current[idx] = { ...stationRefs.current[idx], mouse: el };
              }}
              position={[0.38, 0.84, 0.18]}
              castShadow
            >
              <boxGeometry args={[0.08, 0.03, 0.12]} />
              <meshStandardMaterial color="#25292E" />
            </mesh>
          </group>
        ))}

        <InteractiveBeacon
          position={[-0.55, 1.52, -2.0]}
          active={taskStates.workstations === 'ready_for_virtual'}
          hovered={(stationHover.hovered || focusedTaskId === 'workstations') && taskStates.workstations !== 'completed'}
          label={taskStates.workstations === 'ready_for_virtual' ? 'Tap stations to align' : 'Workstations'}
        />
      </group>

      {/* TASK: SWIVEL CHAIRS */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('chairs');
        }}
        {...chairHover.bind}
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
            {/* 5-star caster base */}
            <mesh position={[0, 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.28, 0.05, 5]} />
              <meshStandardMaterial color="#2A2E33" />
            </mesh>
            {/* Hydraulic stem */}
            <mesh position={[0, 0.24, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.04, 0.36, 8]} />
              <meshStandardMaterial color="#3C424A" />
            </mesh>
            {/* Seat */}
            <mesh position={[0, 0.44, 0]} castShadow>
              <boxGeometry args={[0.48, 0.08, 0.46]} />
              <meshStandardMaterial color={accentColor} roughness={0.75} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, 0.76, 0.2]} castShadow>
              <boxGeometry args={[0.44, 0.52, 0.07]} />
              <meshStandardMaterial color={accentColor} roughness={0.75} />
            </mesh>
          </group>
        ))}

        <InteractiveBeacon
          position={[0.35, 1.15, -0.65]}
          active={taskStates.chairs === 'ready_for_virtual'}
          hovered={(chairHover.hovered || focusedTaskId === 'chairs') && taskStates.chairs !== 'completed'}
          label={taskStates.chairs === 'ready_for_virtual' ? 'Tap chairs to tuck in' : 'Swivel Chairs'}
        />
      </group>

      {/* TASK: TANGLED LAB CABLES */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('cables');
        }}
        {...cableHover.bind}
      >
        {/* Messy tangled cables on floor & hanging */}
        <group ref={messyCablesRef}>
          {[
            { pos: [-0.85, 0.04, -0.35], rot: [0, 0.4, 0], color: '#2F343B', len: 1.35 },
            { pos: [-0.1, 0.04, 0.18], rot: [0, -0.65, 0], color: '#5A9BD5', len: 1.5 },
            { pos: [0.45, 0.04, -0.15], rot: [0, 0.9, 0], color: '#2F343B', len: 1.2 },
            { pos: [-0.45, 0.04, 0.45], rot: [0, 0.25, 0], color: '#E6C46A', len: 1.05 },
            { pos: [-1.2, 0.42, -1.62], rot: [0.65, 0.2, 0.3], color: '#5A9BD5', len: 0.85 },
          ].map((cab, i) => (
            <mesh key={i} position={cab.pos} rotation={cab.rot} castShadow>
              <boxGeometry args={[cab.len, 0.045, 0.055]} />
              <meshStandardMaterial color={cab.color} roughness={0.6} />
            </mesh>
          ))}
        </group>

        {/* Neatly routed cable tray behind desks */}
        <group ref={neatCablesRef} visible={false}>
          <mesh position={[-0.55, 0.62, -2.58]} castShadow>
            <boxGeometry args={[3.2, 0.06, 0.08]} />
            <meshStandardMaterial color="#5A9BD5" />
          </mesh>
        </group>

        <InteractiveBeacon
          position={[-0.25, 0.72, 0.15]}
          active={taskStates.cables === 'ready_for_virtual'}
          hovered={(cableHover.hovered || focusedTaskId === 'cables') && taskStates.cables !== 'completed'}
          label={taskStates.cables === 'ready_for_virtual' ? 'Tap cables to route neatly' : 'Tangled Cables'}
        />
      </group>

      {/* TASK: LAB BENCH CLUTTER (papers, cups, USB drives) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('desk_clutter');
        }}
        {...clutterHover.bind}
      >
        <group ref={clutterRef}>
          {/* Crooked lab handouts & cups on desks */}
          <mesh position={[-0.85, 0.84, -1.92]} rotation={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.26, 0.015, 0.34]} />
            <meshStandardMaterial color="#FAF6EE" />
          </mesh>
          <mesh position={[1.15, 0.84, -1.92]} rotation={[0, -0.5, 0]} castShadow>
            <boxGeometry args={[0.24, 0.02, 0.3]} />
            <meshStandardMaterial color="#E6DEC8" />
          </mesh>
          {/* Tilted coffee cups */}
          <mesh position={[1.65, 0.9, -1.35]} castShadow>
            <cylinderGeometry args={[0.055, 0.045, 0.13, 10]} />
            <meshStandardMaterial color="#C97B6B" />
          </mesh>
          <mesh position={[-1.95, 0.9, -1.85]} castShadow>
            <cylinderGeometry args={[0.055, 0.045, 0.13, 10]} />
            <meshStandardMaterial color="#E6C46A" />
          </mesh>
          {/* Loose USB & notebook */}
          <mesh position={[1.42, 0.85, -1.55]} rotation={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[0.22, 0.03, 0.16]} />
            <meshStandardMaterial color="#5E8367" />
          </mesh>
        </group>

        <group ref={neatTrayRef} visible={false}>
          <mesh position={[1.85, 0.86, -1.85]} castShadow>
            <boxGeometry args={[0.28, 0.05, 0.22]} />
            <meshStandardMaterial color="#5E8367" />
          </mesh>
        </group>

        <InteractiveBeacon
          position={[1.55, 1.42, -1.45]}
          active={taskStates.desk_clutter === 'ready_for_virtual'}
          hovered={(clutterHover.hovered || focusedTaskId === 'desk_clutter') && taskStates.desk_clutter !== 'completed'}
          label={taskStates.desk_clutter === 'ready_for_virtual' ? 'Tap bench clutter to clear' : 'Bench Clutter'}
        />
      </group>

      {/* TASK: LAB TRASH BIN */}
      <TrashObject
        status={taskStates.trash}
        isFocused={focusedTaskId === 'trash'}
        onInteract={onInteract}
        binPosition={[2.38, 0, 0.35]}
        bagPosition={[1.88, 0.24, 0.92]}
      />
    </group>
  );
}
