/** Safari reads the file only after asking whether to download it. */
const DOWNLOAD_KEEPS_MS = 60_000

const NOT_FAILURES = ['AbortError', 'InvalidStateError']

/** Whether the device has a menu to send a picture with. On a computer a file is of more use. */
export function sharesPictures(): boolean {
  if (!window.matchMedia('(pointer: coarse)').matches) return false
  const example = new File([], 'picture.png', { type: 'image/png' })
  return navigator.canShare?.({ files: [example] }) ?? false
}

/** Opens the share menu, or saves the file where there is none or it does not take the file. */
export async function sharePicture(file: File): Promise<void> {
  if (!sharesPictures()) return save(file)
  try {
    await navigator.share({ files: [file] })
  } catch (error) {
    // Closing the menu is not a failure, and neither is a second tap while it opens.
    if (error instanceof DOMException && NOT_FAILURES.includes(error.name)) return
    save(file)
  }
}

function save(file: File): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), DOWNLOAD_KEEPS_MS)
}
