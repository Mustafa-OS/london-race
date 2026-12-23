import * as THREE from 'three/webgpu'
import { HDRLoader } from './HDRLoader.js'

const renderer = new THREE.WebGPURenderer({
  canvas: document.querySelector('canvas'),
  antialias: true,
  powerPreference: 'high-performance'
})
renderer.setSize(1920, 1080)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.2
await renderer.init()

const backend = renderer.backend
const device = backend.device
device?.addEventListener('uncapturederror', event => console.error(event.error.message))
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 120)
camera.position.set(0, 2.15, 9)
camera.lookAt(0, 1.64, 0)

const [sky, colour, normal, roughness] = await Promise.all([
  new HDRLoader().loadAsync('/sky.hdr'),
  ...['diff', 'nor_gl', 'rough'].map(name => new THREE.TextureLoader().loadAsync('/' + name + '.jpg'))
])
sky.mapping = THREE.EquirectangularReflectionMapping
scene.environment = scene.background = sky
scene.environmentRotation.y = scene.backgroundRotation.y = 1
scene.backgroundBlurriness = 0.025
scene.fog = new THREE.FogExp2(0xc6a8a0, 0.026)
colour.colorSpace = THREE.SRGBColorSpace
for (const texture of [colour, normal, roughness]) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(24, 24)
  texture.anisotropy = 8
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150),
  new THREE.MeshPhysicalMaterial({
    map: colour, normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: roughness, roughness: 0.54, clearcoat: 0.42, clearcoatRoughness: 0.2
  }))
ground.rotation.x = -Math.PI / 2
scene.add(ground)

const sun = new THREE.DirectionalLight(0xffc485, 3.2)
sun.position.set(-6, 4, -2)
renderer.shadowMap.enabled = true
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.006
scene.add(sun)

const bronze = new THREE.MeshStandardMaterial({ color: 0xffad56, metalness: 0.96, roughness: 0.17 })
const slate = new THREE.MeshStandardMaterial({ color: 0x192335, metalness: 0.72, roughness: 0.28 })
function disc(radius, bottom, height, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 192), material)
  mesh.position.y = bottom + height / 2
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
disc(1.91, 0, 0.16, slate)
disc(1.87, 0.16, 0.026, bronze)
disc(1.91, 0.186, 0.09, slate)
ground.receiveShadow = true

const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.06, 0.32, 384, 64), bronze)
knot.rotation.y = location.search === '?run=2' ? 0.66 : 0.15
knot.rotation.x = 0.2
knot.position.y = 0.276 - new THREE.Box3().setFromObject(knot, true).min.y
knot.castShadow = knot.receiveShadow = true
scene.add(knot)

for (let i = 0; i < 5; i++) {
  await new Promise(requestAnimationFrame)
  renderer.render(scene, camera)
}
await device?.queue.onSubmittedWorkDone()

if (backend.isWebGPUBackend) {
  const { vendor, architecture, device: id, description, isFallbackAdapter } = device.adapterInfo
  window.result = { backend: 'WebGPU', vendor, architecture, id, description, isFallbackAdapter }
} else {
  const gl = renderer.domElement.getContext('webgl2')
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  window.result = {
    backend: 'WebGL 2',
    description: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
  }
}
