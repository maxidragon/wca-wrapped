import { Link } from 'react-router-dom'
import { YEARS } from '../wrapped/years.ts'
import { FittedHeading } from './FittedHeading.tsx'
import './year-heading.css'

interface YearHeadingProps {
  /** What stands above the year. */
  lines: string[]
  personId: string
  year: number
}

/** Whose year it is and which one, with the way to the same person's other years beside it. */
export function YearHeading({ lines, personId, year }: YearHeadingProps) {
  return (
    <div className="year-heading">
      <FittedHeading lines={[...lines, String(year)]} />
      <nav aria-label="Other years">
        {YEARS.filter((other) => other !== year).map((other) => (
          <Link key={other} to={`/${personId}/${other}`}>
            {other}
          </Link>
        ))}
      </nav>
    </div>
  )
}
