/// <reference types="vite/client" />
import * as T from 'three'
import { Flight, radius, course } from './flight'
import { scenery } from './scenery'
import { airplane } from './shapes'
import './style.css'

const el = (id: string) => document.getElementById(id)!
const canvas = el('sky') as HTMLCanvasElement
const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
if (!context) {
  document.querySelector('footer')!.textContent =
    'WebGL 2 対応のブラウザで開いてください。'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({
  canvas,
  context,
  alpha: true,
  antialias: true,
})
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(54, 1, 0.15, 430)
scene.fog = new T.FogExp2('#c0f2ff', 0.0095)
scene.add(new T.HemisphereLight('#fffaff', '#ccdbff', 1.9))
const sun = new T.DirectionalLight('#fff1cc', 2.15)
sun.position.set(-6, 10, 4)
scene.add(sun)
const animateScenery = scenery(scene)
const { plane, rotor } = airplane()
scene.add(plane)

const hoop = new T.TorusGeometry(radius, 0.23, 10, 72)
const gold = new T.MeshStandardMaterial({
  color: '#ffb50b',
  emissive: '#b95500',
  roughness: 0.34,
})
const trim = new T.MeshBasicMaterial({ color: '#fff7a1' })
const edge = new T.TorusGeometry(radius - 0.135, 0.047, 5, 72)
const rings = course.map((gate) => {
  const ring = new T.Mesh(hoop, gold)
  const glint = new T.Mesh(edge, trim)
  glint.position.z = 0.182
  ring.add(glint)
  ring.position.set(gate.x, gate.y, -gate.distance)
  scene.add(ring)
  return ring
})

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.fov = Math.min(85, Math.max(54, 60 / camera.aspect))
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
}
window.addEventListener('resize', resize)
resize()

let flight = new Flight()
let state: 'ready' | 'playing' | 'paused' | 'finished' = 'ready'
let best = 0
try {
  best = Number(localStorage.getItem('skyloop-best')) || 0
} catch {}
el('record').textContent = String(best)
let audio: AudioContext | undefined
let sound = true
function beep(frequency: number) {
  if (!audio || !sound) return
  const o = audio.createOscillator(),
    gain = audio.createGain()
  o.frequency.value = frequency
  o.frequency.exponentialRampToValueAtTime(
    frequency * 1.4,
    audio.currentTime + 0.12,
  )
  gain.gain.value = 0.06
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.27)
  o.connect(gain).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + 0.28)
}
el('sound').onclick = () => {
  sound = !sound
  el('sound').setAttribute('aria-pressed', String(sound))
  if (sound && window.AudioContext) {
    audio ??= new AudioContext()
    beep(650)
  }
}

const keys = new Set<string>()
let drag: { x: number; y: number; id: number } | undefined
function change(next: typeof state) {
  keys.clear()
  drag = undefined
  state = next
  document.body.dataset.state = next
  el('overlay').hidden = next === 'playing' || next === 'ready'
  if (next === 'finished' || next === 'paused') {
    el('message').textContent =
      next === 'paused' ? '一時停止' : 'フライト終了！'
    el('result').textContent = 'リング ' + flight.score + ' / ' + course.length
    el('resume').textContent = next === 'paused' ? '再開する' : 'もう一度'
    el('resume').focus()
    if (next === 'finished') {
      best = Math.max(best, flight.score)
      el('record').textContent = String(best)
      try {
        localStorage.setItem('skyloop-best', String(best))
      } catch {}
    }
  }
}
function restart() {
  flight = new Flight()
  el('count').textContent = '0'
  el('feedback').textContent = ''
}
function start() {
  if (state !== 'paused') restart()
  change('playing')
  if (sound && window.AudioContext) {
    audio ??= new AudioContext()
    void audio.resume()
    beep(410)
  }
}
el('start').onclick = el('resume').onclick = start
el('home').onclick = () => {
  restart()
  change('ready')
}
el('pause').onclick = () => change('paused')
window.addEventListener('blur', () => {
  if (state === 'playing') change('paused')
})
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'playing') change('paused')
    else if (state === 'paused') start()
  }
  if (
    (e.code === 'Space' || e.code === 'Enter') &&
    state === 'ready' &&
    !(e.target instanceof HTMLButtonElement)
  ) {
    e.preventDefault()
    start()
  }
  keys.add(e.code)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
const stick = new T.Vector2()
canvas.onpointerdown = (e) => {
  if (state !== 'playing' || drag) return
  stick.set(0, 0)
  canvas.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const reach = Math.min(58, innerWidth * 0.12)
  drag.x = T.MathUtils.clamp(drag.x, e.clientX - reach, e.clientX + reach)
  drag.y = T.MathUtils.clamp(drag.y, e.clientY - reach, e.clientY + reach)
  stick.set((e.clientX - drag.x) / reach, (drag.y - e.clientY) / reach)
}
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = undefined
}

let time = 0,
  last = 0
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.08, (now - last) / 1000)
  last = now
  if (state === 'paused' || state === 'finished') return
  time += dt
  animateScenery(time)
  rotor.rotation.z += dt * 49
  const key = (a: string, b: string) => +(keys.has(a) || keys.has(b))
  let dx = 0,
    dy = 0
  if (state === 'playing') {
    dx = drag ? stick.x : key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA')
    dy = drag ? stick.y : key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS')
    const hit = flight.update(dt, dx, dy)
    if (hit !== undefined) {
      el('count').textContent = String(flight.score)
      const feedback = el('feedback')
      feedback.textContent = hit ? '+1' : 'MISS'
      feedback.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-42px)' },
        ],
        { duration: 780, fill: 'forwards' },
      )
      beep(hit ? 840 : 170)
    }
    el('clock').textContent = '0:' + String(flight.remaining).padStart(2, '0')
    if (flight.done) change('finished')
  }

  rings.forEach((ring, i) => {
    ring.visible = i >= flight.passed && i < flight.passed + 3
  })
  const ready = state === 'ready'
  const bank = ready ? -0.16 + Math.sin(time * 0.82) * 0.046 : -dx * 0.54
  plane.rotation.z = T.MathUtils.damp(plane.rotation.z, bank, 9, dt)
  plane.rotation.x = T.MathUtils.damp(
    plane.rotation.x,
    ready ? 0.045 : dy * 0.3,
    9,
    dt,
  )
  plane.rotation.y = ready ? 0.19 : -dx * 0.15
  plane.position.set(
    flight.x,
    flight.y + (ready ? Math.sin(time * 1.6) * 0.085 : 0),
    -flight.distance,
  )
  const distance = Math.max(ready ? 9.7 : 11.2, 4.35 / camera.aspect)
  const height = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
  camera.position.set(
    flight.x,
    flight.y + distance * height * 0.51,
    -flight.distance + distance,
  )
  camera.rotation.x = -Math.atan(height * 0.19)
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)
