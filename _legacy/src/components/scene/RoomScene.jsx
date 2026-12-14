import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomShell } from './RoomShell';
import { BedObject } from './BedObject';
import { WardrobeAndClothes } from './WardrobeAndClothes';
import { DeskObject } from './DeskObject';
import { TrashObject } from './TrashObject';
import { PlantObject } from './PlantObject';
import { ComputerLabEnvironment } from './ComputerLabEnvironment';
import { StudyEnvironment } from './StudyEnvironment';
import { BreakroomEnvironment } from './BreakroomEnvironment';
import { ConfettiBurst3D } from './ConfettiBurst3D';

const DIM_BG = new THREE.Color('#D8D3CA');
const WARM_BG = new THREE.Color('#FAF3E4');
const LAB_BG = new THREE.Color('#EDF2F6');

const DIM_AMBIENT = new THREE.Color('#9CA4AD');
const WARM_AMBIENT = new THREE.Color('#FFF4DF');

const DIM_KEY_LIGHT = new THREE.Color('#B8C0C8');
const WARM_KEY_LIGHT = new THREE.Color('#FFE8B8');

function DynamicLightingAndAtmosphere({ progressRatio, lampOn, blindsOpen, environmentId }) {
  const ambientRef = useRef();
  const dirLightRef = useRef();
  const warmLampLightRef = useRef();
  const bgColor = useMemo(() => new THREE.Color('#D8D3CA'), []);
  const targetColor = useMemo(() => new THREE.Color(), []);

  const targetBrightBg = environmentId === 'computer-lab' ? LAB_BG : WARM_BG;

  useFrame(({ scene }, delta) => {
    const t = Math.min(1, delta * 3);

    targetColor.lerpColors(DIM_BG, targetBrightBg, progressRatio);
    bgColor.lerp(targetColor, t);
    scene.background = bgColor;

    if (ambientRef.current) {
      targetColor.lerpColors(DIM_AMBIENT, WARM_AMBIENT, progressRatio);
      ambientRef.current.color.lerp(targetColor, t);
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        (blindsOpen ? 0.55 : 0.35) + progressRatio * 0.55,
        t
      );
    }

    if (dirLightRef.current) {
      targetColor.lerpColors(DIM_KEY_LIGHT, WARM_KEY_LIGHT, progressRatio);
      dirLightRef.current.color.lerp(targetColor, t);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(
        dirLightRef.current.intensity,
        (blindsOpen ? 0.75 : 0.45) + progressRatio * 1.15,
        t
      );
    }

    if (warmLampLightRef.current) {
      warmLampLightRef.current.intensity = THREE.MathUtils.lerp(
        warmLampLightRef.current.intensity,
        lampOn ? 0.35 + progressRatio * 1.6 : 0,
        t
      );
    }
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.55} color="#9CA4AD" />
      <directionalLight
        ref={dirLightRef}
        position={[7, 10, 6]}
        intensity={0.75}
        color="#B8C0C8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.25} color="#DCE7DC" />
      <pointLight
        ref={warmLampLightRef}
        position={[0.8, 1.8, -1.8]}
        intensity={0.35}
        distance={8}
        color="#FFE2A3"
      />
    </>
  );
}

export function RoomScene({
  environmentId = 'computer-lab',
  taskStates,
  completedCount,
  totalTasks,
  roomProfile,
  roomControls,
  focusedTaskId,
  burstEvent,
  onInteract,
  onToggleLamp,
  onToggleBlinds,
}) {
  const progressRatio = totalTasks > 0 ? completedCount / totalTasks : 0;

  return (
    <div className="relative w-full h-full touch-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [8.4, 7.2, 8.4], fov: 35, near: 0.1, far: 50 }}
      >
        <DynamicLightingAndAtmosphere
          progressRatio={progressRatio}
          lampOn={roomControls?.lampOn ?? true}
          blindsOpen={roomControls?.blindsOpen ?? true}
          environmentId={environmentId}
        />

        <group position={[0, -0.45, 0]}>
          <RoomShell
            progressRatio={progressRatio}
            completedCount={completedCount}
            roomProfile={roomProfile}
            blindsOpen={roomControls?.blindsOpen ?? true}
            onToggleBlinds={onToggleBlinds}
          />

          {environmentId === 'computer-lab' && (
            <ComputerLabEnvironment
              taskStates={taskStates}
              focusedTaskId={focusedTaskId}
              progressRatio={progressRatio}
              roomProfile={roomProfile}
              onInteract={onInteract}
            />
          )}

          {environmentId === 'study-office' && (
            <StudyEnvironment
              taskStates={taskStates}
              focusedTaskId={focusedTaskId}
              progressRatio={progressRatio}
              roomControls={roomControls}
              onInteract={onInteract}
              onToggleLamp={onToggleLamp}
            />
          )}

          {environmentId === 'breakroom' && (
            <BreakroomEnvironment
              taskStates={taskStates}
              focusedTaskId={focusedTaskId}
              roomProfile={roomProfile}
              onInteract={onInteract}
            />
          )}

          {environmentId === 'bedroom' && (
            <>
              <BedObject
                status={taskStates.bed}
                isFocused={focusedTaskId === 'bed'}
                onInteract={onInteract}
                accentColor={roomProfile?.accentColor || '#7FA186'}
              />
              <WardrobeAndClothes
                status={taskStates.clothes}
                isFocused={focusedTaskId === 'clothes'}
                onInteract={onInteract}
              />
              <DeskObject
                status={taskStates.desk}
                isFocused={focusedTaskId === 'desk'}
                progressRatio={progressRatio}
                onInteract={onInteract}
                lampOn={roomControls?.lampOn ?? true}
                onToggleLamp={onToggleLamp}
              />
              <TrashObject
                status={taskStates.trash}
                isFocused={focusedTaskId === 'trash'}
                onInteract={onInteract}
              />
              <PlantObject
                status={taskStates.plant}
                isFocused={focusedTaskId === 'plant'}
                onInteract={onInteract}
              />
            </>
          )}

          <ConfettiBurst3D burstEvent={burstEvent} />
        </group>

        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          minDistance={7.2}
          maxDistance={15}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.35}
          minAzimuthAngle={Math.PI / 14}
          maxAzimuthAngle={Math.PI / 2.15}
          target={[0, 0.55, 0]}
        />
      </Canvas>
    </div>
  );
}
