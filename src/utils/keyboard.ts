/**
 * Keyboard shortcut helpers and reference metadata for Practice & Timed Mock modes.
 */

const NON_TEXT_INPUT_TYPES = new Set(['radio', 'checkbox', 'button', 'submit', 'reset']);

/**
 * Returns true when focus is in a text-entry control where single-key shortcuts
 * must NOT fire. Allows shortcuts when a radio or checkbox option is focused.
 */
export function isTextEntryElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = (target as HTMLInputElement).type.toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  return false;
}

/**
 * Returns true for natively Enter-activated controls so we don't hijack button clicks.
 */
export function isButtonOrLink(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';
}

/**
 * Maps number keys 1–4 to option letters A–D (avoids colliding with C = Clear).
 */
export function optionKeyFromEvent(e: KeyboardEvent): string | null {
  switch (e.key) {
    case '1':
      return 'A';
    case '2':
      return 'B';
    case '3':
      return 'C';
    case '4':
      return 'D';
    default:
      return null;
  }
}

export interface ShortcutItem {
  keys: string[];
  action: string;
}

export interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: ['N', '→'], action: 'Next question' },
      { keys: ['P', '←'], action: 'Previous question' },
    ],
  },
  {
    title: 'Answering',
    items: [
      { keys: ['1', '2', '3', '4'], action: 'Select / toggle option A–D' },
      { keys: ['Enter'], action: 'Practice: Check Answer · Mock: Save & Next' },
      { keys: ['C'], action: 'Clear current response' },
    ],
  },
  {
    title: 'Review & Solutions',
    items: [
      { keys: ['S'], action: 'Toggle Solution & Revision Drawer (Practice)' },
      { keys: ['F'], action: 'Practice: Bookmark / Flag · Mock: Mark for Review' },
      { keys: ['T'], action: 'Pause / Resume Timer (Active Mock)' },
    ],
  },
  {
    title: 'Help & Dialogs',
    items: [
      { keys: ['?'], action: 'Open / close Keyboard Shortcuts' },
      { keys: ['Esc'], action: 'Close open drawer or modal' },
    ],
  },
];
