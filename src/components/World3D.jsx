import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Sparkles, Html } from '@react-three/drei';
import * as THREE from 'three';

const ROOM_W = 8;
const ROOM_D = 6;
const SIZE = { small: 0.55, medium: 1, large: 1.45 };
const WALL_KINDS = new Set(['window', 'door', 'tv']);
// items that can sit on top of furniture, and the top height of that furniture (before scaling)
const ON_SURFACE = new Set(['dishes', 'computer', 'books', 'bottle', 'paper', 'clothes', 'bag', 'pillow', 'plant', 'trash', 'box', 'misc', 'lamp', 'shoes']);
const SURFACE_TOP = { desk: 0.8, table: 0.8, bed: 0.66, cabinet: 0.9, sofa: 0.45 };

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

/** Turns the AI's photo-space positions into floor positions, nudging overlapping items apart. */
function layout(objects) {
  const placed = [];
  const sorted = [...objects].sort((a, b) => SIZE[b.size] - SIZE[a.size]);
  for (const o of sorted) {
    const s = SIZE[o.size];
    const onWall = WALL_KINDS.has(o.kind);
    let x = (o.x - 0.5) * (ROOM_W - 1.2);
    let z = onWall ? -ROOM_D / 2 + 0.06 : ROOM_D / 2 - 0.7 - o.depth * (ROOM_D - 1.6);
    const r = o.kind === 'rug' ? 0 : s * 0.75;
    if (ON_SURFACE.has(o.kind) && o.size !== 'large') {
      const host = placed.find((p) => SURFACE_TOP[p.kind] && Math.hypot(x - p.x, z - p.z) < p.r * 1.1);
      if (host) {
        const y = SURFACE_TOP[host.kind] * host.s;
        const k = o.kind === 'lamp' ? 0.4 : 1; // desk lamp, not floor lamp
        placed.push({ ...o, x: host.x + (x - host.x) * 0.5, z: host.z + (z - host.z) * 0.5, y, s: s * k, r: 0, onWall: false, onTop: true });
        continue;
      }
    }
    if (!onWall && r > 0) {
      for (let iter = 0; iter < 12; iter++) {
        let moved = false;
        for (const p of placed) {
          if (p.onWall || p.r === 0) continue;
          const dx = x - p.x;
          const dz = z - p.z;
          const dist = Math.hypot(dx, dz);
          const min = (r + p.r) * 0.85;
          if (dist < min) {
            const push = (min - dist) / 2 + 0.01;
            const nx = dist ? dx / dist : 1;
            const nz = dist ? dz / dist : 0;
            x += nx * push;
            z += nz * push;
            moved = true;
          }
        }
        x = Math.max(-ROOM_W / 2 + r * 0.7, Math.min(ROOM_W / 2 - r * 0.7, x));
        z = Math.max(-ROOM_D / 2 + r * 0.7, Math.min(ROOM_D / 2 - r * 0.7, z));
        if (!moved) break;
      }
    }
    placed.push({ ...o, x, z, y: 0, s, r, onWall });
  }
  return placed;
}

function Box({ args, position, color, ...rest }) {
  return (
    <mesh position={position} castShadow receiveShadow {...rest}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.75} />
    </mesh>
  );
}

function Legs({ w, d, h, color }) {
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
    <Box key={`${sx}${sz}`} args={[0.08, h, 0.08]} position={[sx * (w / 2 - 0.08), h / 2, sz * (d / 2 - 0.08)]} color={color} />
  ));
}

function Model({ kind, color, s, messy }) {
  const dark = shade(color, -0.15);
  const light = shade(color, 0.18);
  switch (kind) {
    case 'bed':
      return (
        <group scale={s}>
          <Box args={[1.6, 0.35, 2.2]} position={[0, 0.18, 0]} color={dark} />
          <Box args={[1.5, 0.22, 2.05]} position={[0, 0.46, 0.02]} color="#f4f1ea" />
          <Box args={[1.52, 0.12, 1.3]} position={messy ? [0.25, 0.62, 0.5] : [0, 0.6, 0.38]} rotation={messy ? [0.08, 0.35, 0.06] : [0, 0, 0]} color={color} />
          <Box args={[0.6, 0.14, 0.35]} position={messy ? [-0.5, 0.66, -0.4] : [-0.38, 0.64, -0.78]} rotation={messy ? [0, 0.7, 0.2] : [0, 0, 0]} color="#ffffff" />
          <Box args={[0.6, 0.14, 0.35]} position={[0.38, 0.64, -0.78]} color="#ffffff" />
          <Box args={[1.6, 0.9, 0.1]} position={[0, 0.45, -1.1]} color={dark} />
        </group>
      );
    case 'desk':
    case 'table':
      return (
        <group scale={s}>
          <Box args={[1.5, 0.07, 0.8]} position={[0, 0.76, 0]} color={color} />
          <Legs w={1.5} d={0.8} h={0.74} color={dark} />
        </group>
      );
    case 'chair':
      return (
        <group scale={s * 0.8}>
          <Box args={[0.55, 0.07, 0.55]} position={[0, 0.5, 0]} color={color} />
          <Box args={[0.55, 0.6, 0.07]} position={[0, 0.82, -0.25]} color={color} />
          <Legs w={0.55} d={0.55} h={0.48} color={dark} />
        </group>
      );
    case 'sofa':
      return (
        <group scale={s}>
          <Box args={[2, 0.4, 0.9]} position={[0, 0.25, 0]} color={color} />
          <Box args={[2, 0.55, 0.22]} position={[0, 0.65, -0.34]} color={dark} />
          <Box args={[0.2, 0.35, 0.9]} position={[-0.95, 0.55, 0]} color={dark} />
          <Box args={[0.2, 0.35, 0.9]} position={[0.95, 0.55, 0]} color={dark} />
        </group>
      );
    case 'shelf':
      return (
        <group scale={s}>
          {[0.02, 0.5, 1, 1.5].map((y) => <Box key={y} args={[1.1, 0.05, 0.38]} position={[0, y + 0.03, 0]} color={color} />)}
          <Box args={[0.05, 1.56, 0.38]} position={[-0.55, 0.78, 0]} color={dark} />
          <Box args={[0.05, 1.56, 0.38]} position={[0.55, 0.78, 0]} color={dark} />
        </group>
      );
    case 'wardrobe':
    case 'cabinet': {
      const h = kind === 'wardrobe' ? 2 : 0.9;
      return (
        <group scale={s}>
          <Box args={[1.1, h, 0.55]} position={[0, h / 2, 0]} color={color} />
          <Box args={[0.02, h * 0.9, 0.02]} position={[0, h / 2, 0.28]} color={dark} />
          <Box args={[0.05, 0.18, 0.04]} position={[-0.08, h * 0.55, 0.29]} color="#d7c48a" />
          <Box args={[0.05, 0.18, 0.04]} position={[0.08, h * 0.55, 0.29]} color="#d7c48a" />
        </group>
      );
    }
    case 'plant':
      return (
        <group scale={s * 0.8}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.15, 0.4, 16]} />
            <meshStandardMaterial color="#c2673f" />
          </mesh>
          {[[0, 0.65, 0, 0.32], [0.16, 0.85, 0.05, 0.22], [-0.14, 0.8, -0.06, 0.24]].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <icosahedronGeometry args={[r, 0]} />
              <meshStandardMaterial color="#3f8f4a" flatShading />
            </mesh>
          ))}
        </group>
      );
    case 'lamp':
      return (
        <group scale={s}>
          <Box args={[0.3, 0.04, 0.3]} position={[0, 0.02, 0]} color={dark} />
          <Box args={[0.04, 1.4, 0.04]} position={[0, 0.72, 0]} color={dark} />
          <mesh position={[0, 1.45, 0]}>
            <coneGeometry args={[0.25, 0.3, 20, 1, true]} />
            <meshStandardMaterial color="#fff3c4" emissive="#ffd66b" emissiveIntensity={0.8} side={THREE.DoubleSide} />
          </mesh>
          <pointLight position={[0, 1.35, 0]} intensity={2} distance={3} color="#ffd98a" />
        </group>
      );
    case 'window':
      return (
        <group position={[0, 1.7, 0]} scale={s}>
          <Box args={[1.5, 1.1, 0.05]} position={[0, 0, 0]} color="#f7f4ee" />
          <mesh position={[0, 0, 0.03]}>
            <planeGeometry args={[1.35, 0.95]} />
            <meshStandardMaterial color="#bfe3ff" emissive="#9fd3ff" emissiveIntensity={0.6} />
          </mesh>
          <Box args={[0.04, 0.95, 0.02]} position={[0, 0, 0.05]} color="#f7f4ee" />
        </group>
      );
    case 'door':
      return (
        <group scale={s}>
          <Box args={[0.95, 2, 0.06]} position={[0, 1, 0]} color={color} />
          <Box args={[0.06, 0.06, 0.08]} position={[0.35, 1, 0.05]} color="#d7c48a" />
        </group>
      );
    case 'tv':
    case 'computer':
      return (
        <group position={[0, kind === 'tv' ? 1.3 : 0.5 * s, 0]} scale={s * (kind === 'tv' ? 1.1 : 0.6)}>
          <Box args={[1.2, 0.7, 0.06]} position={[0, 0, 0]} color="#1b1b1f" />
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[1.1, 0.6]} />
            <meshStandardMaterial color="#2a3b6e" emissive="#3550ff" emissiveIntensity={0.35} />
          </mesh>
          {kind === 'computer' && <Box args={[0.08, 0.5, 0.08]} position={[0, -0.6, 0]} color="#1b1b1f" />}
        </group>
      );
    case 'rug':
      return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={s} receiveShadow>
          <planeGeometry args={[2.2, 1.5]} />
          <meshStandardMaterial color={color} roughness={1} />
        </mesh>
      );
    case 'bin':
      return (
        <mesh position={[0, 0.25 * s, 0]} castShadow>
          <cylinderGeometry args={[0.2 * s, 0.17 * s, 0.5 * s, 16]} />
          <meshStandardMaterial color={color} />
        </mesh>
      );
    case 'clothes':
      return (
        <group scale={s}>
          {[[0, 0.04, 0, 0.3], [0.2, 0.09, 0.1, -0.5], [-0.15, 0.13, -0.05, 1.1]].map(([x, y, z, r], i) => (
            <Box key={i} args={[0.55, 0.06, 0.4]} position={[x, y, z]} rotation={[0, r, 0.05]} color={i % 2 ? light : color} />
          ))}
        </group>
      );
    case 'dishes':
      return (
        <group scale={s} position={[0, 0.02, 0]}>
          {[0, 0.04, 0.08].map((y, i) => (
            <mesh key={i} position={[i * 0.03, y, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.13, 0.04, 20]} />
              <meshStandardMaterial color="#f8f8f4" />
            </mesh>
          ))}
          <mesh position={[0.28, 0.06, 0.05]} castShadow>
            <cylinderGeometry args={[0.07, 0.06, 0.16, 14]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      );
    case 'trash':
    case 'paper':
      return (
        <group scale={s}>
          {[[0, 0.08, 0], [0.22, 0.06, 0.12], [-0.18, 0.07, -0.1], [0.05, 0.06, 0.25]].map((p, i) => (
            <mesh key={i} position={p} castShadow>
              <icosahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial color={kind === 'paper' ? '#f2efe6' : color} flatShading />
            </mesh>
          ))}
        </group>
      );
    case 'books':
      return (
        <group scale={s}>
          {['#c0392b', '#2f4bff', '#e1a82c', '#2d7a4b'].map((c, i) => (
            <Box key={c} args={[0.45, 0.07, 0.32]} position={[0, 0.04 + i * 0.075, 0]} rotation={[0, i * 0.25, 0]} color={c} />
          ))}
        </group>
      );
    case 'bottle':
      return (
        <mesh position={[0, 0.16 * s, 0]} castShadow>
          <cylinderGeometry args={[0.05 * s, 0.07 * s, 0.32 * s, 12]} />
          <meshStandardMaterial color={color} transparent opacity={0.85} />
        </mesh>
      );
    case 'shoes':
      return (
        <group scale={s}>
          <Box args={[0.14, 0.1, 0.32]} position={[-0.1, 0.05, 0]} rotation={[0, 0.3, 0]} color={color} />
          <Box args={[0.14, 0.1, 0.32]} position={[0.12, 0.05, 0.05]} rotation={[0, -0.5, 0]} color={color} />
        </group>
      );
    case 'pillow':
      return <Box args={[0.55, 0.16, 0.4]} position={[0, 0.08 * s, 0]} scale={s} color={color} />;
    case 'bag':
      return (
        <group scale={s}>
          <Box args={[0.45, 0.5, 0.25]} position={[0, 0.25, 0]} color={color} />
          <Box args={[0.3, 0.05, 0.05]} position={[0, 0.55, 0]} color={dark} />
        </group>
      );
    default:
      return <Box args={[0.5, 0.4, 0.5]} position={[0, 0.2 * s, 0]} scale={s} color={color} />;
  }
}

const SELF_MESS = new Set(['clothes', 'trash', 'paper', 'dishes', 'books', 'bottle', 'shoes', 'bag', 'box', 'misc']);

/** Little scattered bits around a messy piece of furniture, so mess is visible in the 3D room. */
function Clutter({ r, seed }) {
  const bits = [0, 1, 2].map((i) => {
    const a = seed * 1.7 + i * 2.1;
    return { x: Math.cos(a) * (r + 0.25), z: Math.sin(a) * (r + 0.25), rot: a, c: ['#ff31ab', '#fbff3e', '#ffffff'][i] };
  });
  return bits.map((b, i) => (
    <Box key={i} args={[0.3, 0.05, 0.22]} position={[b.x, 0.03, b.z]} rotation={[0, b.rot, 0]} color={b.c} />
  ));
}

function Placed({ item, hasChore, selected, onSelect, index }) {
  const ref = useRef();
  const ring = useRef();
  useFrame((state, dt) => {
    if (!ref.current) return;
    // pop-in animation, staggered by index
    const t = Math.max(0, state.clock.elapsedTime - index * 0.06);
    const target = t > 0 ? 1 : 0.001;
    const cur = ref.current.scale.x;
    ref.current.scale.setScalar(cur + (target - cur) * Math.min(1, dt * 7));
    if (ring.current) ring.current.material.opacity = 0.45 + Math.sin(state.clock.elapsedTime * 4) * 0.3;
  });
  return (
    <group position={[item.x, item.y, item.z]}>
      <group
        ref={ref}
        scale={0.001}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(item.id);
        }}
      >
        <Model kind={item.kind} color={item.color} s={item.s} messy={item.messy} />
        {item.messy && !item.onWall && !item.onTop && !SELF_MESS.has(item.kind) && <Clutter r={item.r} seed={index + 1} />}
      </group>
      {hasChore && !item.onWall && !item.onTop && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[item.r * 0.9 + 0.15, item.r * 0.9 + 0.3, 40]} />
          <meshBasicMaterial color="#ff31ab" transparent opacity={0.75} />
        </mesh>
      )}
      {(hasChore || selected) && (
        <Html position={[0, item.onWall ? 2.6 : item.s * 1.4 + 0.5, 0]} center distanceFactor={9} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={() => onSelect(item.id)}
            className={`whitespace-nowrap rounded-full border border-line px-2.5 py-1 text-[11px] font-bold shadow-hard-sm ${selected ? 'bg-ink text-paper' : 'bg-pop text-ink'}`}
          >
            {hasChore ? '! ' : ''}
            {item.label}
          </button>
        </Html>
      )}
    </group>
  );
}

function Room({ palette }) {
  const wall = palette?.wall || '#e7e0d2';
  const floor = palette?.floor || '#b99a78';
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial color={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.5, -ROOM_D / 2]} receiveShadow>
        <boxGeometry args={[ROOM_W, 3, 0.1]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[-ROOM_W / 2, 1.5, 0]} receiveShadow>
        <boxGeometry args={[0.1, 3, ROOM_D]} />
        <meshStandardMaterial color={shade(wall, -0.06)} />
      </mesh>
      {/* chunky outline base, matches the UI's ink borders */}
      <mesh position={[0, -0.135, 0]}>
        <boxGeometry args={[ROOM_W + 0.2, 0.24, ROOM_D + 0.2]} />
        <meshStandardMaterial color="#0b0b0d" />
      </mesh>
    </group>
  );
}

const CAMERA_DIR = new THREE.Vector3(9.5, 9, 11.5).normalize();

/** Pulls the camera back on narrow (portrait phone) screens so the whole room fits. */
function FitCamera() {
  const { camera, size, controls } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const distance = 15 * Math.min(1.9, Math.max(1, 1.2 / aspect));
    camera.position.copy(CAMERA_DIR).multiplyScalar(distance);
    camera.lookAt(0, 0.4, 0);
    controls?.update();
  }, [camera, size.width, size.height, controls]);
  return null;
}

export function World3D({ scan, chores, selectedId, onSelect }) {
  const placed = useMemo(() => layout(scan?.objects || []), [scan]);
  const choreObjects = useMemo(
    () => new Set(chores.filter((c) => c.status === 'pending' && c.objectId).map((c) => c.objectId)),
    [chores]
  );
  const clean = scan?.cleanliness ?? 0;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [9.5, 9, 11.5], fov: 38 }}
      onPointerMissed={() => onSelect(null)}
      className="touch-none"
    >
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 26, 48]} />
      <ambientLight intensity={0.6} color="#ffe9d1" />
      <pointLight position={[-5, 4.5, -3]} intensity={22} distance={14} color="#8b7bff" />
      <pointLight position={[5, 3, 5]} intensity={10} distance={12} color="#ff31ab" />
      <directionalLight position={[6, 10, 6]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <group position={[0, -0.6, 0]}>
        <Room palette={scan?.palette} />
        {placed.map((item, i) => (
          <Placed
            key={`${scan?.at}-${item.id}`}
            index={i}
            item={item}
            hasChore={choreObjects.has(item.id)}
            selected={selectedId === item.id}
            onSelect={onSelect}
          />
        ))}
        {clean >= 75 && <Sparkles count={40} scale={[ROOM_W, 2.5, ROOM_D]} position={[0, 1.4, 0]} size={4} speed={0.4} color="#fbff3e" />}
        <ContactShadows position={[0, 0.01, 0]} opacity={0.45} scale={12} blur={2} far={3} />
      </group>
      <FitCamera />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={7}
        maxDistance={34}
        minPolarAngle={0.4}
        maxPolarAngle={1.25}
        minAzimuthAngle={-0.2}
        maxAzimuthAngle={1.4}
        target={[0, 0.4, 0]}
      />
    </Canvas>
  );
}
