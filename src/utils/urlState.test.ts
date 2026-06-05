import { describe, expect, it } from 'vitest'
import {
  findPickerKeyByScaleId,
  groupLabelToSlug,
  noteToSlug,
  paramToSteps,
  pickerKeyToScaleId,
  resolveScaleId,
  scaleIdToSlug,
  slugToGroupLabel,
  slugToNote,
  slugToPc,
  slugToStringSet,
  stepsToParam,
  stringSetToSlug,
} from './urlState'

describe('noteToSlug', () => {
  it('lowercases plain notes', () => {
    expect(noteToSlug('A')).toBe('a')
    expect(noteToSlug('C')).toBe('c')
    expect(noteToSlug('B')).toBe('b')
  })
  it('converts # to s', () => {
    expect(noteToSlug('F#')).toBe('fs')
    expect(noteToSlug('C#')).toBe('cs')
  })
  it('lowercases flat names', () => {
    expect(noteToSlug('Eb')).toBe('eb')
    expect(noteToSlug('Bb')).toBe('bb')
    expect(noteToSlug('Ab')).toBe('ab')
  })
})

describe('slugToNote', () => {
  it('round-trips all 12 pitch classes', () => {
    const slugs = ['c', 'cs', 'd', 'eb', 'e', 'f', 'fs', 'g', 'ab', 'a', 'bb', 'b']
    const notes = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
    slugs.forEach((slug, i) => {
      expect(slugToNote(slug)).toBe(notes[i])
    })
  })
  it('returns null for garbage', () => {
    expect(slugToNote('zzz')).toBeNull()
    expect(slugToNote('')).toBeNull()
  })
})

describe('slugToPc', () => {
  it('returns correct pitch class', () => {
    expect(slugToPc('c')).toBe(0)
    expect(slugToPc('fs')).toBe(6)
    expect(slugToPc('a')).toBe(9)
    expect(slugToPc('bb')).toBe(10)
    expect(slugToPc('b')).toBe(11)
  })
  it('returns null for invalid slug', () => {
    expect(slugToPc('x')).toBeNull()
  })
})

describe('resolveScaleId', () => {
  it('resolves friendly aliases', () => {
    expect(resolveScaleId('major')).toBe('ionian')
    expect(resolveScaleId('minor')).toBe('aeolian')
    expect(resolveScaleId('natural-minor')).toBe('aeolian')
    expect(resolveScaleId('jazz-minor')).toBe('melodic_minor')
  })
  it('passes through catalog IDs unchanged', () => {
    expect(resolveScaleId('dorian')).toBe('dorian')
    expect(resolveScaleId('aeolian')).toBe('aeolian')
    expect(resolveScaleId('harmonic_minor')).toBe('harmonic_minor')
  })
})

describe('scaleIdToSlug', () => {
  it('maps canonical IDs to friendly slugs', () => {
    expect(scaleIdToSlug('ionian')).toBe('major')
    expect(scaleIdToSlug('aeolian')).toBe('minor')
    expect(scaleIdToSlug('melodic_minor')).toBe('jazz-minor')
  })
  it('passes through IDs without an alias', () => {
    expect(scaleIdToSlug('dorian')).toBe('dorian')
    expect(scaleIdToSlug('harmonic_minor')).toBe('harmonic_minor')
  })
})

describe('findPickerKeyByScaleId', () => {
  it('finds known scale IDs', () => {
    expect(findPickerKeyByScaleId('aeolian')).toContain('aeolian')
    expect(findPickerKeyByScaleId('ionian')).toContain('ionian')
    expect(findPickerKeyByScaleId('dorian')).toContain('dorian')
  })
  it('returns null for unknown ID', () => {
    expect(findPickerKeyByScaleId('not_a_scale')).toBeNull()
  })
})

describe('pickerKeyToScaleId', () => {
  it('extracts the scaleId segment', () => {
    expect(pickerKeyToScaleId('diatonic|church_modes|aeolian')).toBe('aeolian')
    expect(pickerKeyToScaleId('pentatonic|minor|minor_pent')).toBe('minor_pent')
  })
})

describe('stepsToParam / paramToSteps', () => {
  it('round-trips a sorted set', () => {
    const original = new Set([0, 2, 4, 5, 7, 9, 11])
    const param = stepsToParam(original)
    expect(param).toBe('0,2,4,5,7,9,11')
    const result = paramToSteps(param)
    expect(result).toEqual(original)
  })
  it('paramToSteps filters out-of-range values', () => {
    const s = paramToSteps('0,-1,5,13,7')
    expect(s).toEqual(new Set([0, 5, 7]))
  })
})

describe('groupLabelToSlug / slugToGroupLabel', () => {
  it('encodes group labels', () => {
    expect(groupLabelToSlug('Triads')).toBe('triads')
    expect(groupLabelToSlug('7th Shells')).toBe('7th-shells')
    expect(groupLabelToSlug('Power+Add')).toBe('power-add')
    expect(groupLabelToSlug('Clusters')).toBe('clusters')
  })
  it('decodes group slugs', () => {
    expect(slugToGroupLabel('triads')).toBe('Triads')
    expect(slugToGroupLabel('7th-shells')).toBe('7th Shells')
    expect(slugToGroupLabel('power-add')).toBe('Power+Add')
    expect(slugToGroupLabel('clusters')).toBe('Clusters')
  })
  it('returns null for unknown slug', () => {
    expect(slugToGroupLabel('unknown')).toBeNull()
  })
})

describe('stringSetToSlug / slugToStringSet', () => {
  it('encodes string sets', () => {
    expect(stringSetToSlug('G–B–e')).toBe('g-b-e')
    expect(stringSetToSlug('E–A–D')).toBe('e-a-d')
    expect(stringSetToSlug('D–G–B')).toBe('d-g-b')
  })
  it('decodes string set slugs', () => {
    expect(slugToStringSet('g-b-e')).toBe('G–B–e')
    expect(slugToStringSet('e-a-d')).toBe('E–A–D')
  })
  it('returns null for unknown slug', () => {
    expect(slugToStringSet('z-z-z')).toBeNull()
  })
})
