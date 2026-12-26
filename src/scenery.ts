import * as T from 'three'
import { Model } from './shapes'

function ocean() {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 v;
      void main() {
        v = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(v,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 v;
      float hash(vec2 p) {
        vec3 p3 = fract(p.xyx * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      void main() {
        float d = length(cameraPosition - v);
        float bank = .5 + .24 * sin(v.x*.23 + v.z*.13) + .26 * sin(v.z*.35 - v.x*.17);
        vec3 col = mix(vec3(.012,.63,.83), vec3(.08,.84,.83), bank);
        col = mix(col, vec3(.01,.49,.77), smoothstep(14.,80.,d));
        vec2 wave = v.xz * vec2(.26, .68);
        wave.x += time * .12 + sin(floor(wave.y) * 40.) * 4.;
        float r = hash(floor(wave));
        vec2 q = abs(fract(wave) - .5);
        float sparkle = 1.-smoothstep(.86, 1., q.x*3.5 + q.y*12.);
        col += vec3(.07,.11,.09) * (1.-step(.48, q.x*1.2 + q.y*1.7)) * r;
        col = mix(col, vec3(.96,1.,1.), sparkle * smoothstep(.56,.93,r) * (.62+.38*sin(time*2.+r*330.)));
        gl_FragColor = vec4(mix(col,vec3(.73,.94,1.),smoothstep(53.,183.,d)),1.);
      }`,
  })
  const sea = new T.Mesh(new T.PlaneGeometry(1000, 1400), material)
  sea.rotation.x = -Math.PI / 2
  return sea
}

export function scenery(scene: T.Scene) {
  const sea = ocean()
  scene.add(sea)
  let seed = 53
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const world = new Model()
  const surf = new Model()

  function palm(x: number, y: number, z: number, size: number) {
    const lean = random() * 0.62 - 0.31
    world.add(
      new T.CylinderGeometry(0.09 * size, 0.18 * size, 2.6 * size, 6).rotateZ(
        lean,
      ),
      '#935937',
      x,
      y + 1.22 * size,
      z,
    )
    const cx = x - Math.sin(lean) * 1.3 * size
    for (let k = 0; k < 8; k++) {
      const angle = (k * Math.PI) / 4
      const leaf = new T.BufferGeometry()
      const a = k % 2 === 0 ? 0.4 : 0.02
      leaf.setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [
            0,
            0,
            0,
            0.84,
            a,
            -0.36,
            0.92,
            a + 0.22,
            0,
            1.89,
            a - 0.6,
            0,
            0.84,
            a,
            0.36,
          ],
          3,
        ),
      )
      leaf.setIndex([0, 2, 1, 1, 2, 3, 3, 2, 4, 4, 2, 0])
      leaf.scale(size, size, size).rotateY(angle)
      world.add(leaf, k % 2 ? '#29974c' : '#81c635', cx, y + 2.43 * size, z)
    }
    world.stone(
      '#83422a',
      cx,
      y + 2.36 * size,
      z,
      0.25 * size,
      0.22 * size,
      0.26 * size,
    )
  }

  function lighthouse(x: number, y: number, z: number) {
    const white = '#fff6df',
      red = '#f43727',
      rail = '#304560'
    world.tube(rail, x, y + 0.24, z, 1.84, 2.02, 0.52)
    for (let j = 0; j < 5; j++) {
      world.tube(
        j % 2 ? red : white,
        x,
        y + 1.2 + j * 1.44,
        z,
        1.5 - j * 0.12,
        1.62 - j * 0.12,
        1.46,
      )
      if (j % 2 === 0)
        world.tube(
          rail,
          x,
          y + 1.14 + j * 1.44,
          z + 1.55 - j * 0.12,
          0.18,
          0.18,
          0.56,
          6,
        )
    }
    world.tube(rail, x, y + 7.83, z, 1.48, 1.13, 0.38)
    world.tube('#ffcd47', x, y + 8.73, z, 0.88, 0.88, 1.46)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      world.tube(
        rail,
        x + 0.88 * Math.sin(a),
        y + 8.73,
        z + 0.88 * Math.cos(a),
        0.065,
        0.065,
        1.46,
      )
    }
    world.tube(red, x, y + 9.92, z, 0.12, 1.32, 1.05)
    world.tube(rail, x, y + 10.6, z, 0.038, 0.055, 0.77)
  }

  function island(
    x: number,
    z: number,
    size: number,
    h: number,
    tower = false,
  ) {
    const depth = size * 0.75
    for (const [s, y, c] of [
      [1.43, 0.012, '#30dfd4'],
      [1.22, 0.028, '#91f4df'],
      [1.12, 0.04, '#fffde8'],
    ] as const) {
      surf.add(
        new T.CylinderGeometry(size * s, size * s, 0.015, 17).scale(1, 1, 0.77),
        c,
        x,
        y,
        z,
      )
    }
    world.add(
      new T.CylinderGeometry(size * 0.87, size * 1.1, 0.72, 17).scale(
        1,
        1,
        0.8,
      ),
      '#ffe4a3',
      x,
      0.35,
      z,
    )
    world.stone('#8c7562', x, 0.22, z, size * 0.87, h, depth, 1.2)
    world.tube(
      '#897265',
      x,
      h * 0.47,
      z,
      size * 0.49,
      size * 0.77,
      h * 0.94,
      11,
    )
    world.tube('#69b443', x, h * 0.95, z, size * 0.51, size * 0.6, h * 0.19, 11)
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        scale = 0.09 + 0.15 * random()
      const r = (0.54 + 0.2 * random()) * size
      const px = x + r * Math.cos(a),
        pz = z + r * Math.sin(a)
      const py = (0.24 + 0.51 * random()) * h
      world.stone(
        j % 2 ? '#a1876a' : '#726060',
        px,
        0.46,
        pz,
        scale * size,
        py,
        scale * size,
        a,
      )
      world.stone(
        ['#59ad43', '#9bcd37', '#268750'][j % 3],
        px,
        py + 0.35,
        pz,
        scale * size,
        0.42 + random() * 0.5,
        scale * size,
        a,
      )
      if (j % 3 === 0) {
        world.stone(
          '#69605d',
          x + size * Math.cos(a) * 1.13,
          0,
          z + depth * Math.sin(a) * 1.25,
          scale * size * 0.55,
          scale * size * 0.54,
          scale * size * 0.59,
          a,
        )
      }
    }
    if (tower) lighthouse(x, h * 1.04, z)
    for (let i = 0; i < (tower ? 2 : 5); i++) {
      const a = tower ? Math.PI * i : i * 2.42
      palm(
        x + Math.cos(a) * size * 0.4,
        h * 1.03,
        z + Math.sin(a) * size * 0.39,
        0.72 + random() * 0.68,
      )
    }
    palm(x - Math.sign(x) * size * 0.8, 0.6, z + size * 0.28, 1.3)
  }

  function yacht(x: number, z: number) {
    world.add(
      new T.CylinderGeometry(1.48, 1, 0.55, 8).scale(0.48, 1, 1).rotateY(0.89),
      '#fff3d7',
      x,
      0.23,
      z,
    )
    world.tube('#66473a', x, 2, z, 0.042, 0.054, 4, 6)
    const sail = new T.BufferGeometry()
    sail.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0, 4, 0, -1.38, 0.8, 0.5, 0, 0.88, 0.33, 0.1, 3.42, 0, 0.1, 0.85, 0,
          1.08, 0.84, 0,
        ],
        3,
      ),
    )
    world.add(sail, '#fff8ea', x, 0, z)
    world.tube('#ff4d30', x, 4, z, 0.06, 0.12, 0.35, 6)
  }

  island(-16, -18, 7.3, 3.7, true)
  island(22, -21, 9.1, 5)
  island(23, -35, 9.6, 11)
  yacht(8, -11)
  yacht(-7, -37)
  for (let i = 0; i < 11; i++) {
    const s = i % 2 ? 1 : -1
    island(
      s * (23 + random() * 7),
      -64 - 36 * i,
      6 + random() * 5,
      2 + random() * 6,
      i % 4 === 2,
    )
    yacht(-s * (14 + random() * 4), -74 - 36 * i)
  }
  for (let i = 0; i < 78; i++) {
    const x = (i % 2 ? -1 : 1) * (48 + random() * 67)
    const h = 11 + random() * 31
    const z = -random() * 560
    world.stone('#408a93', x, -3, z, 19, h, 22, i)
    world.stone('#449881', x + 6, -3, z + 7, 16, h * 0.89, 18, i)
  }
  scene.add(surf.build(true), world.build())

  const clouds = new Model()
  function cloud(x: number, y: number, z: number, s: number) {
    for (let i = -3; i <= 3; i++) {
      const r = s * (1.38 - 0.28 * Math.abs(i)) * (0.8 + 0.4 * random())
      clouds.stone(
        '#faffff',
        x + i * s * 0.76,
        y + r * 0.26,
        z + random() * s,
        r * 1.26,
        r * 0.83,
        r,
        i,
        1,
      )
    }
  }
  cloud(-36, 21, -30, 3.8)
  cloud(31, 19, -34, 4.1)
  for (let i = 0; i < 42; i++)
    cloud(
      (random() - 0.5) * 235,
      22 + random() * 23,
      -45 - random() * 535,
      2 + random() * 3.6,
    )
  const sky = clouds.build()
  scene.add(sky)
  return (time: number) => {
    sky.position.x = Math.sin(time * 0.07) * 2.1
    sea.material.uniforms.time.value = time
  }
}
