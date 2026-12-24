// Keyboard shortcuts as people know them on their computer, for help texts and hints.

/** The shortcut key: "⌘" on a Mac, "Ctrl+" elsewhere. */
export const modKey = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl+';
export const pasteShortcut = `${modKey}V`;
