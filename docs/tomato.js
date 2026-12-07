import * as THREE from './vendor/three.module.min.js'

const model = document.querySelector('[data-model]')
const button = document.querySelector('[data-spin]')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
camera.position.set(0, 1.6, 6)
camera.lookAt(0, 0.11, 0)

function light(color, intensity, x, y, z) {
  const lamp = new THREE.DirectionalLight(color, intensity)
  lamp.position.set(x, y, z)
  scene.add(lamp)
}

scene.add(new THREE.HemisphereLight(0xffeee2, 0xa73745, 1.65))
light(0xffdfc6, 3.1, -3, 5, 4)
light(0xff9779, 2.6, 3, 1.5, -4)
light(0xf8accf, 0.6, 3, -1, 3)

const tomato = new THREE.Group()
scene.add(tomato)
const skin = new THREE.SphereGeometry(1, 96, 64)
const vertices = skin.attributes.position
for (let i = 0; i < vertices.count; i++) {
  const x = vertices.getX(i)
  const y = vertices.getY(i)
  const z = vertices.getZ(i)
  const angle = Math.atan2(z, x)
  const radius =
    1 +
    (1 - y * y) *
      (0.062 * Math.cos(angle * 5 + y) + 0.025 * Math.cos(angle * 2))
  const dimple = Math.pow(Math.abs(y), 16) * (y > 0 ? 0.16 : -0.055)
  vertices.setXYZ(i, x * radius * 1.13, y * 0.91 - dimple, z * radius * 1.07)
}
skin.computeVertexNormals()
tomato.add(
  new THREE.Mesh(
    skin,
    new THREE.MeshPhysicalMaterial({
      color: 0xaf1c22,
      roughness: 0.38,
      clearcoat: 0.68,
      clearcoatRoughness: 0.29,
    }),
  ),
)

const leafMaterial = new THREE.MeshStandardMaterial({
  color: 0x455424,
  roughness: 0.62,
  side: THREE.DoubleSide,
})
for (let i = 0; i < 6; i++) {
  const points = []
  const indices = []
  const length = 0.53 + 0.19 * Math.sin(i * 2.1 + 0.7)
  for (let step = 0; step <= 16; step++) {
    const t = step / 16
    const width = 0.13 * Math.sin(Math.PI * t) * (1.25 - 0.6 * t)
    const center = 0.19 * t * t
    const height = 0.77 + 0.22 * Math.sin(Math.PI * t) - 0.085 * t
    points.push(
      center - width,
      height,
      t * length,
      center,
      height + width * 0.44,
      t * length,
      center + width,
      height - width * 0.25,
      t * length,
    )
    if (step > 0) {
      const n = 3 * step
      indices.push(
        n - 3,
        n,
        n - 2,
        n - 2,
        n,
        n + 1,
        n - 2,
        n + 1,
        n - 1,
        n - 1,
        n + 1,
        n + 2,
      )
    }
  }
  const leaf = new THREE.BufferGeometry()
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  leaf.setIndex(indices)
  leaf.computeVertexNormals()
  const sepal = new THREE.Mesh(leaf, leafMaterial)
  sepal.rotation.y = (i * Math.PI) / 3
  tomato.add(sepal)
}
const stemPath = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.73, 0),
  new THREE.Vector3(-0.01, 0.94, 0.025),
  new THREE.Vector3(0.07, 1.12, 0.055),
  new THREE.Vector3(0.23, 1.24, 0.09),
])
const stemColor = new THREE.MeshStandardMaterial({
  color: 0x52602d,
  roughness: 0.72,
})
tomato.add(
  new THREE.Mesh(new THREE.TubeGeometry(stemPath, 24, 0.056, 10), stemColor),
)
const tip = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 8), stemColor)
tip.position.copy(stemPath.getPoint(1))
tomato.add(tip)

function mount() {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const canvas = renderer.domElement
  const poster = model.querySelector('img')
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', poster.alt)
  let yaw = -0.25
  let pitch = 0.11
  let spin = 0
  let frame
  let pointer = null

  function draw() {
    tomato.rotation.set(pitch, yaw, -0.16)
    renderer.render(scene, camera)
  }
  function resize() {
    const { clientWidth, clientHeight } = model
    if (!clientWidth || !clientHeight) return
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(clientWidth, clientHeight, false)
    draw()
  }
  function animate(now) {
    if (!spin) spin = now
    const progress = Math.min((now - spin) / 850, 1)
    yaw = startYaw + Math.PI * 2 * (1 - (1 - progress) ** 3)
    draw()
    if (progress < 1) frame = requestAnimationFrame(animate)
  }
  let startYaw = yaw

  button.addEventListener('click', () => {
    cancelAnimationFrame(frame)
    if (motion.matches) {
      yaw += Math.PI / 4
      draw()
      return
    }
    spin = 0
    startYaw = yaw
    frame = requestAnimationFrame(animate)
  })
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return
    cancelAnimationFrame(frame)
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return
    yaw += (event.clientX - pointer.x) * 0.013
    pitch = THREE.MathUtils.clamp(
      pitch + (event.clientY - pointer.y) * 0.01,
      -0.65,
      0.65,
    )
    pointer.x = event.clientX
    pointer.y = event.clientY
    draw()
  })
  canvas.addEventListener('lostpointercapture', () => {
    pointer = null
  })
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
    canvas.hidden = true
    poster.hidden = false
    button.hidden = true
  })
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.hidden = false
    poster.hidden = true
    button.hidden = false
    draw()
  })
  model.append(canvas)
  button.hidden = false
  resize()
  poster.hidden = true
  new ResizeObserver(resize).observe(model)
}

try {
  mount()
} catch (error) {
  console.warn('The 3D tomato could not be rendered.', error)
}
