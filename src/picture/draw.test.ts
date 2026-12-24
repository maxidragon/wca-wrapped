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

/** How far the letters of the heavy type reach up and down, as shares of the font size. */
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
  expect(texts).toEqual(expect.arrayContaining(['Ida Norvell', '2026']))
  expect(texts.join(' ')).toContain(
    '11 competitions 420 solves 17 personal records 18 podiums 4 countries 2 new countries',
  )
  expect(texts).toContain('best 3x3 single, Leipzig')
  expect(texts).toEqual(expect.arrayContaining(['2017XMPL01', 'Data: World Cube Association']))
})

it('makes a long name fit', () => {
  const written = draw(({ person }) => {
    person.name = 'Wolfeschlegelsteinhausenbergerdorff Featherstonehaugh'
  })
  const name = written.find(({ text }) => text.includes('Wolfeschlegel'))
  expect(name?.right).toBeLessThanOrEqual(PICTURE.width)
})

it('breaks a long name into two even lines, with the tails of one off the next', () => {
  const [first, second, year] = draw(({ person }) => {
    person.name = 'Grzegorz Igor Żywiecki-Norvell'
  })
  expect([first.text, second.text]).toEqual(['Grzegorz Igor', 'Żywiecki-Norvell'])
  expect(second.y - first.y).toBeGreaterThan((TAIL + DOTTED) * first.size)
  expect(year.y - second.y).toBeGreaterThan(TAIL * second.size + PLAIN * year.size)
})

it('keeps the comma of a large number off the word below', () => {
  const written = draw(({ totals }) => {
    totals.solves = 2431
  })
  const index = written.findIndex(({ text }) => text === '2,431')
  const [count, label] = written.slice(index)
  expect(label.text).toBe('solves')
  expect(label.y - count.y).toBeGreaterThan(TAIL * count.size + PLAIN * label.size)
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

it('says nothing of countries when there was one, or when all were the first', () => {
  const home = draw(({ competitions }) => {
    for (const competition of competitions) {
      competition.iso2 = 'PL'
      competition.new_country = false
    }
  })
  expect(home.some(({ text }) => /countr/.test(text))).toBe(false)

  const firstYear = draw((wrapped) => {
    wrapped.first_year = true
  }).map(({ text }) => text)
  expect(firstYear).toContain('countries')
  expect(firstYear).not.toContain('new countries')
})
