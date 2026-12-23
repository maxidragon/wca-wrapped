import { eventName } from '../text/events.ts'
import '@cubing/icons/css'
import './event-name.css'

/** The name of an event after its icon, with whatever follows the name. */
export function EventName({ event, children }: { event: string; children?: string }) {
  return (
    <span className="event-name">
      <span className={`cubing-icon event-${event}`} aria-hidden="true" />
      {eventName(event)}
      {children}
    </span>
  )
}
