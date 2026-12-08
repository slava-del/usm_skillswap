'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { Reveal } from '@/components/motion-system'
import { duration, transition } from '@/lib/motion'
import { users, seedListings, type Listing } from '@/lib/demo-data'

const steps = [
  { title: 'Publică ce poți oferi.', copy: 'Spune ce serviciu oferi și ce ai vrea să primești în schimb.' },
  { title: 'Găsește ce ai nevoie.', copy: 'Explorează ofertele și descoperă persoane cu care ai putea face un schimb.' },
  { title: 'Propune un schimb.', copy: 'Trimite o propunere, discută detaliile și stabiliți cum vă ajutați.' },
]

export function HomeHowItWorks({ listings }: { listings: Listing[] }) {
  const ref = useRef<HTMLElement>(null)
  const visible = useInView(ref, { amount: 0.35 })
  const prefersReducedMotion = useReducedMotion()
  const [reduce, setReduce] = useState(prefersReducedMotion === true)
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [tabVisible, setTabVisible] = useState(false)
  const running = playing && visible && tabVisible && !reduce

  useEffect(() => {
    const sync = () => setTabVisible(!document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  useEffect(() => {
    // Also react to preference changes while this page is already open.
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduce(preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setActive(value => (value + 1) % steps.length), 3200)
    return () => window.clearTimeout(timer)
  }, [running, active])

  const bike = listings.find(item => item.id === 'bike-repair')
  const guitar = listings.find(item => item.id === 'guitar-lessons')
  const bikeExample = bike ?? seedListings[0]
  const guitarExample = guitar ?? seedListings[2]
  const examples = [
    { user: users[0], action: 'publică o ofertă.', service: bikeExample.offer, label: 'Caută în schimb', detail: bikeExample.wants },
    { user: users[1], action: 'descoperă oferta lui Milo.', service: bikeExample.title, label: 'Oferta lui Milo', detail: bikeExample.offer },
    { user: users[1], action: 'poate propune', service: guitarExample.offer, label: 'În schimbul reparării bicicletei', detail: 'Milo poate accepta sau refuza propunerea.' },
  ]
  const example = examples[active]

  return (
    <Reveal ref={ref} id="how" className="home-how page-pad" aria-labelledby="home-how-title">
      <div className="home-how-heading">
        <h2 id="home-how-title">De la ofertă la schimb</h2>
        <button type="button" className="text-action how-play"
          aria-label={playing ? 'Oprește prezentarea pașilor' : 'Pornește prezentarea pașilor'}
          aria-pressed={!playing} aria-controls="how-steps"
          onClick={() => setPlaying(value => !value)}>
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? 'Pauză' : 'Pornește'}
        </button>
      </div>
      <div className="how-flow" data-running={running}>
        <ol id="how-steps" className="how-sequence">
          {steps.map((step, index) => (
            <li key={step.title} className="how-sequence-step" data-active={index === active}>
              <button type="button" aria-pressed={index === active}
                aria-label={`Pasul ${index + 1}: ${step.title}`}
                onFocus={() => setPlaying(false)}
                onClick={() => { setActive(index); setPlaying(false) }}>
                <span className="how-sequence-number" aria-hidden="true">0{index + 1}</span>
                <span className="how-sequence-copy">
                  <strong>{step.title}</strong>
                  <span>{step.copy}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="how-example" aria-label="Exemplu de schimb între Milo și Jules">
          <motion.div key={active}
            initial={reduce ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }} transition={transition(reduce ? 0 : duration.page)}>
            <div className="how-example-person">
              <img src={example.user.avatar} alt="" width={36} height={36} />
              <p><strong>{example.user.name}</strong> {example.action}</p>
            </div>
            <h3>{example.service}</h3>
            <div className="how-example-exchange">
              <span>{example.label}</span>
              <p>{example.detail}</p>
            </div>
          </motion.div>
          {bike && (
            <a className="text-action" href={`#detail/${bike.id}`}>
              Vezi oferta din exemplu <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </div>
      <a className="button button-dark" href="#explore">
        Explorează ofertele <ArrowRight size={17} />
      </a>
    </Reveal>
  )
}
