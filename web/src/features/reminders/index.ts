/**
 * Public API of the reminders feature: the RemindMe menu for a rule card, and the pure helpers
 * behind it (calendar links and the .ics builder). See RemindMe.tsx for placement and props.
 */
export { RemindMe } from './RemindMe'
export {
  buildEvent,
  buildIcs,
  canRemind,
  googleCalendarUrl,
  icsFileName,
  outlookCalendarUrl,
  type ReminderEvent,
} from './reminder'
