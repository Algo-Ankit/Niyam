/**
 * Public API of the calendar feature: the AddToCalendar action (rendered in the answer actions
 * row next to "Download PDF" in Results) and the pure .ics builder behind it.
 * Props and data: see AddToCalendar.tsx and ics.ts.
 */
export { AddToCalendar } from './AddToCalendar'
export { ICS_FILENAME, buildIcs, calendarEvents, type CalendarEvent } from './ics'
