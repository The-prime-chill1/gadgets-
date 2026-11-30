import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Center, OrbitControls, useGLTF } from '@react-three/drei'
import { Color, Material, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { OrbitControls as OrbitControlsType } from 'three-stdlib'
import { studioEnvironment } from './conceptModel'

export type Angle = 'front' | 'side' | 'back' | '360°'
function Model({ src, finish }: { src: string; finish?: string }) {
  const { scene } = useGLTF(src)
  const model = useMemo(() => {
    const clone = scene.clone(true)
    if (finish) clone.traverse(item => {
      if (!(item instanceof Mesh)) return
      const tint = (material: Material) => {
        if (!(material instanceof MeshStandardMaterial) || !/body|shell|finish|frame/i.test(material.name)) return material
        const copy = material.clone()
        copy.color = new Color(finish)
        return copy
      }
      item.material = Array.isArray(item.material) ? item.material.map(tint) : tint(item.material)
    })
    return clone
  }, [scene,finish])
  return <Center><primitive object={model} /></Center>
}

function Controls({ angle, revision }: { angle: Angle; revision: number }) {
  const ref = useRef<OrbitControlsType>(null)
  const target = useRef<Vector3 | null>(null)
  const { camera, gl, scene } = useThree()
  useEffect(() => {
    const env = studioEnvironment(gl)
    scene.environment = env.texture
    return () => { scene.environment = null; env.dispose() }
  },[gl,scene])
  useEffect(() => {
    const d = camera.position.length()
    if (angle === '360°') { target.current = null; return }
    target.current = new Vector3(...(angle === 'side' ? [d,d*.03,0] : angle === 'back' ? [0,d*.05,-d] : [0,d*.05,d]) as [number,number,number])
  },[angle,revision,camera])
  useFrame((_,dt) => {
    if (!target.current) return
    camera.position.lerp(target.current, 1-Math.exp(-dt*9))
    ref.current?.update()
    if (camera.position.distanceTo(target.current) < .015) target.current = null
  })
  return <OrbitControls ref={ref} enablePan={false} autoRotate={angle==='360°'} autoRotateSpeed={1.15} onStart={() => { target.current = null }} />
}

export default function ModelCanvas({ src, angle, revision, finish }: {src: string; angle: Angle; revision: number; finish?: string}) {
  return <Canvas camera={{position:[0,0,5],fov:36}} dpr={[1,1.5]} gl={{antialias:true}} aria-label="Interactive product model">
    <ambientLight intensity={.9} /><directionalLight position={[-3,5,4]} intensity={2} />
    <Model src={src} finish={finish} />
    <Controls angle={angle} revision={revision} />
  </Canvas>
}
