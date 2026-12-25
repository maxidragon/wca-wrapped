import { expect, it, vi } from 'vitest'
import firstCompetition from '../../fixtures/first-competition.json'
import fullYear from '../../fixtures/year.json'
import { WrappedResponse, type Wrapped } from '../wrapped/format.ts'
import { cardsOf, drawPicture, type CardId } from './draw.ts'
import { PICTURE } from './paint.ts'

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
function draw(change: (wrapped: Wrapped) => void = () => {}, card: CardId = 'year'): Written[] {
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
  drawPicture(context as unknown as CanvasRenderingContext2D, wrapped, {
    card,
    color: 'green',
    land: [],
  })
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

const texts = (card: CardId, change?: (wrapped: Wrapped) => void) =>
  draw(change, card).map(({ text }) => text)

it('offers only the pictures that the year has something to show on', () => {
  const ids = (year: unknown) => cardsOf(WrappedResponse.parse(year).wrapped).map(({ id }) => id)
  expect(ids(fullYear)).toEqual(['year', 'best', 'map', 'records', 'podiums', 'people'])
  expect(ids(firstCompetition)).toEqual(['year', 'best', 'records'])
})

it('puts the best solve on a picture with its round and its ranks', () => {
  const written = texts('best')
  expect(written).toEqual(expect.arrayContaining(['Best of 2026', '3x3 single, Leipzig']))
  expect(written.join(' ')).toContain('7.39 9.02 9.04 6.78 5.97')
  expect(written.join(' ')).toContain('514th in the world 56th in Poland 7.73 average that round')
  expect(written.join(' ')).toContain('30 sub-7 solves')
})

it('gives no rank to a best solve that was no personal record', () => {
  const written = texts('best', ({ records }) => {
    records.events = records.events.filter(({ event }) => event !== '333')
  })
  expect(written).not.toContain('in the world')
})

it('puts the places of the year on a map, and names the new countries under it', () => {
  const written = texts('map')
  expect(written).toEqual(expect.arrayContaining(['2026 on the map', 'km between competitions']))
  expect(written).toEqual(expect.arrayContaining(['Vilnius', 'Leipzig']))
  expect(written).toContain('New: Lithuania and Germany')
})

it('says nothing of new countries under the map of a year without one', () => {
  const written = texts('map', ({ competitions }) => {
    for (const competition of competitions) competition.new_country = false
  })
  expect(written.some((text) => text.startsWith('New'))).toBe(false)
})

it('counts the countries under the map that there is no room to name', () => {
  const written = texts('map', ({ competitions }) => {
    competitions.forEach((competition, index) => {
      const iso2 = `A${index}`
      Object.assign(competition, { iso2, country: `Far Away Land ${index}`, new_country: true })
    })
  })
  expect(written.some((text) => /^New: Far Away Land 0.* and \d+ more$/.test(text))).toBe(true)
})

it('puts the person met most often above the others', () => {
  const written = texts('people', ({ people }) => {
    people!.together[0].competitions = 10
  }).join(' ')
  expect(written).toContain('Tomas Quill 10 of 11 competitions together 9 Nilo Farrant 9 Berit Osk')
  expect(written).toContain('people met')
})

it('puts nobody first of the people met equally often', () => {
  const written = texts('people').join(' ')
  expect(written).toContain('Tomas Quill Nilo Farrant Berit Osk 9 of 11 competitions with each')
  expect(written).toContain('8 Corvin Brusk 7 Fenna Kestle')
})

it('lists the personal records with what they were before', () => {
  const written = texts('records').join(' ')
  expect(written).toContain('OH single was 11.59 9.68')
  expect(written).toContain('personal records')
})

it('lists the first results of somebody who had none before', () => {
  const written = texts('records', ({ records }) => {
    for (const { single, average } of records.events) {
      if (single) single.before = null
      if (average) average.before = null
    }
  })
  expect(written).toContain('3x3 single')
  expect(written.some((text) => text.startsWith('was'))).toBe(false)
})

it('counts the podiums by place and by event', () => {
  const written = texts('podiums').join(' ')
  expect(written).toContain('7 2nd place 1 1st place 10 3rd place')
  expect(written).toContain('6 3x3x3 One-Handed 4 2x2x2')
})
