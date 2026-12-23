import './stats.css'

export interface Stat {
  value: string
  label: string
}

/** Two or three numbers side by side. */
export function Stats({ stats }: { stats: Stat[] }) {
  return (
    <ul className="stats">
      {stats.map(({ value, label }) => (
        <li key={label}>
          <b>{value}</b> {label}
        </li>
      ))}
    </ul>
  )
}
