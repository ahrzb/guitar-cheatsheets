// Barrel — re-exports from the split module folder.
// Vite/Node resolve: this file (.tsx) takes priority over HorizontalChordView/index.tsx,
// so all existing imports of '../components/HorizontalChordView' continue to work.
export { HorizontalChordView, Note, String, type HorizontalChordViewProps, type NoteProps, type StringProps } from './HorizontalChordView/index';
