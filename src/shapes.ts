import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake the small, flat-shaded parts of a model into one draw call.
export class Model {
  private parts: T.BufferGeometry[] = []

  add(g: T.BufferGeometry, color: string, x: number, y: number, z: number) {
    const part = g.index ? g.toNonIndexed() : g
    part.deleteAttribute('uv')
    part.translate(x, y, z)
    part.computeVertexNormals()
    const c = new T.Color(color)
    const rgb = new Float32Array(part.getAttribute('position').count * 3)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    part.setAttribute('color', new T.BufferAttribute(rgb, 3))
    this.parts.push(part)
  }

  stone(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    turn = 0,
    detail = 0,
  ) {
    this.add(
      new T.DodecahedronGeometry(1, detail).rotateY(turn).scale(w, h, d),
      c,
      x,
      y,
      z,
    )
  }

  tube(
    c: string,
    x: number,
    y: number,
    z: number,
    top: number,
    base: number,
    h: number,
    sides = 12,
  ) {
    this.add(new T.CylinderGeometry(top, base, h, sides), c, x, y, z)
  }

  build(unlit = false) {
    const geometry = mergeGeometries(this.parts)
    this.parts = []
    const material = unlit
      ? new T.MeshBasicMaterial({ vertexColors: true })
      : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    return new T.Mesh(geometry, material)
  }
}

export function airplane() {
  const plane = new T.Group()
  const body = new Model()
  const red = '#ff3223',
    dark = '#253345',
    cream = '#fff7df',
    yellow = '#ffb11c'
  // Tapered fuselage and cowling, nose points along -Z.
  function hull(
    z: number,
    len: number,
    front: number,
    back: number,
    c: string,
  ) {
    body.add(
      new T.CylinderGeometry(back, front, len, 18).rotateX(Math.PI / 2),
      c,
      0,
      0,
      z,
    )
  }
  hull(-1.57, 0.15, 0.48, 0.54, dark)
  hull(-1.35, 0.29, 0.54, 0.57, yellow)
  hull(-0.8, 0.82, 0.57, 0.54, red)
  hull(0.25, 1.3, 0.54, 0.33, red)
  hull(0.99, 0.18, 0.33, 0.3, cream)
  hull(1.58, 1, 0.3, 0.13, red)
  body.stone(red, 0, 0, 2.06, 0.14, 0.14, 0.18)
  body.stone(dark, 0, 0.41, -0.39, 0.43, 0.34, 0.73, 0, 1)
  body.stone('#3a95b0', 0, 0.45, -0.43, 0.414, 0.35, 0.68, 0, 1)
  body.stone('#cbf6ff', -0.16, 0.69, -0.52, 0.16, 0.103, 0.33, 0, 1)
  // Airfoil sections with painted wing stripes and upswept tips.
  for (const side of [-1, 1]) {
    const sections = [
      [0, 1, red],
      [1.99, 0.84, cream],
      [2.35, 0.805, red],
      [2.48, 0.79, cream],
      [2.59, 0.78, red],
      [3.06, 0.72, red],
      [3.22, 0.56, red],
      [3.3, 0.28, red],
      [3.31, 0, red],
    ] as const
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      const g = new T.CylinderGeometry(b[1], a[1], b[0] - a[0], 12)
        .rotateZ((-side * Math.PI) / 2)
        .scale(1, 0.112, 0.72)
      const x = (a[0] + b[0]) / 2
      const p = g.getAttribute('position')
      for (let v = 0; v < p.count; v++) {
        const reach = x + p.getX(v) * side
        p.setY(v, p.getY(v) + reach * 0.078)
        p.setZ(v, p.getZ(v) + reach * 0.12)
      }
      body.add(g, a[2], x * side, -0.09, -0.48)
    }
    body.stone(
      side < 0 ? '#ff4c36' : '#4dffad',
      side * 3.25,
      0.2,
      -0.09,
      0.067,
      0.055,
      0.075,
    )
    body.stone(red, side * 0.57, 0.04, 1.76, 0.82, 0.068, 0.4, 0.12 * side, 1)
    body.stone(cream, side * 1.01, 0.043, 1.82, 0.087, 0.057, 0.31)
    body.stone(dark, side * 0.63, -0.46, -0.4, 0.12, 0.24, 0.23, 0, 1)
  }
  body.stone(red, 0, 0.37, 1.84, 0.09, 0.67, 0.405, 0, 1)
  body.stone(cream, 0, 0.67, 1.86, 0.089, 0.082, 0.37)
  body.stone(yellow, 0, 0.87, 1.85, 0.067, 0.09, 0.29)
  const prop = new Model()
  for (const s of [-1, 1]) {
    prop.stone(dark, 0, 0.65 * s, 0, 0.095, 0.67, 0.05)
    prop.stone(yellow, 0, 1.21 * s, 0, 0.074, 0.13, 0.05)
  }
  const rotor = prop.build()
  rotor.material.transparent = true
  rotor.material.opacity = 0.34
  rotor.position.z = -1.74
  plane.add(body.build(), rotor)
  return { plane, rotor }
}
