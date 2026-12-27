'use client';
import { useState as pakaiState, useEffect as pakaiEfek } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { LocateFixed, Minus, Plus, RotateCcw, RotateCw, SlidersHorizontal, Square } from 'lucide-react';
import { Html, MapControls } from '@react-three/drei';
import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { Laporan, Layers, View } from '@/types/kawal';
import { SILA } from '@/data/mock';
import { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';

export interface SceneProps { onPick?: (x: number, z: number) => void; titik?: { x: number; z: number }; items: Laporan[]; layers: Layers; view: View; selected?: Laporan; onSelect: (id: string) => void; scroll: MutableRefObject<number>; reduced: boolean; small: boolean; onReady: () => void; onFail: () => void; aktif?: boolean; onLost?: () => void }

const BLOK = Array.from({ length: 64 }, (_, i) => ({ x: (i % 8) * 1.5 - 5.25, z: Math.floor(i / 8) * 1.5 - 5.25, h: 0.4 + ((i * 37) % 11) / 8 })).filter((_, i) => i % 9 !== 4);

function Blok({ malam }: { malam: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D();
    BLOK.forEach((b, i) => { o.position.set(b.x, b.h / 2, b.z); o.scale.set(0.9, b.h, 0.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, BLOK.length]} castShadow receiveShadow>
    <boxGeometry /><meshStandardMaterial color={malam ? '#4a4d55' : '#F5F4EE'} roughness={0.85} />
  </instancedMesh>;
}

type Tinggi = (x: number, z: number) => number;
function Model({ onSiap, onPick }: { onSiap: (t: Tinggi) => void; onPick?: (x: number, z: number) => void }) {
  const ref = useRef<THREE.Group>(null);
  pakaiEfek(() => {
    const g = ref.current; if (!g) return;
    g.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    onSiap((x, z) => { ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObject(g, true)[0]?.point.y ?? 0; });
  }, [onSiap]);
    const { scene } = useGLTF('/model/peta.glb');
      const { s, pos } = useMemo(() => {
          const box = new THREE.Box3().setFromObject(scene);
              const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
                  const s = 12 / Math.max(size.x, size.z);
                      return { s, pos: [-c.x * s, -box.min.y * s, -c.z * s] as [number, number, number] };
                        }, [scene]);
                          return <group ref={ref} scale={s} position={pos} onClick={e => { e.stopPropagation(); if (e.delta < 5) onPick?.(e.point.x, e.point.z); }}><primitive object={scene} /></group>;
                          }

type Aksi = 'dekat' | 'jauh' | 'kiri' | 'kanan' | 'atas' | 'awal';
const TOMBOL = [['dekat', 'Perbesar', Plus], ['jauh', 'Perkecil', Minus], ['kiri', 'Putar ke kiri', RotateCcw], ['kanan', 'Putar ke kanan', RotateCw], ['atas', 'Lihat dari atas', Square], ['awal', 'Kembali ke awal', LocateFixed]] as const;

function Kendali({ selected, view, reduced, perintah }: Pick<SceneProps, 'selected' | 'view' | 'reduced'> & { perintah: { aksi: Aksi; n: number } }) {
  const ref = useRef<any>(null);
  const tujuan = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const camera = useThree(s => s.camera);
  const terbang = (x: number, z: number, d: number) => { tujuan.current = { target: new THREE.Vector3(x, 0, z), pos: new THREE.Vector3(x + 9 * d, (view === 'sila' ? 14 : 9) * d, z + 11 * d) }; };

  pakaiEfek(() => { if (selected) terbang(selected.grid_x, selected.grid_z, 0.6); }, [selected?.id]);
  pakaiEfek(() => { terbang(0, 0, 1); }, [view]);
  pakaiEfek(() => {
    const c = ref.current; if (!perintah.n || !c) return;
    const a = perintah.aksi;
    if (a === 'awal') { terbang(0, 0, 1); return; }
    const target = c.target.clone();
    const b = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
    if (a === 'dekat') b.radius = Math.max(5, b.radius * 0.75);
    if (a === 'jauh') b.radius = Math.min(32, b.radius * 1.33);
    if (a === 'kiri') b.theta -= Math.PI / 4;
    if (a === 'kanan') b.theta += Math.PI / 4;
    if (a === 'atas') b.phi = 0.01;
    tujuan.current = { target, pos: new THREE.Vector3().setFromSpherical(b).add(target) };
  }, [perintah.n]);

  useFrame((_, dt) => {
    const c = ref.current, g = tujuan.current; if (!c || !g) return;
    const k = reduced ? 1 : 1 - Math.exp(-8 * dt);
    camera.position.lerp(g.pos, k); c.target.lerp(g.target, k); c.update();
    if (camera.position.distanceTo(g.pos) < 0.05) tujuan.current = null;
  });
  // batasi geseran agar peta tidak hilang dari layar
  const jaga = () => {
    const c = ref.current; if (!c) return;
    const x = THREE.MathUtils.clamp(c.target.x, -7, 7), z = THREE.MathUtils.clamp(c.target.z, -7, 7);
    camera.position.x += x - c.target.x; camera.position.z += z - c.target.z;
    c.target.x = x; c.target.z = z;
  };
  return <MapControls ref={ref} minDistance={5} maxDistance={32} maxPolarAngle={1.3} onStart={() => { tujuan.current = null; }} onChange={jaga} />;
}

export default function KawalScene3D(p: SceneProps) {
  const { layers: l } = p;
  const hidup = useRef(true);
  pakaiEfek(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);
  const [t, setT] = pakaiState<{ y: Tinggi }>({ y: () => 0 });
  const [siap] = pakaiState(() => (y: Tinggi) => setT({ y }));
  const [perintah, setPerintah] = pakaiState<{ aksi: Aksi; n: number }>({ aksi: 'awal', n: 0 });
  return <div className="relative size-full" onPointerDown={e => { const d = e.currentTarget.querySelector('details'); if (d && !d.contains(e.target as Node)) d.open = false; }}><Canvas frameloop={p.aktif === false ? 'never' : 'always'} dpr={[1, 1.5]} shadows={!p.small} camera={{ position: [9, 9, 11], fov: p.small ? 68 : 40 }}
    onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); if (hidup.current) p.onLost?.(); }); p.onReady(); }}>
    <color attach="background" args={[l.malam ? '#18191B' : '#E8E5DB']} />
    <hemisphereLight args={['#ffffff', '#8a8778', l.malam ? 0.35 : 1.3]} />
    <directionalLight position={[6, 12, 4]} intensity={l.malam ? 0.3 : 1.6} castShadow={!p.small} />
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[13, 13]} /><meshStandardMaterial color={l.malam ? '#26282d' : '#cfcbbd'} /></mesh>
    <Suspense fallback={<Blok malam={l.malam} />}><Model onSiap={siap} onPick={p.onPick} /></Suspense>
    {l.malam && [-3, 0, 3].map(x => <group key={x} position={[x, t.y(x, x / 2) + 1.8, x / 2]}><mesh><sphereGeometry args={[0.12]} /><meshBasicMaterial color="#D8F23C" /></mesh><pointLight color="#D8F23C" intensity={5} distance={5} /></group>)}
    {l.banjir && p.items.filter(i => i.kategori === 'Banjir/Drainase').map(i => <mesh key={i.id} position={[i.grid_x, t.y(i.grid_x, i.grid_z) + 0.08, i.grid_z]} rotation-x={-Math.PI / 2}><circleGeometry args={[1.6, 32]} /><meshStandardMaterial color="#3b7fa6" transparent opacity={0.65} /></mesh>)}
    {l.akses && p.items.filter(i => i.kategori === 'Akses Disabilitas').map(i => <mesh key={i.id} position={[i.grid_x, t.y(i.grid_x, i.grid_z + 0.8) + 0.15, i.grid_z + 0.8]} rotation-x={0.3}><boxGeometry args={[1.4, 0.12, 1]} /><meshStandardMaterial color="#2f6f4e" /></mesh>)}
    {p.items.map(i => {
      const shape = i.status === 'selesai' ? 'rounded-sm' : i.mendesak ? 'rotate-45' : 'rounded-full';
      const label = i.status === 'selesai' ? 'Selesai' : i.mendesak ? 'Mendesak' : i.status === 'diproses' ? 'Diproses' : 'Menunggu';
      const bakti = l.bakti && (i.id === 'L1' || i.id === 'L5');
      return <Html key={i.id} position={[i.grid_x, t.y(i.grid_x, i.grid_z) + 1, i.grid_z]} center zIndexRange={[5, 0]}>
        <button onClick={() => p.onSelect(i.id)} aria-label={`${i.judul}, ${label}`} aria-pressed={p.selected?.id === i.id} className="pin">
          <span className={`pin-dot ${bakti ? 'pin-bakti' : ''}`}><span className={`block size-2.5 bg-[#18191B] ${shape}`} /></span>
          <span className="pin-tag">{p.view === 'sila' ? `Sila ${i.sila}: ${SILA[i.sila - 1]}` : label}</span>
        </button>
      </Html>;
    })}
    {p.titik && <mesh position={[p.titik.x, t.y(p.titik.x, p.titik.z) + 0.7, p.titik.z]} rotation-x={Math.PI}><coneGeometry args={[0.4, 1.4, 4]} /><meshBasicMaterial color="#D8F23C" /></mesh>}
    <Kendali selected={p.selected} view={p.view} reduced={p.reduced} perintah={perintah} />
  </Canvas>
  <details className="absolute right-3 top-[132px] z-10 flex flex-col items-end" onKeyDown={e => { if (e.key === 'Escape') e.currentTarget.open = false; }}>
    <summary aria-label="Kontrol peta" title="Kontrol peta" className="ml-auto grid size-12 cursor-pointer list-none place-items-center rounded-full border-[3px] border-[#18191B] bg-[var(--cream)] text-[var(--cocoa)] shadow-[3px_3px_0_#18191B] [&::-webkit-details-marker]:hidden"><SlidersHorizontal size={22} aria-hidden /></summary>
    <div className="mt-2 max-h-[45svh] w-48 overflow-y-auto rounded-2xl border-[3px] border-[#18191B] bg-[var(--cream)] p-1 text-[var(--cocoa)]">
      {TOMBOL.map(([aksi, nama, Ikon]) => <button key={aksi} type="button" onClick={() => setPerintah(x => ({ aksi, n: x.n + 1 }))} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-black/5"><Ikon size={18} aria-hidden />{nama}</button>)}
    </div>
  </details>
  </div>;
}
