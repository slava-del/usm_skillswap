'use client'

import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Pause, Play } from 'lucide-react'
import { type Listing } from '@/lib/demo-data'

export function OffersCarousel({ listings, renderCard }: {
  listings: Listing[]
  renderCard: (listing: Listing, duplicate: boolean) => ReactNode
}) {
  const [paused, setPaused] = useState(false)
  const [manual, setManual] = useState(false)
  const windowRef = useRef<HTMLDivElement>(null)
  const pointerFocus = useRef(false)
  const stopped = paused || manual
  return (
    <div className="offers-carousel" data-manual={manual} data-paused={paused}>
      <div className="offers-carousel-toolbar">
        <button type="button" className="text-action carousel-play"
          aria-pressed={stopped} aria-controls="featured-offers"
          aria-label={stopped ? 'Pornește derularea ofertelor' : 'Oprește derularea ofertelor'}
          onClick={() => {
            if (manual) {
              if (windowRef.current) windowRef.current.scrollLeft = 0
              setManual(false)
              setPaused(false)
            } else setPaused(value => !value)
          }}>
          {stopped ? <Play size={14} /> : <Pause size={14} />}
          {stopped ? 'Pornește' : 'Pauză'}
        </button>
      </div>
      <div className="offers-window" id="featured-offers" ref={windowRef}
        role="region" aria-label="Oferte recomandate"
        onDragStart={event => event.preventDefault()}
        onPointerDownCapture={() => { pointerFocus.current = true }}
        onPointerUpCapture={() => { pointerFocus.current = false }}
        onPointerCancel={() => { pointerFocus.current = false }}
        onKeyDownCapture={() => { pointerFocus.current = false }}
        onFocusCapture={event => {
          if (pointerFocus.current) return
          // Keyboard users get one stable, scrollable list, including off-screen cards.
          const target = event.target as HTMLElement
          setManual(true)
          requestAnimationFrame(() => target.closest('.offers-item')?.scrollIntoView({
            block: 'nearest', inline: 'nearest', behavior: 'instant',
          }))
        }}>
        <div className="offers-track" style={{
          '--carousel-duration': `${Math.max(48, listings.length * 9)}s`,
        } as CSSProperties}>
          {[false, true].map(duplicate => (
            <ul key={String(duplicate)} className="offers-group"
              aria-label={duplicate ? undefined : 'Oferte disponibile'}
              aria-hidden={duplicate || undefined} data-clone={duplicate}
              onMouseDown={duplicate ? event => event.preventDefault() : undefined}>
              {listings.map(listing => (
                <li className="offers-item" key={listing.id}>
                  {renderCard(listing, duplicate)}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  )
}
