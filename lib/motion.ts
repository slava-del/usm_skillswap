// Seconds in React, exported as milliseconds by MotionProvider for CSS.
export const duration = {
  feedback: 0.12,
  button: 0.18,
  card: 0.22,
  menu: 0.18,
  exit: 0.16,
  dialog: 0.24,
  page: 0.28,
  section: 0.4,
  hero: 0.5,
} as const

export const easeOut = [0.22, 1, 0.36, 1] as const
export const transition = (seconds: number) => ({ duration: seconds, ease: easeOut })
export const menuMotion = {
  initial: { opacity: 0, y: -5 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -5, transition: transition(duration.exit) },
  transition: transition(duration.menu),
}
