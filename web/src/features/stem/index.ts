/*
 * Public API of the STEM degree check feature (Student toolkit tab "STEM degree check").
 * StemCheck: the search card; props `onAsk?(message)` and `busy?`.
 * preloadStemData: starts loading the list early, for example when the tab is hovered.
 * loadStemData, searchCip: the data loader and pure search, for tests or other views.
 */
export { StemCheck } from './StemCheck'
export { loadStemData, preloadStemData } from './data'
export type { CipEntry, StemData, StemMeta } from './data'
export { searchCip, asCodePrefix } from './search'
export type { SearchResult, QueryKind } from './search'
