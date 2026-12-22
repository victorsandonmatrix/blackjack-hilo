'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Card } from '../engine/types.ts';
import { isRed } from '../ui/lib.ts';

const W = 1.4;
const H = 2;
const DEPTH = 0.024;
const TEX_W = 420;
const TEX_H = 600;

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** ShapeGeometry usa coordenadas de mundo como UV; aquí se normalizan a 0–1. */
function faceGeometry(): THREE.ShapeGeometry {
  const g = new THREE.ShapeGeometry(roundedRect(W, H, 0.12), 8);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
  return g;
}

function texture(draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function faceTexture(card: Card, font: string): THREE.CanvasTexture {
  return texture((c) => {
    c.fillStyle = '#fbfaf7';
    c.fillRect(0, 0, TEX_W, TEX_H);
    c.fillStyle = isRed(card.suit) ? '#b3261e' : '#1a1a1a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '230px Georgia, serif';
    c.fillText(card.suit, TEX_W / 2, TEX_H / 2 + 10);
    const corner = () => {
      c.font = `700 92px ${font}`;
      c.fillText(card.rank, 66, 74);
      c.font = '70px Georgia, serif';
      c.fillText(card.suit, 66, 154);
    };
    corner();
    c.translate(TEX_W, TEX_H);
    c.rotate(Math.PI);
    corner();
  });
}

function backTexture(): THREE.CanvasTexture {
  return texture((c) => {
    c.fillStyle = '#fbfaf7';
    c.fillRect(0, 0, TEX_W, TEX_H);
    c.beginPath();
    c.roundRect(24, 24, TEX_W - 48, TEX_H - 48, 22);
    c.clip();
    c.fillStyle = '#7a1e22';
    c.fillRect(0, 0, TEX_W, TEX_H);
    c.strokeStyle = '#a5383b';
    c.lineWidth = 9;
    for (let i = -TEX_H; i < TEX_W + TEX_H; i += 38) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + TEX_H, TEX_H);
      c.moveTo(i + TEX_H, 0);
      c.lineTo(i, TEX_H);
      c.stroke();
    }
  });
}

interface Shared {
  face: THREE.ShapeGeometry;
  body: THREE.ExtrudeGeometry;
  back: THREE.CanvasTexture;
}

function Card3D({
  index, total, flipped, still, shared, map, onFlip,
}: {
  index: number; total: number; flipped: boolean; still: boolean;
  shared: Shared; map: THREE.Texture; onFlip: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const hover = useRef(false);
  const t = index - (total - 1) / 2; // −3 … 3
  const target = useMemo(() => new THREE.Vector3(t * 0.82, -(Math.abs(t) ** 1.7) * 0.13, index * 0.07), [t, index]);
  const fan = -t * 0.11;

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = still ? 60 : 5;
    const step = Math.min(dt, 0.05);
    const float = still ? 0 : Math.sin(clock.elapsedTime * 0.9 + index * 0.7) * 0.045;
    const lift = hover.current ? 0.22 : 0;
    g.position.x = THREE.MathUtils.damp(g.position.x, target.x, k, step);
    g.position.y = THREE.MathUtils.damp(g.position.y, target.y + float + lift, k, step);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, flipped ? 0 : Math.PI, k, step);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, fan, k, step);
    // Al girar de canto la carta se adelanta para no atravesar a sus vecinas.
    g.position.z = target.z + Math.sin(g.rotation.y) * 0.9;
  });

  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  return (
    <group
      ref={ref}
      position={[4 + index * 0.4, 3.4, target.z]}
      rotation={[0, Math.PI, 0.6]}
      onClick={(e) => {
        stop(e);
        onFlip();
      }}
      onPointerOver={(e) => {
        stop(e);
        hover.current = true;
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        hover.current = false;
        document.body.style.cursor = '';
      }}
    >
      <mesh geometry={shared.body} position-z={-DEPTH / 2}>
        <meshStandardMaterial color="#efeae0" roughness={0.7} />
      </mesh>
      <mesh geometry={shared.face} position-z={DEPTH / 2 + 0.002}>
        <meshStandardMaterial map={map} roughness={0.5} />
      </mesh>
      <mesh geometry={shared.face} position-z={-DEPTH / 2 - 0.002} rotation-y={Math.PI}>
        <meshStandardMaterial map={shared.back} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Fan({ cards, flipped, still, onFlip }: Props) {
  const group = useRef<THREE.Group>(null);
  const width = useThree((s) => s.viewport.width);
  const [font] = useState(() => getComputedStyle(document.documentElement).getPropertyValue('--font-grotesk') || 'sans-serif');

  const shared = useMemo<Shared>(
    () => ({
      face: faceGeometry(),
      body: new THREE.ExtrudeGeometry(roundedRect(W, H, 0.12), { depth: DEPTH, bevelEnabled: false, curveSegments: 8 }),
      back: backTexture(),
    }),
    [],
  );
  const faces = useMemo(() => cards.map((c) => faceTexture(c, font)), [cards, font]);
  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );

  useFrame(({ pointer }, dt) => {
    const g = group.current;
    if (!g || still) return;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.22, 3, Math.min(dt, 0.05));
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -0.12 - pointer.y * 0.12, 3, Math.min(dt, 0.05));
  });

  return (
    <group ref={group} position-y={0.45} rotation-x={-0.12} scale={Math.min(1.15, width / 8)}>
      {cards.map((c, i) => (
        <Card3D
          key={c.id}
          index={i}
          total={cards.length}
          flipped={flipped[i]}
          still={still}
          shared={shared}
          map={faces[i]}
          onFlip={() => onFlip(i)}
        />
      ))}
    </group>
  );
}

interface Props {
  cards: Card[];
  flipped: boolean[];
  still: boolean;
  onFlip: (i: number) => void;
}

export default function HeroScene(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  // Fuera de pantalla no se dibuja: ahorra batería.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Las texturas se dibujan con la fuente del sitio, así que se espera a que cargue.
  useEffect(() => {
    let alive = true;
    document.fonts.ready.then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div ref={box} className="size-full" aria-hidden="true">
      {ready && (
        <Canvas
          dpr={[1, 2]}
          frameloop={visible ? 'always' : 'never'}
          camera={{ position: [0, 0, 7], fov: 38 }}
          style={{ touchAction: 'pan-y' }}
        >
          <ambientLight intensity={1.5} />
          <directionalLight position={[3, 5, 6]} intensity={2} />
          <pointLight position={[-5, -2, 3]} intensity={14} color="#d9b45a" />
          <Fan {...props} />
        </Canvas>
      )}
    </div>
  );
}
