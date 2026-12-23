import { expect, it, vi } from 'vitest'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse, type Wrapped } from '../wrapped/format.ts'
import { drawPicture, PICTURE } from './draw.ts'

interface Written {
  text: string
  /** How far right the text ends when it starts at the left edge. */
  right: number
  y: number
  size: number
}

/** How far the letters of the heading reach up and down, as shares of the font size. */
const PLAIN = 0.7
const DOTTED = 0.88
const TAIL = 0.21

/** Draws a year on a canvas where every character is half as wide as it is tall. */
function draw(change: (wrapped: Wrapped) => void = () => {}): Written[] {
  const { wrapped } = WrappedResponse.parse(structuredClone(fullYear))
  change(wrapped)
  const written: Written[] = []
  const known = {
    font: '',
    measureText: (text: string) => ({
      width: (text.length * fontSize(known.font)) / 2,
      actualBoundingBoxAscent: (text.includes('Ż') ? DOTTED : PLAIN) * fontSize(known.font),
      actualBoundingBoxDescent: (text.includes('g') ? TAIL : 0) * fontSize(known.font),
    }),
    fillText: (text: string, x: number, y: number) =>
      written.push({
        // A number and its unit are kept together by a no-break space.
        text: text.replaceAll('\u00a0', ' '),
        right: x + known.measureText(text).width,
        y,
        size: fontSize(known.font),
      }),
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
  expect(texts).toEqual(expect.arrayContaining(['Ida', 'Norvell', '2026']))
  expect(texts.join(' ')).toContain('11 competitions 420 solves 17 personal records 18 podiums')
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

it('keeps the tails of one line of the heading off the next', () => {
  const [first, second, year] = draw(({ person }) => {
    person.name = 'Igor Żyg'
  })
  expect(second.y - first.y).toBeGreaterThan((TAIL + DOTTED) * first.size)
  expect(year.y - second.y).toBeGreaterThan((TAIL + PLAIN) * second.size)
})

it('leaves out what there was none of', () => {
  const texts = draw((wrapped) => {
    wrapped.records.count = 0
    wrapped.totals.podiums = 1
  }).map(({ text }) => text)
  expect(texts.some((text) => text.startsWith('personal record'))).toBe(false)
  expect(texts.join(' ')).toContain('420 solves 1 podium ')
})

it('counts competitions where no attempt has a time', () => {
  const texts = draw((wrapped) => {
    wrapped.best = null
    wrapped.competitions.length = 1
  }).map(({ text }) => text)
  expect(texts).toContain('competition')
})
