'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import {
  motion,
  MotionConfig,
  useAnimate,
  useIsPresent,
  useReducedMotion,
  type HTMLMotionProps,
} from 'motion/react'
import { duration, easeOut, menuMotion, transition } from '@/lib/motion'

export function MotionProvider({ children }: { children: ReactNode }) {
  const tokens = Object.entries(duration)
    .map(([name, seconds]) => `--motion-${name}:${seconds * 1000}ms`)
    .join(';')
  return (
    <MotionConfig reducedMotion="user" transition={transition(duration.button)}>
      <style>{`:root{${tokens};--motion-ease:cubic-bezier(${easeOut.join(',')})}`}</style>
      {children}
    </MotionConfig>
  )
}

// Keep the server/fallback HTML visible. Only animate when the section enters view.
export function Reveal({ children, ...props }: HTMLMotionProps<'section'>) {
  const reduce = useReducedMotion()
  return (
    <motion.section
      {...props}
      data-motion-reveal
      initial={false}
      whileInView={reduce ? undefined : { opacity: [0, 1], y: [14, 0] }}
      viewport={{ once: true, amount: 0.12 }}
      transition={transition(duration.section)}
    >
      {children}
    </motion.section>
  )
}

// Data attributes keep the sequence independent of the current hero artwork.
export function HeroEntrance({ children, ...props }: HTMLMotionProps<'section'>) {
  const [scope, animate] = useAnimate()
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const elements = scope.current.querySelectorAll('[data-hero-part]') as NodeListOf<HTMLElement>
    const animations = Array.from(elements).map((element, index) =>
      animate(element, { opacity: [0, 1], y: [12, 0] }, {
        ...transition(duration.hero),
        delay: index * 0.06,
      }),
    )
    return () => animations.forEach((animation) => animation.stop())
  }, [animate, reduce, scope])
  return (
    <motion.section {...props} ref={scope}>{children}</motion.section>
  )
}

export function MotionMenu({ children, onKeyDown, ...props }: HTMLMotionProps<'nav'>) {
  const present = useIsPresent()
  const reduce = useReducedMotion()
  return (
    <motion.nav
      {...menuMotion}
      {...props}
      inert={!present}
      initial={reduce ? false : menuMotion.initial}
      exit={reduce ? { opacity: 0, transition: { duration: 0 } } : menuMotion.exit}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
        const items = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>('a, button:not(:disabled)'),
        )
        const index = items.indexOf(document.activeElement as HTMLElement)
        const next = event.key === 'Home' ? 0
          : event.key === 'End' ? items.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        event.preventDefault()
        items[next]?.focus()
      }}
    >
      {children}
    </motion.nav>
  )
}

// The native modal stays in the top layer, trapping focus throughout its exit.
export function ProposalDialog({
  children,
  onDismiss,
}: {
  children: ReactNode
  onDismiss: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const present = useIsPresent()
  const reduce = useReducedMotion()
  useEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement as HTMLElement | null
    dialog?.showModal()
    dialog?.querySelector('textarea')?.focus()
    return () => {
      dialog?.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <motion.dialog
      ref={ref}
      className="proposal-dialog"
      aria-labelledby="proposal-title"
      data-exiting={!present || undefined}
      initial={reduce ? false : { opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: 0,
        scale: reduce ? 1 : 0.98,
        transition: transition(reduce ? 0 : duration.exit),
      }}
      transition={transition(duration.dialog)}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
          'button:not(:disabled), textarea:not(:disabled)',
        ))
        const first = items[0]
        const last = items[items.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }}
    >
      {children}
    </motion.dialog>
  )
}
