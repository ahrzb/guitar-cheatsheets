/**
 * URL ↔ app-state encoding/decoding utilities.
 * All functions are pure — no side effects, no React imports.
 */

import { PITCH_CLASS_NAMES } from './noteLabel'
import { FLAT_SCALE_OPTIONS, parsePickerKey } from '../data/scaleHierarchy'

// ─── Note slug encoding ───────────────────────────────────────────────────────
//
// Canonical pitch class names: C, C#, D, Eb, E, F, F#, G, Ab, A, Bb, B
// URL slugs:                   c, cs, d, eb, e, f, fs, g, ab, a, bb, b
//
// Rule: lowercase the name, replace '#' with 's'.
// Flats stay as-is (eb, ab, bb) — unambiguous because 'b' alone = B natural.

/** Pitch class name → URL slug.  "F#" → "fs",  "Eb" → "eb",  "B" → "b" */
export function noteToSlug(noteName: string): string {
  return noteName.toLowerCase().replace('#', 's')
}

/** URL slug → canonical pitch class name.  "fs" → "F#",  "eb" → "Eb" */
export function slugToNote(slug: string): string | null {
  const normalized = slug.replace(/s$/, '#')
  const hit = PITCH_CLASS_NAMES.find(n => n.toLowerCase() === normalized.toLowerCase())
  return hit ?? null
}

/** URL slug → pitch class 0–11, or null if unrecognised. */
export function slugToPc(slug: string): number | null {
  const note = slugToNote(slug)
  if (note == null) return null
  return PITCH_CLASS_NAMES.indexOf(note as typeof PITCH_CLASS_NAMES[number])
}

// ─── Scale ID aliases ─────────────────────────────────────────────────────────
//
// The catalog uses technical IDs (ionian, aeolian, …).  We expose friendlier
// slugs in URLs and silently redirect aliases → canonical IDs.

const SCALE_SLUG_ALIASES: Record<string, string> = {
  major:        'ionian',
  minor:        'aeolian',
  'natural-minor': 'aeolian',
  'jazz-minor':    'melodic_minor',
}

/** Reverse alias map — canonical ID → preferred URL slug (if one exists). */
const SCALE_ID_TO_SLUG: Record<string, string> = {
  ionian:        'major',
  aeolian:       'minor',
  melodic_minor: 'jazz-minor',
}

/**
 * Resolve a URL slug to the canonical scaleId used in the catalog.
 * Passes through unknown slugs unchanged (e.g. "dorian" → "dorian").
 */
export function resolveScaleId(slug: string): string {
  return SCALE_SLUG_ALIASES[slug] ?? slug
}

/**
 * Convert a catalog scaleId to the preferred URL slug.
 * Applies the friendly alias if one exists (ionian → "major").
 */
export function scaleIdToSlug(scaleId: string): string {
  return SCALE_ID_TO_SLUG[scaleId] ?? scaleId
}

// ─── Picker key lookup ────────────────────────────────────────────────────────

/**
 * Given a canonical scaleId (e.g. "aeolian"), find the first matching
 * full picker key (e.g. "diatonic|church_modes|aeolian") from the catalog.
 * Returns null if no match found.
 */
export function findPickerKeyByScaleId(scaleId: string): string | null {
  const hit = FLAT_SCALE_OPTIONS.find(o => parsePickerKey(o.value).scaleId === scaleId)
  return hit?.value ?? null
}

/**
 * Extract the short scaleId segment from a full picker key.
 * "diatonic|church_modes|aeolian" → "aeolian"
 */
export function pickerKeyToScaleId(pickerKey: string): string {
  return parsePickerKey(pickerKey).scaleId
}

// ─── Custom interval encoding ─────────────────────────────────────────────────

/** Set of step offsets → comma-separated string.  Set(0,2,4,5,7,9,11) → "0,2,4,5,7,9,11" */
export function stepsToParam(steps: ReadonlySet<number>): string {
  return [...steps].sort((a, b) => a - b).join(',')
}

/** Comma-separated string → Set of integers.  "0,2,4,5,7,9,11" → Set(...) */
export function paramToSteps(param: string): Set<number> {
  const nums = param
    .split(',')
    .map(s => Number.parseInt(s.trim(), 10))
    .filter(n => Number.isFinite(n) && n >= 0 && n <= 11)
  return new Set(nums)
}

// ─── Triads: group label ↔ slug ───────────────────────────────────────────────

const GROUP_LABEL_TO_SLUG: Record<string, string> = {
  'Triads':      'triads',
  '7th Shells':  '7th-shells',
  'Power+Add':   'power-add',
  'Clusters':    'clusters',
}
const GROUP_SLUG_TO_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(GROUP_LABEL_TO_SLUG).map(([k, v]) => [v, k]),
)

/** "7th Shells" → "7th-shells" */
export function groupLabelToSlug(label: string): string {
  return GROUP_LABEL_TO_SLUG[label] ?? label.toLowerCase().replace(/\s+/g, '-')
}

/**
 * "7th-shells" → index 1 in CHORD_GROUPS.
 * The caller owns the CHORD_GROUPS array; we return a matched index by slug→label lookup.
 */
export function slugToGroupLabel(slug: string): string | null {
  return GROUP_SLUG_TO_LABEL[slug] ?? null
}

// ─── Triads: string set ↔ slug ────────────────────────────────────────────────

const STRING_SET_TO_SLUG: Record<string, string> = {
  'E–A–D': 'e-a-d',
  'A–D–G': 'a-d-g',
  'D–G–B': 'd-g-b',
  'G–B–e': 'g-b-e',
}
const STRING_SLUG_TO_SET: Record<string, string> = Object.fromEntries(
  Object.entries(STRING_SET_TO_SLUG).map(([k, v]) => [v, k]),
)

/** "G–B–e" → "g-b-e" */
export function stringSetToSlug(set: string): string {
  return STRING_SET_TO_SLUG[set] ?? set.toLowerCase().replace(/[^a-z]/g, '-')
}

/** "g-b-e" → "G–B–e", or null if unrecognised */
export function slugToStringSet(slug: string): string | null {
  return STRING_SLUG_TO_SET[slug] ?? null
}
