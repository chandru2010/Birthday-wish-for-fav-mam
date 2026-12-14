import React, { useMemo, useRef } from 'react';
import { Canvas, ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

type Props = {
  stage: number;
  ribbonPhase: 'wrapped' | 'focused' | 'loosening' | 'sliding' | 'settled';
  lidPhase: 'closed' | 'unseating' | 'open';
  cardPhase: 'inside' | 'rising' | 'clearing' | 'front' | 'hingeOpening' | 'opened';
  cakeStep: number;
  isCelebrated: boolean;
  prefersReducedMotion: boolean;
  onGiftClick: () => void;
  onEnvelopeClick: () => void;
};

const GOLD = '#DDB66E';
const PLUM = '#49265D';
const DARK_PLUM = '#281433';
const IVORY = '#FFF4E2';

const envelopeFoldShape = new THREE.Shape();
envelopeFoldShape.moveTo(-0.82, -0.48);
envelopeFoldShape.lineTo(0, 0.08);
envelopeFoldShape.lineTo(0.82, -0.48);
envelopeFoldShape.close();

const envelopeFlapShape = new THREE.Shape();
envelopeFlapShape.moveTo(-0.84, 0);
envelopeFlapShape.lineTo(0.84, 0);
envelopeFlapShape.lineTo(0, 0.62);
envelopeFlapShape.close();

function SatinRibbon({ visible, loosened }: { visible: boolean; loosened: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.scale.setScalar(1);
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, loosened ? -0.78 : 0, 4.5, delta);
    group.current.position.z = THREE.MathUtils.damp(group.current.position.z, loosened ? 2.05 : 0, 4.5, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, loosened ? 0.28 : 0, 4, delta);
    group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, loosened ? 0.12 : 0, 4, delta);
  });
  if (!visible) return null;
  return (
    <group ref={group}>
      {/* One continuous wrap: top cross-band, front drop, rear drop and side return. */}
      <mesh position={[0, 0.84, 0]} castShadow>
        <boxGeometry args={[0.34, 0.035, 2.52]} />
        <meshStandardMaterial color="#E7C783" metalness={0.62} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.04, -1.23]} castShadow>
        <boxGeometry args={[0.34, 1.62, 0.035]} />
        <meshStandardMaterial color="#D8AE62" metalness={0.58} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.04, 1.23]} castShadow>
        <boxGeometry args={[0.34, 1.62, 0.035]} />
        <meshStandardMaterial color="#D8AE62" metalness={0.58} roughness={0.3} />
      </mesh>
      <mesh position={[1.43, 0.04, 0]} castShadow>
        <boxGeometry args={[0.035, 1.62, 0.34]} />
        <meshStandardMaterial color="#D8AE62" metalness={0.58} roughness={0.3} />
      </mesh>
      {/* Bow loops and tails are attached to the same ribbon knot. */}
      <group position={[0, 0.91, 0]}>
        <mesh rotation={[0.18, 0, 0.48]} position={[-0.27, 0.08, 0]}>
          <torusGeometry args={[0.25, 0.065, 12, 32, Math.PI * 1.72]} />
          <meshStandardMaterial color="#F0D99F" metalness={0.55} roughness={0.24} />
        </mesh>
        <mesh rotation={[0.18, 0, -0.48]} position={[0.27, 0.08, 0]}>
          <torusGeometry args={[0.25, 0.065, 12, 32, Math.PI * 1.72]} />
          <meshStandardMaterial color="#D7AD60" metalness={0.58} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.12, 20, 16]} />
          <meshStandardMaterial color="#F4DFAF" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-0.18, -0.26, 0]} rotation={[0, 0, -0.22]}>
          <boxGeometry args={[0.13, 0.62, 0.035]} />
          <meshStandardMaterial color="#D9B36D" metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0.18, -0.26, 0]} rotation={[0, 0, 0.22]}>
          <boxGeometry args={[0.13, 0.62, 0.035]} />
          <meshStandardMaterial color="#EAD49A" metalness={0.55} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function Envelope({ phase, onClick }: { phase: Props['cardPhase']; onClick: () => void }) {
  const group = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current || !flap.current) return;
    const raised = phase === 'inside' ? 0.93 : phase === 'rising' ? 1.85 : 2.35;
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, raised, 4.5, delta);
    group.current.position.z = THREE.MathUtils.damp(group.current.position.z, phase === 'inside' ? -0.04 : 0.28, 4, delta);
    const open = phase === 'hingeOpening' || phase === 'opened';
    flap.current.rotation.x = THREE.MathUtils.damp(flap.current.rotation.x, open ? -Math.PI * 0.88 : 0, 5, delta);
  });
  return (
    <group ref={group} position={[0, 0.93, -0.04]} onClick={(event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); onClick(); }}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.075, 1.12]} />
        <meshStandardMaterial color="#EEDDBF" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.055, 0]} castShadow>
        <boxGeometry args={[1.68, 0.035, 1.08]} />
        <meshStandardMaterial color={IVORY} roughness={0.76} />
      </mesh>
      {/* Envelope triangular front folds. */}
      <mesh position={[0, 0.079, 0.01]} rotation={[0, 0, Math.PI]} >
        <shapeGeometry args={[envelopeFoldShape]} />
        <meshStandardMaterial color="#E3CBA6" side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      <group ref={flap} position={[0, 0.09, -0.53]}>
        <mesh rotation={[0, 0, 0]} position={[0, 0.015, 0.27]}>
          <shapeGeometry args={[envelopeFlapShape]} />
          <meshStandardMaterial color="#FFF5E5" side={THREE.DoubleSide} roughness={0.65} />
        </mesh>
      </group>
      <mesh position={[0, 0.105, 0.02]}>
        <circleGeometry args={[0.075, 24]} />
        <meshStandardMaterial color={GOLD} metalness={0.65} roughness={0.25} />
      </mesh>
    </group>
  );
}

function FloralCake({ visible, step }: { visible: boolean; step: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const target = !visible ? -0.25 : step < 2 ? 0.25 : step < 4 ? 0.68 : 1.0;
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, target, 3.6, delta);
    group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, visible ? 1 : 0.65, 3.8, delta));
  });
  const flowers = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2;
    return [Math.cos(angle) * 0.63, 0.91, Math.sin(angle) * 0.63] as [number, number, number];
  }), []);
  return (
    <group ref={group} position={[0.48, -0.25, 0.16]} visible={visible}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.82, 0.34, 48]} />
        <meshStandardMaterial color="#F6D7DF" roughness={0.43} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.68, 0.24, 48]} />
        <meshStandardMaterial color="#FFF0F2" roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.045, 48]} />
        <meshStandardMaterial color="#ECAFC1" roughness={0.4} />
      </mesh>
      {flowers.map((position, index) => (
        <group key={index} position={position}>
          {Array.from({ length: 5 }, (_, petal) => (
            <mesh key={petal} rotation={[0, (petal / 5) * Math.PI * 2, 0]} position={[0, 0, 0]}>
              <sphereGeometry args={[0.095, 12, 10]} />
              <meshStandardMaterial color={petal % 2 ? '#F7D6E0' : '#FFF0F3'} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 0.075, 0]}>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshStandardMaterial color="#D5A34E" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {[[-0.28, 0.58, -0.1], [0, 0.58, 0.08], [0.28, 0.58, -0.1]].map((p, index) => (
        <group key={index} position={p as [number, number, number]}>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.34, 10]} />
            <meshStandardMaterial color="#FFF8E8" />
          </mesh>
          <mesh position={[0, 0.38, 0]} visible={step >= 4}>
            <sphereGeometry args={[0.065, 12, 10]} />
            <meshBasicMaterial color="#FFC85A" />
          </mesh>
          {step >= 4 && <pointLight position={[0, 0.4, 0]} color="#FFC56A" intensity={0.8} distance={0.8} />}
        </group>
      ))}
    </group>
  );
}

function GiftModel(props: Props) {
  const lid = useRef<THREE.Group>(null);
  const bodyClick = (event: ThreeEvent<PointerEvent>) => {
    if (props.stage <= 2) {
      event.stopPropagation();
      props.onGiftClick();
    }
  };
  useFrame((_, delta) => {
    if (!lid.current) return;
    const target = props.lidPhase === 'open' ? -Math.PI * 0.76 : props.lidPhase === 'unseating' ? -0.28 : 0;
    lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, target, 3.5, delta);
  });
  const ribbonVisible = props.stage < 3;
  const loosened = props.ribbonPhase === 'sliding' || props.ribbonPhase === 'settled' || props.stage >= 2;
  const cakeVisible = props.stage >= 5 || props.cakeStep > 0;
  return (
    <group>
      {/* Gold-lined interior floor and four separate solid plum walls. */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[2.9, 0.18, 2.5]} />
        <meshStandardMaterial color="#3A1E49" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.84, -1.16]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 1.42, 0.18]} />
        <meshStandardMaterial color={PLUM} roughness={0.52} />
      </mesh>
      <mesh position={[-1.36, 0.84, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 1.42, 2.5]} />
        <meshStandardMaterial color="#351A43" roughness={0.52} />
      </mesh>
      <mesh position={[1.36, 0.84, 0]} castShadow receiveShadow onClick={bodyClick}>
        <boxGeometry args={[0.18, 1.42, 2.5]} />
        <meshStandardMaterial color="#5B326E" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.84, 1.16]} castShadow receiveShadow onClick={bodyClick}>
        <boxGeometry args={[2.9, 1.42, 0.18]} />
        <meshStandardMaterial color="#512B64" roughness={0.48} />
      </mesh>
      {/* Gold lining visible inside the cavity. */}
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[2.62, 0.025, 2.18]} />
        <meshStandardMaterial color="#D5AC69" metalness={0.35} roughness={0.48} />
      </mesh>
      {/* Rear hinge pivot is at the back edge; the entire thick lid rotates from it. */}
      <group ref={lid} position={[0, 1.52, -1.16]}>
        <mesh position={[0, 0.1, 0.58]} castShadow receiveShadow onClick={bodyClick}>
          <boxGeometry args={[3.08, 0.22, 2.72]} />
          <meshStandardMaterial color={PLUM} roughness={0.42} />
        </mesh>
        <mesh position={[0, -0.025, 0.58]}>
          <boxGeometry args={[2.88, 0.035, 2.5]} />
          <meshStandardMaterial color="#E8D09B" metalness={0.2} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.22, 0.58]}>
          <boxGeometry args={[3.0, 0.035, 2.64]} />
          <meshStandardMaterial color="#6A3C7A" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.22, 0.58]}>
          <boxGeometry args={[0.32, 0.045, 2.64]} />
          <meshStandardMaterial color="#DDB66E" metalness={0.6} roughness={0.28} />
        </mesh>
      </group>
      <SatinRibbon visible={ribbonVisible} loosened={loosened} />
      <Envelope phase={props.cardPhase} onClick={props.onEnvelopeClick} />
      <FloralCake visible={cakeVisible} step={props.cakeStep} />
      {/* Fine gold corner hardware adds scale and a crafted finish. */}
      {[-1, 1].map((side) => [-1, 1].map((front) => (
        <mesh key={side + ':' + front} position={[side * 1.38, 0.2, front * 1.19]}>
          <boxGeometry args={[0.045, 0.34, 0.045]} />
          <meshStandardMaterial color={GOLD} metalness={0.68} roughness={0.26} />
        </mesh>
      )))}
    </group>
  );
}

export const GiftBox3DScene: React.FC<Props> = (props) => (
  <div className="relative w-full h-[390px] sm:h-[500px] max-w-[760px] mx-auto" style={{ touchAction: 'pan-y' }}>
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [4.5, 3.25, 5.7], fov: 37, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      shadows
      onCreated={({ gl }) => { gl.setClearColor('#160D22', 0); }}
    >
      <ambientLight intensity={0.72} />
      <hemisphereLight args={['#FFF0D5', '#24142F', 0.9]} />
      <spotLight position={[3.5, 7, 4]} angle={0.48} penumbra={0.7} intensity={95} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 3, -2]} color="#D9B36D" intensity={20} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial transparent opacity={0.25} />
      </mesh>
      <GiftModel {...props} />
    </Canvas>
    {props.stage >= 4 && props.stage <= 5 && (
      <div className="pointer-events-none absolute left-1/2 top-[12%] -translate-x-1/2 w-[min(86%,420px)] rounded-xl border border-[#DDB66E]/45 bg-[#FFF6E8]/95 px-5 py-4 text-center shadow-2xl text-[#2B1938]">
        <p className="font-editorial italic text-xs sm:text-sm text-[#805B2C]">To our wonderful Computer Science Ma&apos;am...</p>
        <h3 className="font-serif font-bold text-xl sm:text-2xl mt-1">Happy Birthday, Ma&apos;am!</h3>
        <p className="font-editorial text-xs sm:text-sm leading-relaxed mt-2">Wishing you a day filled with happiness, laughter and beautiful memories.</p>
      </div>
    )}
  </div>
);
