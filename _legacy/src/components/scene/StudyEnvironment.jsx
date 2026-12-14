import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DeskObject } from './DeskObject';
import { TrashObject } from './TrashObject';
import { PlantObject } from './PlantObject';
import { InteractiveBeacon } from './InteractiveBeacon';

export function StudyEnvironment({
  taskStates,
  focusedTaskId,
  progressRatio,
  roomControls,
  onInteract,
  onToggleLamp,
}) {
  const [booksHovered, setBooksHovered] = useState(false);
  const [cablesHovered, setCablesHovered] = useState(false);

  const messyBooksRef = useRef();
  const neatBooksRef = useRef();
  const messyCablesRef = useRef();
  const neatCablesRef = useRef();

  const booksAnim = useRef(taskStates.bookshelf === 'completed' ? 1 : 0);
  const cablesAnim = useRef(taskStates.cables === 'completed' ? 1 : 0);

  useEffect(() => () => { document.body.style.cursor = 'auto'; }, []);

  useFrame((_, delta) => {
    const s = Math.min(1, delta * 5);
    booksAnim.current = THREE.MathUtils.lerp(
      booksAnim.current,
      taskStates.bookshelf === 'completed' ? 1 : 0,
      s
    );
    if (messyBooksRef.current) {
      messyBooksRef.current.visible = booksAnim.current < 0.96;
      messyBooksRef.current.scale.setScalar(Math.max(0.001, 1 - booksAnim.current));
    }
    if (neatBooksRef.current) {
      neatBooksRef.current.visible = booksAnim.current > 0.05;
      neatBooksRef.current.scale.setScalar(Math.max(0.01, booksAnim.current));
    }

    cablesAnim.current = THREE.MathUtils.lerp(
      cablesAnim.current,
      taskStates.cables === 'completed' ? 1 : 0,
      s
    );
    if (messyCablesRef.current) {
      messyCablesRef.current.visible = cablesAnim.current < 0.96;
      messyCablesRef.current.scale.setScalar(Math.max(0.001, 1 - cablesAnim.current));
    }
    if (neatCablesRef.current) {
      neatCablesRef.current.visible = cablesAnim.current > 0.05;
      neatCablesRef.current.scale.setScalar(Math.max(0.01, cablesAnim.current));
    }
  });

  return (
    <group>
      {/* Main Study Desk */}
      <DeskObject
        status={taskStates.desk_clutter}
        isFocused={focusedTaskId === 'desk_clutter'}
        progressRatio={progressRatio}
        onInteract={(id) => onInteract(id === 'desk' ? 'desk_clutter' : id)}
        position={[0.35, 0, -2.05]}
        lampOn={roomControls?.lampOn ?? true}
        onToggleLamp={onToggleLamp}
      />

      {/* TASK: BOOKSHELF */}
      <group
        position={[-2.38, 0, -0.55]}
        rotation={[0, Math.PI / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract('bookshelf');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setBooksHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setBooksHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 2.1, 0.56]} />
          <meshStandardMaterial color="#8E6747" roughness={0.78} />
        </mesh>
        {/* Shelf boards */}
        {[0.55, 1.1, 1.65].map((yPos, i) => (
          <mesh key={i} position={[0, yPos, 0.05]} castShadow>
            <boxGeometry args={[1.3, 0.06, 0.52]} />
            <meshStandardMaterial color="#A67C58" />
          </mesh>
        ))}

        {/* Crooked messy books */}
        <group ref={messyBooksRef}>
          {[
            { pos: [-0.35, 1.25, 0.14], rot: [0, 0.2, 0.45], color: '#C97B6B' },
            { pos: [0.15, 1.24, 0.14], rot: [0, -0.1, -0.55], color: '#6E859E' },
            { pos: [-0.15, 0.7, 0.16], rot: [0.3, 0, 0.65], color: '#E6C46A' },
            { pos: [0.32, 1.76, 0.14], rot: [0, 0.3, -0.4], color: '#5E8367' },
          ].map((b, idx) => (
            <mesh key={idx} position={b.pos} rotation={b.rot} castShadow>
              <boxGeometry args={[0.1, 0.32, 0.24]} />
              <meshStandardMaterial color={b.color} />
            </mesh>
          ))}
        </group>

        {/* Upright neat organized books */}
        <group ref={neatBooksRef} visible={false}>
          {[-0.44, -0.32, -0.2, -0.08, 0.04].map((xPos, i) => (
            <mesh key={i} position={[xPos, 1.28, 0.14]} castShadow>
              <boxGeometry args={[0.09, 0.32, 0.24]} />
              <meshStandardMaterial color={['#5E8367', '#7FA186', '#E6C46A', '#9D7452', '#6E859E'][i]} />
            </mesh>
          ))}
          {[-0.4, -0.28, -0.16].map((xPos, i) => (
            <mesh key={i} position={[xPos, 0.74, 0.14]} castShadow>
              <boxGeometry args={[0.09, 0.32, 0.24]} />
              <meshStandardMaterial color={['#C49A76', '#E6C46A', '#5E8367'][i]} />
            </mesh>
          ))}
        </group>
      </group>

      <InteractiveBeacon
        position={[-2.15, 2.25, -0.55]}
        active={taskStates.bookshelf === 'ready_for_virtual'}
        hovered={(booksHovered || focusedTaskId === 'bookshelf') && taskStates.bookshelf !== 'completed'}
        label={taskStates.bookshelf === 'ready_for_virtual' ? 'Tap bookshelf to organize' : 'Bookshelf'}
      />

      {/* TASK: LOOSE CHARGER CABLES */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onInteract('cables');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setCablesHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setCablesHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <group ref={messyCablesRef}>
          {[
            { pos: [-0.4, 0.04, 0.25], rot: 0.4, color: '#3C3833' },
            { pos: [0.15, 0.04, 0.55], rot: -0.6, color: '#E6C46A' },
            { pos: [-0.15, 0.04, 0.8], rot: 0.9, color: '#5A9BD5' },
          ].map((c, idx) => (
            <mesh key={idx} position={c.pos} rotation={[0, c.rot, 0]} castShadow>
              <boxGeometry args={[0.95, 0.04, 0.05]} />
              <meshStandardMaterial color={c.color} />
            </mesh>
          ))}
        </group>
        <group ref={neatCablesRef} visible={false}>
          <mesh position={[0.35, 0.04, -1.65]} castShadow>
            <torusGeometry args={[0.12, 0.025, 6, 12]} />
            <meshStandardMaterial color="#5E8367" />
          </mesh>
        </group>

        <InteractiveBeacon
          position={[-0.2, 0.72, 0.55]}
          active={taskStates.cables === 'ready_for_virtual'}
          hovered={(cablesHovered || focusedTaskId === 'cables') && taskStates.cables !== 'completed'}
          label={taskStates.cables === 'ready_for_virtual' ? 'Tap cables to coil' : 'Loose Cables'}
        />
      </group>

      <TrashObject
        status={taskStates.trash}
        isFocused={focusedTaskId === 'trash'}
        onInteract={onInteract}
        binPosition={[2.15, 0, -0.3]}
        bagPosition={[1.7, 0.24, 0.35]}
      />

      <PlantObject
        status={taskStates.plant}
        isFocused={focusedTaskId === 'plant'}
        onInteract={onInteract}
      />
    </group>
  );
}
