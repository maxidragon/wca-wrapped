import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const ROOT = new URL('../', import.meta.url)
/** Its shapes are in the build as plain data, which leaves no trace of the package. */
const MAP_DATA = 'world-atlas'
const PACKAGE = /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)\//

/** Writes the licences of everything the build ships into `licenses.txt`, as they ask for. */
export function licenseFile(): Plugin {
  return {
    name: 'license-file',
    apply: 'build',
    generateBundle(_, bundle) {
      const { dependencies } = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8'))
      const bundled = Object.values(bundle).flatMap((output) =>
        output.type === 'chunk'
          ? output.moduleIds.flatMap((id) => PACKAGE.exec(id)?.[1] ?? [])
          : [],
      )
      // A dependency of only styles and fonts leaves no module behind.
      const packages = new Set([...Object.keys(dependencies), ...bundled, MAP_DATA])
      const source = [...packages].sort().map(licenseOf).join('\n\n\n')
      this.emitFile({ type: 'asset', fileName: 'licenses.txt', source })
    },
  }
}

function licenseOf(name: string): string {
  const folder = new URL(`node_modules/${name}/`, ROOT)
  const file = readdirSync(folder).find((entry) => /^licen[sc]e/i.test(entry))
  if (file) return `${name}\n\n${readFileSync(new URL(file, folder), 'utf8').trim()}`

  // Some packages only name their licence, so say which one it is and where the source is.
  const { version, license, repository } = JSON.parse(
    readFileSync(new URL('package.json', folder), 'utf8'),
  )
  const source = repository?.url ?? repository
  if (!license || !source) throw new Error(`${name} does not say what its licence is.`)
  return `${name} ${version}\n\nLicence: ${license}\nSource: ${source}`
}
