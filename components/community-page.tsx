'use client'

import { ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Reveal } from '@/components/motion-system'
import { duration, transition } from '@/lib/motion'
import { users, type Listing } from '@/lib/demo-data'

export default function CommunityPage({
  listings,
  compact = false,
}: {
  listings: Listing[]
  compact?: boolean
}) {
  const Tag = compact ? Reveal : 'main'
  const Heading = compact ? 'h2' : 'h1'
  const reduce = useReducedMotion()
  return (
    <Tag
      className={`members-section page-pad ${compact ? 'members-home' : 'members-page'}`}
    >
      <div className="section-heading">
        <div>
          <div className="overline">
            <span className="overline-line" /> COMUNITATEA SKILLSWAP
          </div>
          <Heading>Oamenii din spatele ofertelor</Heading>
        </div>
        <p>
          Acestea sunt profilurile demo. Descoperă ce oferă fiecare sau alege un
          profil pentru a încerca platforma.
        </p>
        {!compact && (
          <a className="button button-blue" href="#login/switch?next=dashboard">
            Alege un profil demo <ArrowUpRight size={17} />
          </a>
        )}
      </div>
      <div className="portrait-collage" aria-label="Membri ai comunității SkillSwap">
        {users.map((user, index) => {
          const listing = listings.find((item) => item.userId === user.id)
          return (
            <div key={user.id} className={`portrait portrait-${index + 1}`}>
              <motion.div
                initial={false}
                data-motion-reveal
                whileInView={reduce ? undefined : { opacity: [0, 1], y: [14, 0] }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  ...transition(duration.section),
                  delay: reduce ? 0 : index * 0.06,
                }}
              >
                <a
                  className="portrait-frame"
                  href={listing ? `#detail/${listing.id}` : '#login/switch?next=dashboard'}
                  aria-label={listing ? `Vezi oferta lui ${user.name}` : `Alege profilul ${user.name}`}
                >
                  <img
                    src={user.avatar}
                    alt={user.name}
                    width={320}
                    height={400}
                    loading="lazy"
                  />
                  <div className="portrait-caption">
                    <h3>{user.name}</h3>
                    <span>{user.location}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </div>
                </a>
              </motion.div>
            </div>
          )
        })}
      </div>
    </Tag>
  )
}
