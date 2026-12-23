import { describe, expect, it } from 'vitest'
import { countryInText, nameLines, ordinal, plural, regionName, times } from './words.ts'

it('counts in the singular only for one', () => {
  expect([0, 1, 2, 1200].map((count) => plural(count, 'solve'))).toEqual([
    '0\u00a0solves',
    '1\u00a0solve',
    '2\u00a0solves',
    '1,200\u00a0solves',
  ])
})

describe('nameLines', () => {
  it('gives each word a line while three are enough', () => {
    expect(nameLines('Ida Norvell')).toEqual(['Ida', 'Norvell'])
    expect(nameLines('Ida Maria Norvell')).toEqual(['Ida', 'Maria', 'Norvell'])
  })

  it('shares out a longer name so that the longest line is as short as it can be', () => {
    expect(nameLines('Ida de la Torre Norvell')).toEqual(['Ida de', 'la Torre', 'Norvell'])
  })
})

it('does not name the codes the WCA made up for several countries', () => {
  expect(regionName('CZ')).toBe('Czechia')
  expect(regionName('XE')).toBeNull()
})

it('counts and orders in words', () => {
  expect([1, 2, 3, 11, 22, 113, 1002].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '11th',
    '22nd',
    '113th',
    '1,002nd',
  ])
  expect([1, 2, 3].map(times)).toEqual(['once', 'twice', '3\u00a0times'])
})

it('puts "the" before the countries that need it', () => {
  expect(countryInText('Netherlands')).toBe('the Netherlands')
  expect(countryInText('Czech Republic')).toBe('the Czech Republic')
  expect(countryInText('Poland')).toBe('Poland')
})
