import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const DIM_FLOOR = new THREE.Color('#9E958C');
const DEFAULT_WARM_FLOOR = new THREE.Color('#DCBC94');

const DIM_WALL = new THREE.Color('#CFCAC2');
const DEFAULT_WARM_WALL = new THREE.Color('#F7EFE0');

const DIM_WALL_SIDE = new THREE.Color('#C3BEB6');
const DEFAULT_WARM_WALL_SIDE = new THREE.Color('#EFE3CC');

const DIM_WINDOW = new THREE.Color('#7C8A96');
const WARM_WINDOW = new THREE.Color('#FFF0A8');

const DIM_RUG = new THREE.Color('#8E8A84');
const DEFAULT_WARM_RUG = new THREE.Color('#F0D999');

export function RoomShell({
  progressRatio,
  completedCount,
  roomProfile,
  blindsOpen = true,
  onToggleBlinds,
}) {
  const floorMatRef = useRef();
  const backWallMatRef = useRef();
  const leftWallMatRef = useRef();
  const windowMatRef = useRef();
  const sunbeamMatRef = useRef();
  const rugMatRef = useRef();

  const targetWarmFloor = useMemo(
    () => (roomProfile?.floorColor ? new THREE.Color(roomProfile.floorColor) : DEFAULT_WARM_FLOOR),
    [roomProfile?.floorColor]
  );
  const targetWarmWall = useMemo(
    () => (roomProfile?.wallColor ? new THREE.Color(roomProfile.wallColor) : DEFAULT_WARM_WALL),
    [roomProfile?.wallColor]
  );
  const targetWarmWallSide = useMemo(
    () =>
      roomProfile?.wallSideColor
        ? new THREE.Color(roomProfile.wallSideColor)
        : DEFAULT_WARM_WALL_SIDE,
    [roomProfile?.wallSideColor]
  );
  const targetWarmRug = useMemo(
    () => (roomProfile?.rugColor ? new THREE.Color(roomProfile.rugColor) : DEFAULT_WARM_RUG),
    [roomProfile?.rugColor]
  );

  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    const t = Math.min(1, delta * 3.5);

    if (floorMatRef.current) {
      tempColor.lerpColors(DIM_FLOOR, targetWarmFloor, 0.25 + progressRatio * 0.75);
      floorMatRef.current.color.lerp(tempColor, t);
    }
    if (backWallMatRef.current) {
      tempColor.lerpColors(DIM_WALL, targetWarmWall, 0.25 + progressRatio * 0.75);
      backWallMatRef.current.color.lerp(tempColor, t);
    }
    if (leftWallMatRef.current) {
      tempColor.lerpColors(DIM_WALL_SIDE, targetWarmWallSide, 0.25 + progressRatio * 0.75);
      leftWallMatRef.current.color.lerp(tempColor, t);
    }
    if (windowMatRef.current) {
      const sunFactor = blindsOpen ? progressRatio : 0.1;
      tempColor.lerpColors(DIM_WINDOW, WARM_WINDOW, sunFactor);
      windowMatRef.current.color.lerp(tempColor, t);
      windowMatRef.current.emissive.lerp(tempColor, t);
      windowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        windowMatRef.current.emissiveIntensity,
        blindsOpen ? 0.15 + progressRatio * 0.75 : 0.05,
        t
      );
    }
    if (sunbeamMatRef.current) {
      sunbeamMatRef.current.opacity = THREE.MathUtils.lerp(
        sunbeamMatRef.current.opacity,
        blindsOpen ? 0.02 + progressRatio * 0.15 : 0,
        t
      );
    }
    if (rugMatRef.current) {
      tempColor.lerpColors(DIM_RUG, targetWarmRug, 0.25 + progressRatio * 0.75);
      rugMatRef.current.color.lerp(tempColor, t);
    }
  });

  const extraClutter = (roomProfile?.clutterScore ?? 50) >= 60;
  const strayPapers = [
    { pos: [0.4, 0.025, 0.9], rot: 0.4, threshold: 1 },
    { pos: [-0.95, 0.025, -0.25], rot: -0.5, threshold: 2 },
    { pos: [0.95, 0.025, 1.35], rot: 0.85, threshold: 3 },
    { pos: [0.15, 0.025, -0.95], rot: -0.2, threshold: 4 },
    ...(extraClutter
      ? [
          { pos: [-0.25, 0.025, 1.85], rot: 1.1, threshold: 2 },
          { pos: [1.45, 0.025, 0.75], rot: -0.9, threshold: 4 },
        ]
      : []),
  ];

  const isMirrored = roomProfile?.layoutStyle === 'studio-mirror';
  const showBedroomWallArt = !roomProfile?.environmentId || roomProfile.environmentId === 'bedroom';

  return (
    <group>
      {/* Main floor slab */}
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[6.4, 0.28, 6.4]} />
        <meshStandardMaterial ref={floorMatRef} color="#9E958C" roughness={0.85} />
      </mesh>

      {/* Subtle wood plank accent lines */}
      {[-2.1, -1.05, 0, 1.05, 2.1].map((xPos, i) => (
        <mesh key={i} position={[xPos, 0.004, 0]} receiveShadow>
          <boxGeometry args={[0.02, 0.008, 6.1]} />
          <meshStandardMaterial color="#8F6E50" transparent opacity={0.22} />
        </mesh>
      ))}

      {/* Floor outer trim base */}
      <mesh position={[0, -0.32, 0]}>
        <boxGeometry args={[6.52, 0.12, 6.52]} />
        <meshStandardMaterial color="#6E4E37" roughness={0.9} />
      </mesh>

      {/* Back wall (z = -3.08) */}
      <mesh position={[0, 1.65, -3.08]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 3.3, 0.24]} />
        <meshStandardMaterial ref={backWallMatRef} color="#CFCAC2" roughness={0.9} />
      </mesh>

      {/* Left wall (x = -3.08) */}
      <mesh position={[-3.08, 1.65, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.24, 3.3, 6.4]} />
        <meshStandardMaterial ref={leftWallMatRef} color="#C3BEB6" roughness={0.9} />
      </mesh>

      {/* Baseboard trim */}
      <mesh position={[0.05, 0.1, -2.94]} receiveShadow>
        <boxGeometry args={[6.1, 0.2, 0.06]} />
        <meshStandardMaterial color="#9D7452" roughness={0.7} />
      </mesh>
      <mesh position={[-2.94, 0.1, 0.05]} receiveShadow>
        <boxGeometry args={[0.06, 0.2, 6.1]} />
        <meshStandardMaterial color="#9D7452" roughness={0.7} />
      </mesh>

      {/* Cozy Center Rug */}
      <group position={[isMirrored ? 0.25 : -0.1, 0.018, 0.45]}>
        <mesh receiveShadow>
          <boxGeometry args={[2.55, 0.03, 1.95]} />
          <meshStandardMaterial ref={rugMatRef} color="#8E8A84" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.005, 0]} receiveShadow>
          <boxGeometry args={[2.2, 0.03, 1.6]} />
          <meshStandardMaterial color="#FAF6EE" roughness={0.95} transparent opacity={0.55} />
        </mesh>
      </group>

      {/* Interactive Sunlit Window on Back Wall (click to toggle blinds/sunlight) */}
      <group
        position={[isMirrored ? -0.45 : -0.1, 1.95, -2.93]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleBlinds?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.55, 1.35, 0.08]} />
          <meshStandardMaterial color="#8E6747" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[1.35, 1.15, 0.05]} />
          <meshStandardMaterial
            ref={windowMatRef}
            color="#7C8A96"
            emissive="#7C8A96"
            emissiveIntensity={0.15}
            roughness={0.2}
          />
        </mesh>
        {/* Blinds slats when closed */}
        {!blindsOpen &&
          [-0.4, -0.2, 0, 0.2, 0.4].map((yOffset, i) => (
            <mesh key={i} position={[0, yOffset, 0.06]}>
              <boxGeometry args={[1.32, 0.14, 0.02]} />
              <meshStandardMaterial color="#E7DEC9" roughness={0.85} />
            </mesh>
          ))}
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.06, 1.2, 0.03]} />
          <meshStandardMaterial color="#8E6747" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[1.4, 0.06, 0.03]} />
          <meshStandardMaterial color="#8E6747" />
        </mesh>
        <mesh position={[0, -0.7, 0.08]} castShadow>
          <boxGeometry args={[1.7, 0.08, 0.18]} />
          <meshStandardMaterial color="#9D7452" roughness={0.7} />
        </mesh>
      </group>

      {/* Subtle warm sunbeam falling from window onto room floor */}
      <mesh position={[isMirrored ? -0.4 : -0.05, 0.85, -1.65]} rotation={[-0.55, 0, 0]}>
        <planeGeometry args={[1.3, 2.8]} />
        <meshBasicMaterial
          ref={sunbeamMatRef}
          color="#FBE89C"
          transparent
          opacity={0.02}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Wall art & shelf on Left Wall (Bedroom only; Lab/Study mount their own rack/shelf) */}
      {showBedroomWallArt && (
        <>
          <group position={[-2.92, 2.05, -1.65]}>
            <mesh castShadow>
              <boxGeometry args={[0.06, 0.68, 0.85]} />
              <meshStandardMaterial color="#8E6747" roughness={0.75} />
            </mesh>
            <mesh position={[0.02, 0, 0]}>
              <boxGeometry args={[0.04, 0.54, 0.7]} />
              <meshStandardMaterial color="#FAF6EE" roughness={0.8} />
            </mesh>
            <mesh position={[0.03, -0.05, 0.1]}>
              <boxGeometry args={[0.03, 0.25, 0.25]} />
              <meshStandardMaterial color={roomProfile?.accentColor || '#7FA186'} />
            </mesh>
            <mesh position={[0.03, 0.1, -0.14]}>
              <boxGeometry args={[0.03, 0.16, 0.16]} />
              <meshStandardMaterial color="#E6C46A" />
            </mesh>
          </group>

          <group position={[-2.82, 2.15, -0.35]}>
            <mesh castShadow>
              <boxGeometry args={[0.26, 0.06, 0.95]} />
              <meshStandardMaterial color="#9D7452" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.14, -0.2]} castShadow>
              <boxGeometry args={[0.16, 0.22, 0.07]} />
              <meshStandardMaterial color={roomProfile?.accentColor || '#7FA186'} />
            </mesh>
            <mesh position={[0, 0.12, -0.11]} castShadow>
              <boxGeometry args={[0.16, 0.18, 0.07]} />
              <meshStandardMaterial color="#E6C46A" />
            </mesh>
          </group>
        </>
      )}

      {/* Ambient scattered papers that clear as progress increases */}
      {strayPapers.map(
        (paper, idx) =>
          completedCount < paper.threshold && (
            <mesh
              key={idx}
              position={paper.pos}
              rotation={[-Math.PI / 2, 0, paper.rot]}
              receiveShadow
            >
              <planeGeometry args={[0.24, 0.18]} />
              <meshStandardMaterial color="#E8E2D5" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
          )
      )}
    </group>
  );
}
