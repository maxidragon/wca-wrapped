import type { CSSProperties, ReactNode } from 'react'
import './figure.css'

interface FigureProps {
  value: string
  /** What the number counts, as the rest of the sentence it starts. */
  children: ReactNode
  /** The heading of its part, or one more number under it. */
  as?: 'h2' | 'p'
  /** In the second colour of the part. */
  accent?: boolean
}

/** One number as large as the column allows, and what it counts. */
export function Figure({ value, children, as: Tag = 'h2', accent = false }: FigureProps) {
  return (
    <Tag className={accent ? 'figure figure--accent' : 'figure'}>
      <b style={{ '--characters': value.length } as CSSProperties}>{value}</b>{' '}
      <span>{children}</span>
    </Tag>
  )
}
