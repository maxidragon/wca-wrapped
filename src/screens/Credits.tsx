import { fullDate } from '../text/dates.ts'
import './credits.css'

export function Credits({ exportedAt }: { exportedAt: string | null }) {
  const source = exportedAt === null ? '' : ` of ${fullDate(exportedAt)}`
  return (
    <footer className="credits">
      <p>
        Results from the{' '}
        <a href="https://www.worldcubeassociation.org/export/results">
          World Cube Association results export
        </a>
        {source}. Not an official WCA product. A competition counts in the year it started. Map: Natural Earth.{' '}
        <a href={`${import.meta.env.BASE_URL}licenses.txt`}>Licences</a>
      </p>
    </footer>
  )
}
