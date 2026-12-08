'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import { useMemo, useRef, Component, type ReactNode } from 'react';
import * as THREE from 'three';
import { seeded } from '@/lib/simulation';

export type Quality = 'low' | 'balanced' | 'high';
const vertex = `attribute float aSize; attribute float aPhase; varying float vEnergy; varying float vPhase; uniform float uTime; uniform float uScale; uniform float uLatent;
void main(){ vec3 p = position + uLatent * vec3(sin(uTime * .12 + aPhase * 6.28) * .18, cos(uTime * .17 + aPhase * 8.0) * .14, sin(uTime * .1 + aPhase * 5.0) * .22); vec4 mv = modelViewMatrix * vec4(p, 1.0); float wave = sin(position.x * 2.8 + position.y * 2.2 - uTime * .7); vEnergy = pow(max(0.0, wave), 12.0); vPhase = aPhase; gl_PointSize = min(18.0, aSize * uScale * (5.0 / -mv.z) * (1.0 + vEnergy * .65)); gl_Position = projectionMatrix * mv; }`;
const fragment = `varying float vEnergy; varying float vPhase; uniform float uColorMode;
void main(){ float d = length(gl_PointCoord - .5) * 2.; if(d > 1.) discard; float core = exp(-d * d * 14.); float halo = exp(-d * d * 3.) * .3; vec3 emerald = mix(vec3(.08,.46,.32), vec3(.42,1.,.74), vEnergy); vec3 cluster = .55 + .3 * cos(6.28 * (vPhase + vec3(0.,.3,.65))); vec3 col = mix(emerald, cluster, uColorMode); gl_FragColor = vec4(col * (1.0 + core * .6), (core + halo) * (.55 + vEnergy * .45)); }`;

function ParticleCloud({ mode, quality, reduced }: { mode: number; quality: Quality; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const pulseRef = useRef<THREE.Points>(null);
  const count = quality === 'high' ? 6500 : quality === 'balanced' ? 4000 : 1800;
  const cloud = useMemo(() => {
    const rand = seeded(2718 + mode);
    const positions = new Float32Array(count * 3), sizes = new Float32Array(count), phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      let x: number, y: number, z: number;
      if (mode === 1) {
        const cluster = i % 7, a = cluster / 7 * Math.PI * 2;
        const u = rand(), v = rand(), r = Math.sqrt(-2 * Math.log(Math.max(.001, u))) * .30;
        x = Math.cos(a) * 1.5 + r * Math.cos(v * 6.28);
        y = Math.sin(a) * .9 + (rand() - .5) * .85;
        z = Math.sin(a * 2) * .7 + r * Math.sin(v * 6.28);
        phases[i] = cluster / 7;
      } else {
        const theta = Math.acos(2 * rand() - 1), phi = rand() * Math.PI * 2;
        const depth = i % 5 === 0 ? Math.pow(rand(), .33) : .93 + rand() * .07;
        const fold = 1 + .065 * Math.sin(phi * 11 + theta * 5) * Math.sin(theta * 12) + .035 * Math.cos(phi * 17 - theta * 8);
        x = Math.sin(theta) * Math.cos(phi) * 1.52 * depth * fold;
        y = Math.cos(theta) * 1.23 * depth * fold;
        z = Math.sin(theta) * Math.sin(phi) * 1.06 * depth * fold;
        x += Math.sign(x) * .075;
        y += .12 * Math.cos(phi) - .08 * Math.cos(phi * 2);
        if (Math.abs(x) < .22 && y > .35) y -= (.22 - Math.abs(x)) * 1.2;
        if (i < count * .035) { x = (rand() - .5) * .24; y = -1 - rand() * .65; z = .05 + rand() * .25; }
        phases[i] = rand();
      }
      positions.set([x, y, z], i * 3); sizes[i] = (rand() * 2 + 1) * (i % 29 === 0 ? 1.65 : 1);
    }
    const lines: number[] = [], pulseStarts: number[][] = [], pulseEnds: number[][] = [];
    const step = quality === 'low' ? 14 : 25;
    for (let i = 0; i < count; i += 2) {
      for (let j = 0; j < step; j++) {
        const k = Math.floor(rand() * count);
        const d = (positions[i*3] - positions[k*3]) ** 2 + (positions[i*3+1] - positions[k*3+1]) ** 2 + (positions[i*3+2] - positions[k*3+2]) ** 2;
        if (mode !== 1 && d < .22 && d > .012) {
          const a = Array.from(positions.slice(i*3, i*3+3)), b = Array.from(positions.slice(k*3, k*3+3));
          lines.push(...a, ...b);
          if (pulseStarts.length < 90 && rand() > .6) { pulseStarts.push(a); pulseEnds.push(b); }
        }
      }
    }
    return { positions, sizes, phases, lines: new Float32Array(lines), pulseStarts, pulseEnds };
  }, [count, mode, quality]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uLatent: { value: mode === 1 ? 1 : 0 }, uScale: { value: 1.8 }, uColorMode: { value: mode === 1 ? .75 : 0 } }), [mode]);
  const pulses = useMemo(() => new Float32Array(cloud.pulseStarts.length * 3), [cloud]);
  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.getElapsedTime();
    if (group.current) { group.current.rotation.y = -.4 + t * .035; group.current.rotation.z = -.08 + Math.sin(t * .1) * .035; }
    if (material.current) material.current.uniforms.uTime.value = t;
    if (pulseRef.current && !reduced) {
      for (let i = 0; i < cloud.pulseStarts.length; i++) { const f = (t * .25 + i * .127) % 1; for (let k = 0; k < 3; k++) pulses[i*3+k] = THREE.MathUtils.lerp(cloud.pulseStarts[i][k], cloud.pulseEnds[i][k], f); }
      pulseRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });
  return <group ref={group}>
    <points><bufferGeometry><bufferAttribute attach="attributes-position" args={[cloud.positions, 3]} /><bufferAttribute attach="attributes-aSize" args={[cloud.sizes, 1]} /><bufferAttribute attach="attributes-aPhase" args={[cloud.phases, 1]} /></bufferGeometry><shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></points>
    <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[cloud.lines, 3]} /></bufferGeometry><lineBasicMaterial color={mode === 1 ? '#698a9a' : '#28966e'} transparent opacity={.13} depthWrite={false} blending={THREE.AdditiveBlending} /></lineSegments>
    <points ref={pulseRef}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pulses, 3]} /></bufferGeometry><pointsMaterial color="#a8ffe0" size={.018} transparent opacity={reduced ? 0 : .8} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
  </group>;
}

function Architecture({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (!reduced && group.current) group.current.rotation.y = -.35 + Math.sin(clock.elapsedTime * .08) * .2; if(pulse.current) pulse.current.position.y = reduced ? 0 : -1.7 + (clock.elapsedTime * .45 % 3.4); });
  return <group ref={group} rotation={[.14, -.35, -.08]}>
    {Array.from({ length: 7 }, (_, i) => <group key={i} position={[0, -1.65 + i * .53, 0]}>
      <mesh><boxGeometry args={[2.6, .075, .95]} /><meshBasicMaterial color={i === 0 || i === 6 ? '#67e8f9' : '#34d399'} transparent opacity={.075} /></mesh>
      <mesh><boxGeometry args={[2.6, .075, .95]} /><meshBasicMaterial color="#319475" wireframe transparent opacity={.5} /></mesh>
      {Array.from({ length: 8 }, (_, j) => <mesh key={j} position={[-1.05 + j * .3, .08, 0]}><boxGeometry args={[.16, .12, .5]} /><meshBasicMaterial color={i % 2 ? '#75c4c7' : '#4ac998'} transparent opacity={.5} /></mesh>)}
    </group>)}
    {[-1.18, -.6, 0, .6, 1.18].map((x, i) => <Line key={i} points={[[x, -1.65, .35], [x, 1.6, .35]]} color="#4fd4a0" opacity={.3} transparent lineWidth={.65} />)}
    <Line points={[[1.3,-1.65,0],[1.65,-1.65,0],[1.65,1.53,0],[1.3,1.53,0]]} color="#83b6c4" opacity={.45} transparent lineWidth={.6} />
    <mesh ref={pulse}><boxGeometry args={[2.6, .018, .95]} /><meshBasicMaterial color="#8fffd0" transparent opacity={.7} /></mesh>
  </group>;
}
const networkPositions: [number, number, number][] = [[0, .2, 0], [-1.6,.9,-.2], [1.6,.9,-.2], [-1.7,-.85,.3], [1.7,-.85,.3], [0,1.65,-.65], [0,-1.5,.4]];
function ComputeNetwork({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if(group.current && !reduced) group.current.rotation.y = Math.sin(clock.elapsedTime * .1) * .3; if(dots.current && !reduced) dots.current.children.forEach((dot, i) => { const f = (clock.elapsedTime * .25 + i * .18) % 1; dot.position.set(...networkPositions[i + 1]).multiplyScalar(f); dot.position.y += .2 * (1-f); }); });
  return <group ref={group} rotation={[.1,-.2,0]}>
    {networkPositions.map((p, i) => <group key={i} position={p}><mesh><boxGeometry args={i === 0 ? [.7,.55,.55] : [.43,.43,.43]} /><meshBasicMaterial color="#14392d" transparent opacity={.8} /></mesh><mesh><boxGeometry args={i === 0 ? [.7,.55,.55] : [.43,.43,.43]} /><meshBasicMaterial color={i === 0 ? '#80f3bf' : '#359b78'} wireframe /></mesh>{[0,1,2].map(j=><mesh key={j} position={[-.1+j*.1,-.1,.29]}><sphereGeometry args={[.015,6,6]}/><meshBasicMaterial color="#91fcd0"/></mesh>)}</group>)}
    {networkPositions.slice(1).map((p, i) => <Line key={i} points={[networkPositions[0], p]} color="#329374" transparent opacity={.45} lineWidth={.8} />)}
    <group ref={dots}>{networkPositions.slice(1).map((_,i)=><mesh key={i}><sphereGeometry args={[.035,8,8]}/><meshBasicMaterial color="#aaffdc"/></mesh>)}</group>
  </group>;
}
class SceneBoundary extends Component<{children: ReactNode}, {failed: boolean}> { state = {failed:false}; static getDerivedStateFromError() {return {failed:true};} render(){return this.state.failed ? <div className="webgl-fallback"><span className="status-dot" />3D display unavailable<br/><small>Enable hardware acceleration to render the visualization.</small></div> : this.props.children;} }
export default function VisualScene({ mode, quality, reduced }: { mode: number; quality: Quality; reduced: boolean }) {
  return <SceneBoundary><Canvas dpr={quality === 'low' ? 1 : quality === 'high' ? [1, 2] : [1, 1.5]} camera={{ position: [0, .12, 5.6], fov: 37 }} gl={{ antialias: true, alpha: true, powerPreference: quality === 'low' ? 'low-power' : 'high-performance' }} frameloop={reduced ? 'demand' : 'always'} fallback={<div className="webgl-fallback">WebGL unavailable. Telemetry remains active.</div>}>
    <fog attach="fog" args={['#080b0d', 6, 15]} />
    {mode === 2 ? <Architecture reduced={reduced} /> : mode === 4 ? <ComputeNetwork reduced={reduced} /> : <ParticleCloud mode={mode} quality={quality} reduced={reduced} />}
    <gridHelper args={[12, 36, '#173129', '#111c1a']} position={[0,-2.03,0]} material-transparent material-opacity={.28} />
    <OrbitControls enableZoom={false} enablePan={false} enableRotate={!reduced} autoRotate={false} minPolarAngle={Math.PI*.25} maxPolarAngle={Math.PI*.75} />
  </Canvas></SceneBoundary>;
}
