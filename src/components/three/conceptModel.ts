import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

function box(w: number, h: number, d: number, r: number, material: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), material)
  mesh.position.set(x, y, z)
  return mesh
}

function screenTexture(showcase = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 1280
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = showcase ? '#1b0f16' : '#061124'
  ctx.fillRect(0, 0, 640, 1280)
  const glow = ctx.createRadialGradient(392, 445, 20, 392, 445, 755)
  glow.addColorStop(0, showcase ? '#6e3548' : '#263c94')
  glow.addColorStop(.48, showcase ? '#321f25' : '#101d47')
  glow.addColorStop(1, showcase ? '#130d13' : '#050913')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 640, 1280)
  for (let index = 0; index < 6; index++) {
    const shift = index * 101
    ctx.save()
    ctx.translate(350, (showcase ? 490 : 700) + shift)
    ctx.rotate(showcase ? -.35 : -.56)
    const ribbon = ctx.createLinearGradient(-710, -150, 600, 70)
    ribbon.addColorStop(0, showcase ? '#2a1420' : '#101843')
    ribbon.addColorStop(.37, showcase ? '#814758' : '#253e9c')
    ribbon.addColorStop(.61, (showcase
      ? ['#dba1ad', '#ab687d', '#e5b0b6', '#6e3b50', '#ce879b', '#582839']
      : ['#7d9aff', '#516dff', '#9fb1ff', '#4ea6ef', '#6c84e9', '#2f478e'])[index])
    ribbon.addColorStop(.73, showcase ? '#462831' : '#233572')
    ribbon.addColorStop(1, showcase ? '#21111b' : '#080d27')
    ctx.fillStyle = ribbon
    ctx.beginPath()
    ctx.ellipse(25, 14, 615 - index * 30, 187 - index * 14, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = showcase ? '#da9fac66' : '#849df566'
    ctx.lineWidth = 2
    ctx.stroke()
    const sheen = ctx.createLinearGradient(0, -168, 0, 162)
    sheen.addColorStop(0, '#e0e3ff88')
    sheen.addColorStop(.3, '#0a123600')
    sheen.addColorStop(.8, '#070b36aa')
    sheen.addColorStop(1, '#87aaff33')
    ctx.fillStyle = sheen
    ctx.fill()
    ctx.restore()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function panel(w: number, h: number, r: number, z: number, material: THREE.Material) {
  const shape = new THREE.Shape()
  const l = -w / 2, b = -h / 2, right = w / 2, top = h / 2
  shape.moveTo(l+r,b); shape.lineTo(right-r,b); shape.quadraticCurveTo(right,b,right,b+r)
  shape.lineTo(right,top-r); shape.quadraticCurveTo(right,top,right-r,top)
  shape.lineTo(l+r,top); shape.quadraticCurveTo(l,top,l,top-r)
  shape.lineTo(l,b+r); shape.quadraticCurveTo(l,b,l+r,b)
  const geometry = new THREE.ShapeGeometry(shape, 16)
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i++) geometry.attributes.uv.setXY(i, positions.getX(i)/w + .5, positions.getY(i)/h + .5)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.z = z
  return mesh
}

function cylinder(radius: number, depth: number, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 32), material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.set(x,y,z)
  return mesh
}

export function createConcept(finish: string, screen = true, showcase = false) {
  const group = new THREE.Group()
  const frame = new THREE.MeshStandardMaterial({ color: finish, metalness: .78, roughness: .26 })
  const back = new THREE.MeshPhysicalMaterial({ color: finish, metalness: .37, roughness: .38, clearcoat: .30 })
  const trim = new THREE.MeshStandardMaterial({ color: '#8995ae', metalness: .8, roughness: .27 })
  const black = new THREE.MeshStandardMaterial({ color: '#07090f', metalness: .2, roughness: .22 })
  const lens = new THREE.MeshPhysicalMaterial({ color: '#101934', metalness: .73, roughness: .12, clearcoat: 1 })
  const glint = new THREE.MeshBasicMaterial({ color: '#829df8' })

  group.add(box(1.62,3.22,.21,.14,frame), box(1.55,3.15,.045,.14,back,0,0,-.104),
    box(1.57,3.17,.038,.14,black,0,0,.108))
  if (screen) {
    group.add(panel(1.477,3.07,.126,.131,new THREE.MeshBasicMaterial({ map: screenTexture(showcase), toneMapped: false })))
    group.add(box(.37,.112,.015,.053,black,0,1.399,.135), cylinder(.022,.007,lens,.110,1.399,.146))
  }
  group.add(box(.043,.51,.077,.020,frame,.813,.58,0),box(.04,.31,.07,.018,trim,-.814,.55,0),box(.04,.30,.07,.018,trim,-.814,.15,0))
  group.add(box(.95,.99,.092,.128,back,-.22,.95,-.153))
  for (const [x,y] of [[-.46,1.21],[-.46,.72],[.012,.975]]) {
    group.add(cylinder(.212,.087,frame,x,y,-.21), cylinder(.173,.085,trim,x,y,-.224),
      cylinder(.156,.085,black,x,y,-.232), cylinder(.126,.018,lens,x,y,-.276),
      cylinder(.061,.012,lens,x,y,-.285),cylinder(.021,.005,glint,x+.029,y+.047,-.288))
  }
  group.add(cylinder(.05,.025,new THREE.MeshStandardMaterial({color:'#e2e8ff',roughness:.31}),.083,1.32,-.199))
  group.add(cylinder(.04,.025,black,.09,.63,-.20))
  return { group, frame, back }
}

export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color('#161e31')
  const softbox = (w:number,h:number,color:string,intensity:number,p: [number,number,number]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}))
    mesh.position.set(...p)
    mesh.lookAt(0,0,0)
    studio.add(mesh)
  }
  softbox(3,8,'#d9e8ff',3.5,[-4,3,3])
  softbox(2,8,'#6090ff',4,[5,2,-1])
  softbox(5,3,'#ffffff',2.8,[1,6,1])
  softbox(2,7,'#c4d6ff',2,[1,1,-5])
  const generator = new THREE.PMREMGenerator(renderer)
  const texture = generator.fromScene(studio, .032)
  generator.dispose()
  studio.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() } })
  return texture
}

export function disposeObject(root: THREE.Object3D) {
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
      if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose()
      material.dispose()
    }
  })
}
