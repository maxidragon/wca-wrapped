import type { ReactNode } from 'react'
import './rows.css'

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="rows">{children}</ul>
}

interface RowProps {
  label: ReactNode
  value: ReactNode
  /** The small print below both. */
  children?: ReactNode
}

export function Row({ label, value, children }: RowProps) {
  return (
    <li>
      <span>{label}</span>
      <b>{value}</b>
      {children && <small>{children}</small>}
    </li>
  )
}
