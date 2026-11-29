/*
 * Public API of the checklists feature: preparation checklists that link to official pages.
 * ChecklistsForAnswer goes under each answer ("What to prepare", props: findings); ChecklistsPanel
 * is the Student toolkit tab "Checklists" (no props). The data and the rule map are exported for
 * tests and for other features that want to link to a list.
 */

export { ChecklistsForAnswer, ChecklistsPanel } from './Checklists'
export { CHECKLISTS, SOURCES_CHECKED, listsForFindings, listsForRule } from './data'
export type { Checklist, ChecklistId, ChecklistItem, Source } from './data'
export { STORAGE_KEY } from './store'
