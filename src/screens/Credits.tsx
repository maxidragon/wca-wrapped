import { fullDate } from '../text/dates.ts'
import './credits.css'

export function Credits({ exportedAt }: { exportedAt: string | null }) {
  const source = exportedAt === null ? '' : ` of ${fullDate(exportedAt)}`
  return (
    <footer className="credits">
      <p>
        Data from the{' '}
        <a href="https://www.worldcubeassociation.org/export/results">WCA results export</a>
        {source}. This is not an official WCA product. Map by Natural Earth.{' '}
        <a href={`${import.meta.env.BASE_URL}licenses.txt`}>Licences</a>
      </p>
    </footer>
  )
}
