'use client'

import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { users, seedListings, type Listing } from '@/lib/demo-data'
import { duration, transition } from '@/lib/motion'

export function ExchangeBoard({ listings }: { listings: Listing[] }) {
  const [connected, setConnected] = useState(false)
  const reduce = useReducedMotion()
  const bike = listings.find(item => item.id === 'bike-repair') ?? seedListings[0]
  const guitar = listings.find(item => item.id === 'guitar-lessons') ?? seedListings[2]
  const people = [
    { user: users[0], listing: bike, service: guitar.wants, tone: 'lime' },
    { user: users[1], listing: guitar, service: bike.wants, tone: 'coral' },
  ]

  return (
    <div className="exchange-board" data-connected={connected} data-hero-part>
      <div className="exchange-board-services">
        {people.map(({ user, listing, service, tone }, index) => (
          <div className={`exchange-service exchange-service-${tone}`} key={user.id}>
            <div className="exchange-identity">
              <img src={user.avatar} alt="" width={36} height={36} />
              <span>{user.name}</span>
            </div>
            <div className="exchange-offer">
              <span>Oferă</span>
              <h2>
                {listings.some(item => item.id === listing.id) ? (
                  <a href={`#detail/${listing.id}`}>
                    {service} <ArrowUpRight size={20} aria-hidden="true" />
                  </a>
                ) : service}
              </h2>
            </div>
            <div className="exchange-request">
              <span>Caută în schimb</span>
              <strong>{listing.wants}</strong>
            </div>
            {index === 0 && (
              <svg className="exchange-connection" viewBox="0 0 48 42" fill="none" aria-hidden="true">
                <motion.path
                  d="M3 13H43M35 5L43 13L35 21M45 29H5M13 21L5 29L13 37"
                  stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                  initial={false}
                  animate={{ pathLength: connected ? 1 : 0.45, opacity: connected ? 1 : 0.35 }}
                  transition={transition(reduce ? 0 : duration.section)}
                />
              </svg>
            )}
          </div>
        ))}
      </div>
      <div className="exchange-board-footer">
        <button className="exchange-toggle button button-plain" type="button"
          aria-pressed={connected} aria-controls="exchange-explanation"
          onClick={() => setConnected(value => !value)}>
          {connected ? 'Resetează exemplul' : 'Vezi schimbul'}
          {connected ? <RotateCcw size={16} /> : <ArrowUpRight size={17} />}
        </button>
        <div className="exchange-explanation" id="exchange-explanation" role="status" aria-live="polite">
          <AnimatePresence initial={false}>
            {connected && (
              <motion.p key="explanation"
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: transition(reduce ? 0 : duration.exit) }}
                transition={transition(duration.card)}>
                Jules poate propune lecții de chitară în schimbul reparării bicicletei.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
