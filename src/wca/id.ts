const WCA_ID = /^\d{4}[A-Z]{4}\d{2}$/

/** The WCA ID in the text, however it was typed, or null when the text is something else. */
export function readWcaId(text: string): string | null {
  const id = text.trim().toUpperCase()
  return WCA_ID.test(id) ? id : null
}
