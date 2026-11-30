import { useEffect, useMemo, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createConcept, disposeObject, studioEnvironment } from './conceptModel'

function Devices({ finish, progress, single, onReady, requestDraw, showcase }: { finish: string; progress: MutableRefObject<number>; single: boolean; onReady?: () => void; requestDraw?: MutableRefObject<() => void>; showcase: boolean }) {
  const { gl, scene, invalidate } = useThree()
  const [front, rear] = useMemo(() => [
    createConcept(showcase ? '#733a4b' : '#4f659d', true, showcase),
    createConcept(showcase ? '#718faf' : '#586d9f', false),
  ], [showcase])
  const color = useMemo(() => new THREE.Color(), [])
  const ready = useMemo(() => ({ sent: false }), [])

  useEffect(() => {
    const env = studioEnvironment(gl)
    scene.environment = env.texture
    return () => { scene.environment = null; env.dispose() }
  }, [gl, scene])
  useEffect(() => {
    if (requestDraw) requestDraw.current = invalidate
    return () => { if (requestDraw) requestDraw.current = () => {} }
  }, [requestDraw,invalidate])
  useEffect(() => { invalidate() }, [finish,invalidate])
  useEffect(() => () => {
    disposeObject(front.group)
    disposeObject(rear.group)
  }, [front,rear])

  useFrame((_, delta) => {
    const p = Math.max(0, Math.min(1, progress.current))
    const rotation = showcase
      ? p < .42 ? p / .42 * Math.PI / 2 : Math.PI / 2 + (p - .42) / .58 * Math.PI * 1.5
      : p < .6 ? p * 2.62 : p < .8 ? Math.PI / 2 + (p-.6) * 7.85398 : Math.PI + (p-.8) * Math.PI * 5
    const speed = 1 - Math.exp(-Math.min(.032, Math.max(.014,delta)) * 12)
    front.group.rotation.set(-.12, rotation + -.19 * Math.max(0,1-p*4), -.25 + p * .12)
    front.group.position.set(single ? 0 : -.42 + p * .27, -.02 + p * .18, .48)
    rear.group.rotation.set(.10, Math.PI + .35, -.37)
    rear.group.position.set(.71, .12, -.5)
    color.set(finish)
    for (const device of showcase ? [front] : [front,rear]) {
      device.frame.color.lerp(color,speed)
      device.back.color.lerp(color,speed)
    }
    if (Math.abs(front.frame.color.r-color.r)+Math.abs(front.frame.color.g-color.g)+Math.abs(front.frame.color.b-color.b)>.002) invalidate()
    if (!ready.sent) { ready.sent = true; requestAnimationFrame(() => onReady?.()) }
  })

  return <>
    <ambientLight intensity={.82} color={showcase ? '#f1c7d4' : '#b9d0ff'} />
    <directionalLight intensity={2.3} color={showcase ? '#ffe8e4' : '#e5eeff'} position={[-4,5,6]} />
    <directionalLight intensity={2.7} color="#7196ff" position={[5,2,-2]} />
    {!single && <primitive object={rear.group} />}
    <primitive object={front.group} />
  </>
}

export default function ConceptScene({ finish, progress, single = false, onReady, requestDraw, showcase = false }: { finish: string; progress: MutableRefObject<number>; single?: boolean; onReady?: () => void; requestDraw?: MutableRefObject<() => void>; showcase?: boolean }) {
  return <Canvas aria-hidden frameloop={single && !requestDraw?'always':'demand'} camera={{ position: [0,0,single ? 6.1 : 6.75], fov: 36 }} dpr={[1,matchMedia('(max-width: 660px)').matches?1:1.45]} gl={{ antialias: true, alpha: true }} onCreated={({gl}) => gl.setClearColor(0x000000,0)}>
    <Devices finish={finish} progress={progress} single={single} onReady={onReady} requestDraw={requestDraw} showcase={showcase} />
  </Canvas>
}
