'use client'

import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/motion-system'
import { duration, transition } from '@/lib/motion'
import { users, type Listing } from '@/lib/demo-data'

const featuredOffers: Record<string, string> = {
  milo: 'bike-repair', jules: 'guitar-lessons', nadia: 'brand-identity',
}

export function MemberSpotlight({ listings }: { listings: Listing[] }) {
  const [selected, setSelected] = useState(0)
  const reduce = useReducedMotion()
  const user = users[selected]
  const listing = listings.find(item => item.id === featuredOffers[user.id] && item.userId === user.id)
    ?? listings.find(item => item.userId === user.id)

  return (
    <Reveal id="community" className="members-home community-spotlight page-pad"
      aria-labelledby="spotlight-title">
      <h2 id="spotlight-title">Oamenii din spatele ofertelor</h2>
      <div className="spotlight-layout">
        <div className="spotlight-selector" role="group" aria-label="Alege un membru al comunității">
          {users.map((member, index) => (
            <button type="button" key={member.id} aria-pressed={index === selected}
              aria-label={`Afișează profilul ${member.name}`} aria-controls="spotlight-details"
              onClick={() => setSelected(index)}>
              {index === selected && (
                <motion.span className="spotlight-indicator" layoutId="spotlight-selection"
                  transition={transition(duration.page)} />
              )}
              <img src={member.avatar} alt="" width={64} height={76} loading="lazy" />
              <span>{member.name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
        <div className="spotlight-gallery">
          <div className="spotlight-frame">
            <div className="spotlight-image">
              <AnimatePresence initial={false}>
                <motion.img key={user.id} src={user.avatar} alt={user.name}
                  width={400} height={500} loading="lazy"
                  initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }} transition={transition(reduce ? 0 : duration.page)} />
              </AnimatePresence>
            </div>
          </div>
        </div>
        <div id="spotlight-details" className="spotlight-details">
          <motion.div key={user.id}
            initial={reduce ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }} transition={transition(reduce ? 0 : duration.page)}>
            <h3>{user.name}</h3>
            <p className="spotlight-location">{user.location}</p>
            <p className="spotlight-bio">{user.bio}</p>
            {listing ? (
              <>
                <dl className="spotlight-services">
                  <div><dt>Oferă</dt><dd>{listing.offer}</dd></div>
                  <div><dt>Caută în schimb</dt><dd>{listing.wants || 'Deschis la propuneri'}</dd></div>
                </dl>
                <a className="button button-blue" href={`#detail/${listing.id}`}>
                  Vezi oferta <ArrowUpRight size={17} />
                </a>
              </>
            ) : <p className="muted">Nu are oferte publicate momentan.</p>}
          </motion.div>
        </div>
      </div>
    </Reveal>
  )
}
