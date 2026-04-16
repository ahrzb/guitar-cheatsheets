/**
 * ColorBy — controls which note attribute drives color coding in fretboard diagrams.
 *
 *   'scale'    — color by scale degree (DEGREE_HEX); only meaningful when a scale is set
 *   'chord'    — color by chord degree (DEGREE_HEX); only meaningful when chordQuality is set
 *   'pitch'    — color by absolute pitch class (PITCH_CLASS_HEX); C is always amber, G always blue, etc.
 *   'interval' — color by interval from root/bass
 *   'none'     — no functional color; all notes rendered in neutral gray
 */
export type ColorBy = 'scale' | 'chord' | 'pitch' | 'interval' | 'none';
