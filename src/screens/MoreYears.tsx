import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { YEARS } from '../wrapped/years.ts'
import './more-years.css'

/** Where to go from the end of a year. */
export function MoreYears({ personId, year }: { personId: string; year: number }) {
  const others = YEARS.filter((other) => other !== year)
  return (
    <p className="more-years">
      Now see your{' '}
      {others.map((other, index) => (
        <Fragment key={other}>
          {index > 0 && ' or '}
          <Link to={`/${personId}/${other}`}>{other}</Link>
        </Fragment>
      ))}
      .
    </p>
  )
}
