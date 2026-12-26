import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Flight, course, duration } from '../src/flight.ts'

test('A straight flight scores each centered ring once and ends at zero seconds', () => {
  const game = new Flight()
  for (let i = 0; i <= duration * 60; i++) game.update(1 / 60, 0, 0)
  assert.equal(game.passed, course.length)
  assert.equal(game.score, 2)
  assert.equal(game.remaining, 0)
  assert.ok(game.done)
})

test('Every ring is reachable using normal controls', () => {
  const game = new Flight()
  for (let i = 0; i < duration * 60; i++) {
    const target = course[game.passed]
    const dx = target ? Math.sign(target.x - game.x) : 0
    const dy = target ? Math.sign(target.y - game.y) : 0
    game.update(1 / 60, dx, dy)
  }
  assert.equal(game.score, course.length)
})

test('Flight stays in bounds and a miss does not award points', () => {
  const game = new Flight()
  for (let i = 0; i < 120; i++) game.update(1 / 60, 1, -1)
  assert.equal(game.score, 0)
  assert.equal(game.passed, 1)
  assert.equal(game.x, 12)
  assert.equal(game.y, 3)
})
