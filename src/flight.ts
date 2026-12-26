export const course = [
  [0, 7],
  [5, 8],
  [9, 10],
  [4, 12],
  [-3, 10],
  [-8, 7],
  [-4, 5],
  [4, 6],
  [8, 10],
  [2, 12],
  [-6, 9],
  [0, 7],
].map(([x, y], i) => ({ x, y, distance: 16 + i * 32 }))

export const radius = 3.3
export const duration = (course.at(-1)!.distance + 12) / 12

export class Flight {
  x = 0
  y = 7
  distance = 0
  score = 0
  passed = 0

  get done() {
    return this.distance >= duration * 12
  }
  get remaining() {
    return Math.ceil(duration - this.distance / 12)
  }

  update(seconds: number, dx: number, dy: number) {
    this.x = Math.max(-12, Math.min(12, this.x + dx * 10 * seconds))
    this.y = Math.max(3, Math.min(14, this.y + dy * 8 * seconds))
    this.distance = Math.min(duration * 12, this.distance + seconds * 12)
    const gate = course[this.passed]
    if (!gate || this.distance < gate.distance) return
    this.passed++
    const hit = Math.hypot(this.x - gate.x, this.y - gate.y) < radius
    if (hit) this.score++
    return hit
  }
}
