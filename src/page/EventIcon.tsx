import '@cubing/icons/css'

/** The WCA's icon of an event. It always stands next to the name, so screen readers skip it. */
export function EventIcon({ event }: { event: string }) {
  return <span className={`cubing-icon event-${event}`} aria-hidden="true" />
}
