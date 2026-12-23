import { expect, it, vi } from 'vitest'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse, type Wrapped } from '../wrapped/format.ts'
import { drawPicture, PICTURE } from './draw.ts'

interface Written {
  text: string
  /** How far right the text ends when it starts at the left edge. */
  right: number
}

/** Draws a year on a canvas where every character is half as wide as it is tall. */
function draw(change: (wrapped: Wrapped) => void = () => {}): Written[] {
  const { wrapped } = WrappedResponse.parse(structuredClone(fullYear))
  change(wrapped)
  const written: Written[] = []
  const known = {
    font: '',
    measureText: (text: string) => ({ width: (text.length * fontSize(known.font)) / 2 }),
    fillText: (text: string, x: number) =>
      // A number and its unit are kept together by a no-break space.
      written.push({ text: text.replaceAll('\u00a0', ' '), right: x + known.measureText(text).width }),
  }
  vi.stubGlobal('Path2D', class {})
  const context = new Proxy(known, {
    get: (target, name) => Reflect.get(target, name) ?? (() => {}),
  })
  drawPicture(context as unknown as CanvasRenderingContext2D, wrapped, 'green')
  return written
}

function fontSize(font: string): number {
  return Number(/([\d.]+)px/.exec(font)?.[1])
}

it('writes whose year it is, what was in it and the best single', () => {
  const texts = draw().map(({ text }) => text)
  expect(texts).toEqual(expect.arrayContaining(['Ida', 'Norvell', '2026', 'Jan', 'Dec']))
  expect(texts).toContain('11 competitions, 420 solves, 17 personal records')
  expect(texts).toContain('best 3x3 single, Leipzig')
  expect(texts).toContain('2017XMPL01. Data: World Cube Association')
})

it('makes a long name fit', () => {
  const written = draw(({ person }) => {
    person.name = 'Wolfeschlegelsteinhausenbergerdorff Featherstonehaugh'
  })
  const name = written.find(({ text }) => text.includes('Wolfeschlegel'))
  expect(name?.right).toBeLessThanOrEqual(PICTURE.width)
})

it('counts competitions where no attempt has a time', () => {
  const texts = draw((wrapped) => {
    wrapped.best = null
    wrapped.competitions.length = 1
  }).map(({ text }) => text)
  expect(texts).toContain('competition')
})
