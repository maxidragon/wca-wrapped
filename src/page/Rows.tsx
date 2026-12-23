import type { ReactNode, Ref } from 'react'
import './rows.css'

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="rows">{children}</ul>
}

interface RowProps {
  label: ReactNode
  value: ReactNode
  /** The small print below both. */
  children?: ReactNode
  /** For moving the focus here from a button that disappears. */
  ref?: Ref<HTMLLIElement>
}

export function Row({ label, value, children, ref }: RowProps) {
  return (
    <li ref={ref} tabIndex={ref ? -1 : undefined}>
      <span>{label}</span>
      <b>{value}</b>
      {children && <small>{children}</small>}
    </li>
  )
}
