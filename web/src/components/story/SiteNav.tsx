/**
 * SiteNav: logo, three in-page links and the primary CTA. Sticky so "Check my deadlines" is one
 * click away at every scroll depth. `onAsk` focuses whichever question box is live.
 */
import { Mark } from '../Icon'

const LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#proof', label: 'See an answer' },
  { href: '#faq', label: 'Questions' },
]

export function SiteNav({ onAsk }: { onAsk: () => void }) {
  return (
    <div className="site-nav">
      <nav className="wrap site-nav-inner" aria-label="Main">
        <a href="#top" className="brand" aria-label="Niyam, back to top">
          <Mark size={22} />
          <span>Niyam</span>
        </a>
        <ul className="site-nav-links">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-primary btn-small" onClick={onAsk}>
          Check my deadlines
        </button>
      </nav>
    </div>
  )
}
