'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { HeroEntrance, MotionMenu, ProposalDialog, Reveal } from '@/components/motion-system'
import { duration, transition } from '@/lib/motion'
import CommunityPage from '@/components/community-page'
import { ExchangeBoard } from '@/components/exchange-board'
import { OffersCarousel } from '@/components/offers-carousel'
import { HomeHowItWorks } from '@/components/home-how-it-works'
import { MemberSpotlight } from '@/components/member-spotlight'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'

import {
  users,
  seedListings,
  categories,
  proposalLabel,
  canTransition,
  type User,
  type Listing,
  type Proposal,
  type ChatMessage,
} from '@/lib/demo-data'
// Screens share the existing static route; hashes support reloads and browser history.
const views = [
  'home',
  'explore',
  'detail',
  'offer',
  'login',
  'dashboard',
  'messages',
  'how',
  'community',
]
const protectedViews = ['offer', 'dashboard', 'messages']
// Keep the intended screen in the hash so refreshes cannot lose it.
const safeDestination = (value: string | null) =>
  value &&
  /^(offer|dashboard(?:\/(?:my-listings|saved-listings|exchanges|received|sent|active))?|messages|detail\/[a-zA-Z0-9_-]+|explore|home|how|community)$/.test(
    value,
  )
    ? value
    : 'dashboard'
const loginRoute = (destination: string, switching = false) =>
  `login${switching ? '/switch' : ''}?next=${encodeURIComponent(safeDestination(destination))}`
type OfferDraft = {
  title: string
  category: string
  description: string
  wants: string
  location: string
  remote: boolean
  openToOffers: boolean
}
const emptyOffer: OfferDraft = {
  title: '',
  category: 'Tehnologie',
  description: '',
  wants: '',
  location: '',
  remote: true,
  openToOffers: true,
}
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

function Logo() {
  return (
    <div className="logo" aria-label="SkillSwap acasă">
      <span className="logo-mark">
        <span />
        <span />
      </span>
      <span>
        skill<span className="logo-swap">swap</span>
      </span>
    </div>
  )
}
function Avatar({
  src,
  name,
  size = 'md',
}: {
  src: string
  name: string
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <img
      className={`avatar avatar-${size}`}
      src={src}
      alt={`Profilul lui ${name}`}
    />
  )
}
// Treat persisted demo data as untrusted; old or damaged entries must not break rendering.
function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(`skillswap-${key}`)
    if (!raw) return fallback
    const value = JSON.parse(raw)
    if (key === 'current-user')
      return (typeof value === 'string' ? value : fallback) as T
    if (key === 'saved')
      return (
        Array.isArray(value)
          ? value.filter((id) => typeof id === 'string')
          : fallback
      ) as T
    if (key === 'saved-by-user') {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        return fallback
      return Object.fromEntries(
        Object.entries(value).filter(
          ([id, ids]) =>
            users.some((u) => u.id === id) &&
            Array.isArray(ids) &&
            ids.every((entry) => typeof entry === 'string'),
        ),
      ) as T
    }
    if (key === 'listings')
      return (
        Array.isArray(value)
          ? value
              .filter(
                (item) =>
                  item &&
                  [
                    'id',
                    'userId',
                    'title',
                    'category',
                    'description',
                    'offer',
                    'wants',
                    'location',
                    'avatar',
                    'user',
                    'accent',
                  ].every((field) => typeof item[field] === 'string') &&
                  users.some((user) => user.id === item.userId) &&
                  Number.isFinite(item.createdAt),
              )
              .map((item) => ({
                ...item,
                avatar: users.find((u) => u.id === item.userId)!.avatar,
              }))
          : fallback
      ) as T
    if (key === 'proposals')
      return (
        Array.isArray(value)
          ? value.filter(
              (item) =>
                item &&
                [
                  'id',
                  'listingId',
                  'proposerId',
                  'ownerId',
                  'offeredService',
                  'message',
                ].every((field) => typeof item[field] === 'string') &&
                [
                  'pending',
                  'accepted',
                  'declined',
                  'completed',
                  'cancelled',
                ].includes(item.status) &&
                users.some((u) => u.id === item.ownerId) &&
                users.some((u) => u.id === item.proposerId) &&
                item.ownerId !== item.proposerId &&
                Number.isFinite(item.createdAt),
            )
          : fallback
      ) as T
    if (key === 'messages')
      return (
        Array.isArray(value)
          ? value.filter(
              (item) =>
                item &&
                ['id', 'proposalId', 'senderId', 'text'].every(
                  (field) => typeof item[field] === 'string',
                ) &&
                Number.isFinite(item.createdAt),
            )
          : fallback
      ) as T
    if (key.startsWith('draft-'))
      return (
        value &&
        typeof value === 'object' &&
        ['title', 'category', 'description', 'wants', 'location'].every(
          (field) => typeof value[field] === 'string',
        ) &&
        typeof value.remote === 'boolean' &&
        typeof value.openToOffers === 'boolean'
          ? value
          : fallback
      ) as T
    return fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`skillswap-${key}`, JSON.stringify(value))
  } catch {
    /* Browsing still works when browser storage is unavailable. */
  }
}

function ListingCard({
  listing,
  saved,
  onSave,
  onSelect,
  isOwner = false,
  visualDuplicate = false,
}: {
  listing: Listing
  saved: boolean
  onSave: () => void
  onSelect: () => void
  isOwner?: boolean
  visualDuplicate?: boolean
}) {
  return (
    <article className={`listing-card card-${listing.accent}`}>
      <div className="card-topline">
        <span className="eyebrow">{listing.category}</span>
        {!isOwner && (
          <button
            className={`icon-button ${saved ? 'saved' : ''}`}
            onClick={(event) => { event.stopPropagation(); onSave() }}
            aria-pressed={saved}
            tabIndex={visualDuplicate ? -1 : undefined}
            aria-label={`${saved ? 'Elimină din salvate' : 'Salvează oferta'}: ${listing.title}`}
          >
            <motion.span key={String(saved)} initial={{ opacity: 0.45 }} animate={{ opacity: 1 }} transition={transition(duration.feedback)}>
              <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
            </motion.span>
          </button>
        )}
      </div>
      <div className="card-main">
        <h3>{listing.title}</h3>
        <p>{listing.description}</p>
        <div className="exchange-row">
          <div>
            <span className="micro-label">Oferă</span>
            <strong>{listing.offer}</strong>
          </div>
          <ArrowRight className="exchange-arrow" size={18} />
          <div>
            <span className="micro-label">Caută în schimb</span>
            <strong>{listing.wants || 'Deschis la propuneri'}</strong>
          </div>
        </div>
      </div>
      <div className="card-footer">
        <div className="person">
          <Avatar src={listing.avatar} name={listing.user} size="sm" />
          <span>
            <b>{listing.user}</b>
            <small>{listing.location}</small>
          </span>
        </div>
        <button className="text-action" onClick={onSelect} tabIndex={visualDuplicate ? -1 : undefined}>
          Vezi oferta <ArrowUpRight size={15} />
        </button>
      </div>
    </article>
  )
}

export default function Page() {
  const [view, setView] = useState('home')
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [listings, setListings] = useState<Listing[]>(seedListings)
  const [saved, setSaved] = useState<string[]>([])
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [selected, setSelected] = useState<Listing | null>(null)
  const [proposalOpen, setProposalOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(categories[0])
  const [toast, setToast] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [offer, setOffer] = useState<OfferDraft>(emptyOffer)
  const [offeredService, setOfferedService] = useState('')
  const [proposalMessage, setProposalMessage] = useState('')
  const [activeProposal, setActiveProposal] = useState<string | null>(null)
  const [newMessage, setNewMessage] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [proposalError, setProposalError] = useState('')
  const [ready, setReady] = useState(false)
  const [returnTo, setReturnTo] = useState('dashboard')
  const [accountOpen, setAccountOpen] = useState(false)
  const [savedByUser, setSavedByUser] = useState<Record<string, string[]>>({})
  const reduce = useReducedMotion()
  const routeAnimation = useAnimationControls()
  useEffect(() => {
    if (!ready) return
    // Animate the existing container without remounting forms or account state.
    routeAnimation.start(reduce || view === 'home'
      ? { opacity: 1, y: 0, transition: { duration: 0 } }
      : { opacity: [0, 1], y: [8, 0], transition: transition(duration.page) })
  }, [ready, view, selected?.id, reduce, routeAnimation])
  useEffect(() => {
    const user =
      users.find((item) => item.id === read('current-user', '')) ?? null
    setCurrentUser(user)
    if (user) setOffer(read(`draft-${user.id}`, emptyOffer))
    setListings(read('listings', seedListings))
    const bookmarks = read<Record<string, string[]>>('saved-by-user', {})
    if (user && !bookmarks[user.id]) bookmarks[user.id] = read('saved', [])
    setSavedByUser(bookmarks)
    setProposals(read('proposals', []))
    setChat(read('messages', []))
    setReady(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    save('current-user', currentUser?.id ?? '')
    save('listings', listings)
    save('saved-by-user', savedByUser)
    save('proposals', proposals)
    save('messages', chat)
  }, [ready, currentUser, listings, savedByUser, proposals, chat])
  useEffect(() => {
    if (ready && currentUser) save(`draft-${currentUser.id}`, offer)
  }, [ready, currentUser, offer])
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (accountOpen) {
        setAccountOpen(false)
        document.querySelector<HTMLButtonElement>('.account-control>button')?.focus()
      }
      if (mobileOpen) {
        setMobileOpen(false)
        document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus()
      }
    }
    const outside = (event: PointerEvent) => {
      const target = event.target as Element
      if (!target.closest('.account-control')) setAccountOpen(false)
      if (!target.closest('.mobile-nav, .mobile-menu')) setMobileOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    window.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('pointerdown', outside)
    }
  }, [accountOpen, mobileOpen])
  useEffect(() => {
    setSaved(currentUser ? (savedByUser[currentUser.id] ?? []) : [])
  }, [currentUser, savedByUser])
  useEffect(() => {
    if (!ready) return
    const sync = () => {
      const [path, search = ''] = location.hash.slice(1).split('?')
      const [requested = 'home', id] = path.split('/')
      const destination = safeDestination(
        new URLSearchParams(search).get('next'),
      )
      const next = views.includes(requested) ? requested : 'home'
      if (protectedViews.includes(next) && !currentUser) {
        location.replace(`#${loginRoute(path)}`)
        return
      }
      if (next === 'login') {
        setReturnTo(destination)
        if (currentUser && id !== 'switch') {
          location.replace(`#${destination}`)
          return
        }
      }
      setView(next)
      if (next === 'detail')
        setSelected(listings.find((item) => item.id === id) ?? null)
      setMobileOpen(false)
      setAccountOpen(false)
      setProposalOpen(false)
      window.scrollTo({ top: 0 })
      if (next === 'dashboard' && id)
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView(),
        )
      if (next === 'home' && (id === 'how' || id === 'community'))
        requestAnimationFrame(() =>
          document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' }),
        )
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [ready, currentUser, listings])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    if (proposalOpen) setProposalError('')
  }, [proposalOpen])
  const notify = (text: string) => setToast(text)
  const go = (requested: string) => {
    setMobileOpen(false)
    setAccountOpen(false)
    location.hash = requested
  }
  const requireSession = (destination: string) => {
    if (currentUser) go(destination)
    else go(loginRoute(destination))
  }
  const openListing = (listing: Listing) => go(`detail/${listing.id}`)
  const filtered = useMemo(
    () =>
      listings
        .filter(
          (item) =>
            (category === categories[0] || item.category === category) &&
            normalize(
              `${item.title} ${item.description} ${item.offer} ${item.wants} ${item.user}`,
            ).includes(normalize(query)),
        )
        .sort((a, b) =>
          sortOrder === 'oldest'
            ? a.createdAt - b.createdAt
            : sortOrder === 'title'
              ? a.title.localeCompare(b.title, 'ro')
              : b.createdAt - a.createdAt,
        ),
    [listings, category, query, sortOrder],
  )
  const toggleSaved = (id: string) => {
    if (!currentUser) {
      notify('Conectează-te pentru a salva oferte')
      go(loginRoute(location.hash.slice(1) || 'explore'))
      return
    }
    if (listings.find((item) => item.id === id)?.userId === currentUser.id)
      return
    const next = saved.includes(id)
      ? saved.filter((item) => item !== id)
      : [...saved, id]
    setSaved(next)
    setSavedByUser((items) => ({ ...items, [currentUser.id]: next }))
    notify(
      saved.includes(id)
        ? 'Oferta a fost eliminată din salvate'
        : 'Oferta a fost salvată',
    )
  }
  const switchUser = (id: string) => {
    const user = users.find((item) => item.id === id) ?? null
    if (!user) return
    save('current-user', user.id)
    setCurrentUser(user)
    setOffer(read(`draft-${user.id}`, emptyOffer))
    setStep(1)
    setActiveProposal(null)
    setNewMessage('')
    go(view === 'login' ? returnTo : 'dashboard')
  }
  const logout = () => {
    save('current-user', '')
    setCurrentUser(null)
    setActiveProposal(null)
    setNewMessage('')
    setProposalOpen(false)
    go('home')
  }
  const publish = () => {
    if (
      !currentUser ||
      !offer.title.trim() ||
      !offer.description.trim() ||
      (!offer.wants.trim() && !offer.openToOffers) ||
      !offer.location.trim()
    )
      return notify('Completează toate câmpurile obligatorii')
    const listing: Listing = {
      ...offer,
      title: offer.title.trim(),
      description: offer.description.trim(),
      wants: offer.wants.trim() || 'Deschis la propuneri',
      location: offer.location.trim(),
      id: `listing-${crypto.randomUUID()}`,
      userId: currentUser.id,
      user: currentUser.name,
      handle: currentUser.handle,
      avatar: currentUser.avatar,
      accent: 'lime',
      offer: offer.title,
      createdAt: Date.now(),
    }
    setListings((items) => [listing, ...items])
    setOffer({
      title: '',
      category: 'Tehnologie',
      description: '',
      wants: '',
      location: '',
      remote: true,
      openToOffers: true,
    })
    setStep(1)
    notify('Oferta a fost publicată')
    openListing(listing)
  }
  const sendProposal = () => {
    if (!currentUser || !selected) return
    if (!offeredService.trim()) {
      setProposalError('Scrie ce poți oferi în schimb.')
      return
    }
    if (selected.userId === currentUser.id)
      return notify('Nu poți propune un schimb către tine')
    const proposal: Proposal = {
      id: `proposal-${crypto.randomUUID()}`,
      listingId: selected.id,
      proposerId: currentUser.id,
      ownerId: selected.userId,
      offeredService: offeredService.trim(),
      message: proposalMessage.trim(),
      status: 'pending',
      createdAt: Date.now(),
    }
    setProposals((items) => [proposal, ...items])
    setChat((items) => [
      {
        id: `message-${crypto.randomUUID()}`,
        proposalId: proposal.id,
        senderId: currentUser.id,
        text:
          proposalMessage.trim() ||
          `Bună! Îți propun ${offeredService.trim()} în schimb.`,
        createdAt: Date.now(),
      },
      ...items,
    ])
    setProposalOpen(false)
    setOfferedService('')
    setProposalMessage('')
    notify('Propunerea a fost trimisă')
    go('dashboard')
  }
  const updateProposal = (id: string, status: Proposal['status']) => {
    const proposal = proposals.find((item) => item.id === id)
    if (
      !currentUser ||
      !proposal ||
      !canTransition(proposal, currentUser.id, status)
    )
      return
    setProposals((items) =>
      items.map((item) =>
        item.id === id && canTransition(item, currentUser.id, status)
          ? { ...item, status }
          : item,
      ),
    )
    notify(
      {
        accepted: 'Propunerea a fost acceptată.',
        declined: 'Propunerea a fost refuzată.',
        cancelled: 'Propunerea a fost anulată.',
        completed: 'Schimbul a fost finalizat.',
        pending: '',
      }[status],
    )
  }
  const removeListing = (id: string) => {
    if (
      !currentUser ||
      !listings.some((item) => item.id === id && item.userId === currentUser.id)
    )
      return
    if (
      !window.confirm(
        'Ștergi această ofertă? Propunerile și mesajele existente se păstrează.',
      )
    )
      return
    setSavedByUser((items) =>
      Object.fromEntries(
        Object.entries(items).map(([user, ids]) => [
          user,
          ids.filter((item) => item !== id),
        ]),
      ),
    )
    setListings((items) => items.filter((item) => item.id !== id))
    notify('Oferta a fost ștearsă')
  }
  const resetDemo = () => {
    if (
      !window.confirm(
        'Resetezi datele demo? Ofertele publicate, propunerile, mesajele, salvările și ciornele din acest browser vor fi șterse.',
      )
    )
      return
    for (const key of [
      'listings',
      'proposals',
      'messages',
      'saved-by-user',
      'saved',
      ...users.map((user) => `draft-${user.id}`),
    ]) {
      try {
        localStorage.removeItem(`skillswap-${key}`)
      } catch {
        /* State can still be reset for this session. */
      }
    }
    setListings(seedListings)
    setProposals([])
    setChat([])
    setSavedByUser({})
    setSaved([])
    setOffer(emptyOffer)
    setStep(1)
    setActiveProposal(null)
    setNewMessage('')
    go('dashboard')
    notify('Datele demo au fost resetate.')
  }

  const navigationActive = (target: string) =>
    view === target || (view === 'detail' && target === 'explore')

  if (!ready)
    return (
      <main className="page-pad inner-page" aria-busy="true">
        Se încarcă SkillSwap…
      </main>
    )
  return (
    <div className="app-shell" id="home">
      <AnimatePresence>
      {toast && (
        <motion.div className="toast" role="status" key={toast} style={{ x: '-50%' }}
          initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: transition(reduce ? 0 : duration.exit) }}>
          <Check size={17} /> {toast}
        </motion.div>
      )}
      </AnimatePresence>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Sari la conținut
      </a>
      <header className="site-header">
        <a className="logo-button" href="#home">
          <Logo />
        </a>
        <nav className="desktop-nav" aria-label="Navigare principală">
          {[
            ['explore', 'Explorează'],
            ['how', 'Cum funcționează'],
            ['community', 'Comunitate'],
          ].map(([target, label]) => (
            <a
              key={target}
              href={`#${target}`}
              aria-current={
                navigationActive(target)
                  ? view === target ? 'page' : 'location'
                  : undefined
              }
            >
              {label}
              {navigationActive(target) && (
                <motion.span className="nav-indicator" layoutId="active-navigation" transition={transition(duration.card)} />
              )}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {currentUser ? (
            <div
              className="account-control"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setAccountOpen(false)
              }}
            >
              <button
                className="login-link"
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => setAccountOpen(!accountOpen)}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowDown') return
                  event.preventDefault()
                  setAccountOpen(true)
                  requestAnimationFrame(() => document.querySelector<HTMLAnchorElement>('#account-menu a')?.focus())
                }}
              >
                <UserRound size={15} /> {currentUser.name.split(' ')[0]}{' '}
                <ChevronDown size={13} />
              </button>
              <AnimatePresence>
              {accountOpen && (
                <MotionMenu
                  className="account-menu"
                  id="account-menu"
                  aria-label="Contul meu"
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setAccountOpen(false)
                      document
                        .querySelector<HTMLButtonElement>(
                          '.account-control>button',
                        )
                        ?.focus()
                    }
                  }}
                >
                  <a href="#dashboard">Contul meu</a>
                  <a href="#dashboard/my-listings">Ofertele mele</a>
                  <a href="#dashboard/exchanges">Schimburile mele</a>
                  <a href="#dashboard/saved-listings">Oferte salvate</a>
                  <a href="#messages">Mesaje</a>
                  <a
                    href={`#${loginRoute(view === 'login' ? returnTo : view === 'detail' && selected ? `detail/${selected.id}` : view, true)}`}
                  >
                    Schimbă profilul demo
                  </a>
                  <button onClick={logout}>Deconectare</button>
                </MotionMenu>
              )}
              </AnimatePresence>
            </div>
          ) : (
            <a className="login-link" href="#login">
              Conectare
            </a>
          )}
          <button
            className="button button-dark small"
            onClick={() => requireSession('offer')}
          >
            Publică o ofertă <Plus size={15} />
          </button>
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Închide meniul' : 'Deschide meniul'}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
        <AnimatePresence>
        {mobileOpen && (
          <MotionMenu
            className="mobile-nav"
            id="mobile-navigation"
            aria-label="Navigare mobilă"
          >
            {[
              ['home', 'Acasă'],
              ['explore', 'Explorează'],
              ['how', 'Cum funcționează'],
              ['community', 'Comunitate'],
              ...(currentUser
                ? [
                    ['dashboard', 'Contul meu'],
                    ['dashboard/my-listings', 'Ofertele mele'],
                    ['dashboard/exchanges', 'Schimburile mele'],
                    ['dashboard/saved-listings', 'Oferte salvate'],
                    ['messages', 'Mesaje'],
                    [
                      loginRoute(
                        view === 'login'
                          ? returnTo
                          : view === 'detail' && selected
                            ? `detail/${selected.id}`
                            : view,
                        true,
                      ),
                      'Schimbă profilul demo',
                    ],
                  ]
                : [['login', 'Conectare']]),
            ].map(([target, label]) => (
              <a
                key={target}
                href={`#${target}`}
                aria-current={
                  navigationActive(target)
                    ? view === target ? 'page' : 'location'
                    : undefined
                }
                onClick={() => setMobileOpen(false)}
              >
                {label}
                <ArrowRight size={16} />
              </a>
            ))}
            {currentUser && <button onClick={logout}>Deconectare</button>}
          </MotionMenu>
        )}
        </AnimatePresence>
      </header>
      <motion.div id="main-content" tabIndex={-1} initial={false} animate={routeAnimation}>
        {view === 'home' && (
          <main>
            <HeroEntrance className="hero homepage-hero page-pad">
              <div className="hero-copy">
                <h1 data-hero-part>
                  <span>Oferă ce știi.</span>{' '}
                  <em>Primește ce{' '}<br />ai nevoie.</em>
                </h1>
                <p data-hero-part>
                  Reparații, lecții, idei. Oferă o abilitate și găsește pe
                  cineva care te poate ajuta, fără bani.
                </p>
                <div className="hero-actions" data-hero-part>
                  <button
                    className="button button-blue"
                    onClick={() => go('explore')}
                  >
                    Explorează ofertele <ArrowRight size={18} />
                  </button>
                  <button
                    className="button button-plain"
                    onClick={() => requireSession('offer')}
                  >
                    Publică o ofertă <Plus size={17} />
                  </button>
                </div>
              </div>
              <ExchangeBoard listings={listings} />
            </HeroEntrance>
            <Reveal className="featured homepage-featured page-pad">
              <div className="section-heading">
                <div>
                  <h2>Ce poți găsi aici</h2>
                </div>
                <a className="text-action" href="#explore">
                  Vezi toate ofertele <ArrowUpRight size={18} />
                </a>
              </div>
              <OffersCarousel
                listings={listings}
                renderCard={(listing, duplicate) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    visualDuplicate={duplicate}
                    isOwner={currentUser?.id === listing.userId}
                    saved={saved.includes(listing.id)}
                    onSave={() => toggleSaved(listing.id)}
                    onSelect={() => openListing(listing)}
                  />
                )}
              />
            </Reveal>
            <HomeHowItWorks listings={listings} />
            <MemberSpotlight listings={listings} />
          </main>
        )}

        {view === 'explore' && (
          <main className="page-pad inner-page explore-page">
            <div className="explore-intro">
              <div>
                <div className="overline">
                  <span className="overline-line" /> DESCOPERĂ OFERTE
                </div>
                <h1>Explorează ofertele</h1>
              </div>
              <p>
                Descoperă servicii oferite de alți oameni și propune un schimb.
              </p>
            </div>
            <div className="explore-layout">
              <aside
                className="filter-sidebar"
                aria-label="Categorii de abilități"
              >
                <span className="micro-label">Explorează după categorie</span>
                {categories.map((item) => (
                  <button
                    key={item}
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                    className={category === item ? 'selected' : ''}
                  >
                    <span className="category-name">{item}</span>
                    <span className="category-count">
                      {item === categories[0]
                        ? listings.length
                        : listings.filter(
                            (listing) => listing.category === item,
                          ).length}
                    </span>
                  </button>
                ))}
                <div className="sidebar-note">
                  <Sparkles size={17} />
                  <b>Ai ceva de oferit?</b>
                  <p>Împărtășește un lucru pe care îl știi bine.</p>
                  <button onClick={() => requireSession('offer')}>
                    Oferă o abilitate <ArrowRight size={14} />
                  </button>
                </div>
              </aside>
              <div className="results">
                <div className="explore-toolbar">
                  <div className="search-box">
                    <Search size={19} aria-hidden="true" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Caută servicii, abilități sau persoane..."
                      aria-label="Caută oferte"
                    />
                  </div>
                  <label className="mobile-category">
                    <span className="sr-only">Categorie</span>
                    <select
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    >
                      {categories.map((item) => (
                        <option key={item} value={item}>
                          {item} (
                          {item === categories[0]
                            ? listings.length
                            : listings.filter(
                                (listing) => listing.category === item,
                              ).length}
                          )
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} aria-hidden="true" />
                  </label>
                </div>
                <div className="results-meta">
                  <p className="results-count" role="status">
                    <b>{filtered.length}</b>{' '}
                    {filtered.length === 1
                      ? 'ofertă disponibilă'
                      : 'oferte disponibile'}
                  </p>
                  <label className="sort-control">
                    <span className="sr-only">Sortează ofertele</span>
                    <select
                      value={sortOrder}
                      onChange={(event) => setSortOrder(event.target.value)}
                    >
                      <option value="newest">Cele mai recente</option>
                      <option value="oldest">Cele mai vechi</option>
                      <option value="title">Titlu: A–Z</option>
                    </select>
                    <ChevronDown size={15} aria-hidden="true" />
                  </label>
                </div>
                {filtered.length ? (
                  <div className="listing-grid explore-grid">
                    {filtered.map((listing) => (
                      <ListingCard
                        key={listing.id}
                        listing={listing}
                        isOwner={currentUser?.id === listing.userId}
                        saved={saved.includes(listing.id)}
                        onSave={() => toggleSaved(listing.id)}
                        onSelect={() => openListing(listing)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <Search size={28} />
                    <h2>Nu am găsit oferte.</h2>
                    <p>Încearcă alte cuvinte sau alege o altă categorie.</p>
                    <button
                      className="button button-blue"
                      onClick={() => {
                        setQuery('')
                        setCategory(categories[0])
                      }}
                    >
                      Resetează filtrele
                    </button>
                  </div>
                )}
              </div>
            </div>
          </main>
        )}
        {view === 'detail' && selected && (
          <Detail
            listing={selected}
            currentUser={currentUser}
            saved={saved.includes(selected.id)}
            onSave={() => toggleSaved(selected.id)}
            onPropose={() => {
              if (currentUser?.id === selected.userId) go('dashboard/received')
              else if (currentUser) setProposalOpen(true)
              else {
                go(loginRoute(`detail/${selected.id}`))
              }
            }}
          />
        )}
        {view === 'detail' && !selected && (
          <main className="page-pad inner-page empty-state">
            <h1>Oferta nu mai este disponibilă.</h1>
            <a className="button button-blue" href="#explore">
              Explorează ofertele
            </a>
          </main>
        )}
        {view === 'offer' && (
          <OfferPage
            step={step}
            setStep={setStep}
            offer={offer}
            setOffer={setOffer}
            publish={publish}
            currentUser={currentUser}
          />
        )}
        {view === 'login' && (
          <Login
            onSwitch={switchUser}
            currentUser={currentUser}
            destination={returnTo}
          />
        )}
        {view === 'dashboard' && (
          <Dashboard
            currentUser={currentUser}
            listings={listings}
            proposals={proposals}
            saved={saved}
            chat={chat}
            onReset={resetDemo}
            onSave={toggleSaved}
            onSwitch={switchUser}
            onOpen={(proposal) => {
              setActiveProposal(proposal.id)
              go('messages')
            }}
            onStatus={updateProposal}
            onDelete={removeListing}
            onOpenListing={(listing) => {
              openListing(listing)
            }}
          />
        )}
        {view === 'messages' && currentUser && (
          <Messages
            listings={listings}
            currentUser={currentUser}
            proposals={proposals}
            chat={chat}
            activeProposal={activeProposal}
            setActiveProposal={setActiveProposal}
            newMessage={newMessage}
            setNewMessage={setNewMessage}
            onSend={() => {
              const target =
                proposals.find(
                  (p) =>
                    p.id === activeProposal &&
                    (p.ownerId === currentUser.id ||
                      p.proposerId === currentUser.id),
                ) ??
                proposals.find(
                  (p) =>
                    p.ownerId === currentUser.id ||
                    p.proposerId === currentUser.id,
                )
              if (!newMessage.trim() || !target) return
              setChat((items) => [
                ...items,
                {
                  id: `message-${crypto.randomUUID()}`,
                  proposalId: target.id,
                  senderId: currentUser.id,
                  text: newMessage.trim(),
                  createdAt: Date.now(),
                },
              ])
              setNewMessage('')
            }}
          />
        )}
        {view === 'how' && (
          <main className="how-page">
            <HowSection standalone onExplore={() => go('explore')} />
          </main>
        )}
        {view === 'community' && <CommunityPage listings={listings} />}
        <AnimatePresence>
        {selected && proposalOpen && (
          <ProposalDialog onDismiss={() => setProposalOpen(false)}>
            <div className="proposal-modal">
              <button
                className="modal-close"
                onClick={() => setProposalOpen(false)}
                aria-label="Închide"
              >
                <X />
              </button>
              <span className="eyebrow">PROPUNE UN SCHIMB</span>
              <h2 id="proposal-title">Propune un schimb</h2>
              <p className="proposal-context">
                Pentru oferta „{selected.title}” a lui {selected.user}.
              </p>
              <label>
                Ce poți oferi în schimb?
                <textarea
                  value={offeredService}
                  onChange={(e) => {
                    setOfferedService(e.target.value)
                    setProposalError('')
                  }}
                  aria-invalid={!!proposalError}
                  aria-describedby={
                    proposalError ? 'proposal-error' : undefined
                  }
                  maxLength={1000}
                  autoFocus
                  rows={3}
                  placeholder="Ex.: Îți ofer lecții de chitară..."
                />
              </label>
              <label>
                Mesaj personal (opțional){' '}
                <textarea
                  value={proposalMessage}
                  onChange={(e) => setProposalMessage(e.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Spune-i de ce vi s-ar potrivi schimbul..."
                />
              </label>
              <p className="form-error" id="proposal-error" role="alert">
                {proposalError}
              </p>
              <button
                className="button button-blue full"
                onClick={sendProposal}
              >
                Trimite propunerea <Send size={16} />
              </button>
            </div>
          </ProposalDialog>
        )}
        </AnimatePresence>
      </motion.div>
      <Footer
        currentUser={currentUser}
        onOffer={() => requireSession('offer')}
      />
    </div>
  )
}

function Detail({
  listing,
  currentUser,
  saved,
  onSave,
  onPropose,
}: {
  listing: Listing
  currentUser: User | null
  saved: boolean
  onSave: () => void
  onPropose: () => void
}) {
  const isOwner = currentUser?.id === listing.userId
  return (
    <main className="page-pad inner-page listing-detail">
      <a className="back-home detail-back" href="#explore">
        <ChevronLeft size={17} aria-hidden="true" /> Înapoi la oferte
      </a>
      <article className="detail-page listing-detail-layout">
        <header className={`detail-banner card-${listing.accent}`}>
          <span className="eyebrow">{listing.category}</span>
          <h1>{listing.title}</h1>
          <div className="detail-user">
            <Avatar src={listing.avatar} name={listing.user} size="md" />
            <div>
              <b>{listing.user}</b>
              {listing.handle && <span>{listing.handle}</span>}
            </div>
          </div>
        </header>
        <aside className="exchange-panel" aria-labelledby="exchange-heading">
          <span className="eyebrow">ABILITĂȚI, FĂRĂ BANI</span>
          <h2 id="exchange-heading">
            {isOwner ? 'Gestionează oferta' : 'Ce poți oferi în schimb?'}
          </h2>
          <div className="exchange-summary">
            <span className="micro-label">Abilitatea căutată în schimb</span>
            <p>{listing.wants}</p>
          </div>
          <p className="exchange-note">
            {isOwner
              ? 'Urmărește propunerile primite și discută cu cei interesați de oferta ta.'
              : listing.openToOffers
                ? 'Ai și altceva de oferit? Poți propune o altă abilitate și discuta detaliile împreună.'
                : 'Spune ce poți oferi și stabiliți împreună detaliile schimbului.'}
          </p>
          <button className="button button-blue full" onClick={onPropose}>
            {isOwner ? 'Vezi propunerile' : 'Propune un schimb'}{' '}
            <Send size={16} aria-hidden="true" />
          </button>
          {!currentUser && (
            <p className="exchange-session-note">
              Vei alege un profil demo pentru a continua.
            </p>
          )}
          {!isOwner && (
            <button
              className={`detail-save ${saved ? 'saved' : ''}`}
              onClick={onSave}
              aria-pressed={saved}
            >
              <motion.span
                key={String(saved)}
                initial={{ opacity: 0.45 }}
                animate={{ opacity: 1 }}
                transition={transition(duration.feedback)}
              >
                <Bookmark
                  size={17}
                  fill={saved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </motion.span>
              {saved ? 'Elimină din salvate' : 'Salvează oferta'}
            </button>
          )}
        </aside>
        <div className="detail-body">
          <section aria-labelledby="description-heading">
            <h2 id="description-heading">Despre ofertă</h2>
            <p className="detail-description">{listing.description}</p>
          </section>
          <div className="detail-exchange">
            <div>
              <span className="micro-label">Oferă</span>
              <strong>{listing.offer}</strong>
            </div>
            <ArrowRight size={22} aria-hidden="true" />
            <div>
              <span className="micro-label">Caută în schimb</span>
              <strong>{listing.wants}</strong>
            </div>
          </div>
          <dl className="detail-meta">
            <div>
              <dt>
                <MapPin size={16} aria-hidden="true" /> Locație
              </dt>
              <dd>{listing.location}</dd>
            </div>
            <div>
              <dt>Formatul serviciului</dt>
              <dd>
                {listing.remote ? 'La distanță și în persoană' : 'În persoană'}
              </dd>
            </div>
          </dl>
        </div>
      </article>
    </main>
  )
}

function OfferPage({
  step,
  setStep,
  offer,
  setOffer,
  publish,
  currentUser,
}: {
  step: number
  setStep: (n: number) => void
  offer: OfferDraft
  setOffer: (v: OfferDraft) => void
  publish: () => void
  currentUser: User | null
}) {
  const [error, setError] = useState('')
  const reduce = useReducedMotion()
  const update = (key: keyof OfferDraft, value: string | boolean) => {
    setError('')
    setOffer({ ...offer, [key]: value })
  }
  const advance = () => {
    const message =
      step === 1 && (!offer.title.trim() || !offer.description.trim())
        ? 'Completează titlul și descrierea ofertei.'
        : step === 2 && !offer.wants.trim() && !offer.openToOffers
          ? 'Spune ce ai vrea să primești în schimb.'
          : step === 3 && !offer.location.trim()
            ? 'Completează orașul sau zona în care ești disponibil.'
            : ''
    setError(message)
    if (!message) setStep(step + 1)
  }
  if (!currentUser)
    return (
      <main className="auth-inner inner-page">
        <h2>Conectează-te pentru a publica</h2>
        <p>Folosește unul dintre conturile demo pentru a continua.</p>
      </main>
    )
  return (
    <main className="page-pad inner-page offer-page">
      <div className="offer-header">
        <div>
          <div className="overline">
            <span className="overline-line" /> PUBLICĂ O OFERTĂ
          </div>
          <h1>Publică o ofertă</h1>
        </div>
        <p>
          Pasul {step} din 4. Completează oferta, apoi verifică previzualizarea.
        </p>
      </div>
      <div className="stepper">
        {['Ce oferi', 'Ce cauți în schimb', 'Detalii', 'Previzualizare'].map(
          (item, index) => (
            <div
              key={item}
              aria-current={step === index + 1 ? 'step' : undefined}
              className={
                step === index + 1 ? 'current' : step > index + 1 ? 'done' : ''
              }
            >
              <span>
                {step > index + 1 ? <Check size={14} /> : `0${index + 1}`}
              </span>
              {item}
            </div>
          ),
        )}
      </div>
      <div className="offer-form">
        <motion.div className="form-card" key={step}
          initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={transition(duration.page)}>
          {step === 1 && (
            <>
              <span className="eyebrow">PASUL UNU / PATRU</span>
              <h2>
                Ce știi să faci <em>foarte bine?</em>
              </h2>
              <label>
                Titlul ofertei
                <input
                  maxLength={100}
                  value={offer.title}
                  aria-invalid={!!error && !offer.title.trim()}
                  aria-describedby={error ? 'offer-error' : undefined}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="Ex.: Repar biciclete"
                />
              </label>
              <label>
                Categorie
                <select
                  value={offer.category}
                  onChange={(e) => update('category', e.target.value)}
                >
                  {categories.slice(1).map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label>
                Descriere
                <textarea
                  maxLength={3000}
                  value={offer.description}
                  aria-invalid={!!error && !offer.description.trim()}
                  aria-describedby={error ? 'offer-error' : undefined}
                  onChange={(e) => update('description', e.target.value)}
                  rows={5}
                  placeholder="Descrie oferta ta pe scurt..."
                />
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <span className="eyebrow">PASUL DOI / PATRU</span>
              <h2>
                Ce ai vrea să <em>primești în schimb?</em>
              </h2>
              <label>
                Ce cauți în schimb {offer.openToOffers && '(opțional)'}
                <input
                  maxLength={200}
                  value={offer.wants}
                  aria-invalid={!!error && !offer.wants.trim() && !offer.openToOffers}
                  aria-describedby={error ? 'offer-error' : undefined}
                  onChange={(e) => update('wants', e.target.value)}
                  placeholder="Ex.: Lecții de chitară"
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={offer.openToOffers}
                  onChange={(e) => update('openToOffers', e.target.checked)}
                />{' '}
                Sunt deschis și la alte propuneri.
              </label>
              <p className="form-hint">
                Poți lăsa câmpul liber dacă vrei să primești idei de schimb.
              </p>
            </>
          )}
          {step === 3 && (
            <>
              <span className="eyebrow">PASUL TREI / PATRU</span>
              <h2>
                Unde poți oferi <em>acest serviciu?</em>
              </h2>
              <label>
                Locație
                <input
                  maxLength={100}
                  value={offer.location}
                  aria-invalid={!!error && !offer.location.trim()}
                  aria-describedby={error ? 'offer-error' : undefined}
                  onChange={(e) => update('location', e.target.value)}
                  placeholder="Oraș sau zonă"
                />
              </label>
              <label>
                Disponibilitate
                <select
                  value={offer.remote ? 'remote' : 'in-person'}
                  onChange={(e) =>
                    update('remote', e.target.value === 'remote')
                  }
                >
                  <option value="remote">La distanță și în persoană</option>
                  <option value="in-person">Doar în persoană</option>
                </select>
              </label>
            </>
          )}
          {step === 4 && (
            <>
              <span className="eyebrow">PREVIZUALIZARE</span>
              <h2>Verifică oferta</h2>
              <div className="preview-card">
                <span className="eyebrow">{offer.category}</span>
                <h3>{offer.title}</h3>
                <p>{offer.description}</p>
                <div className="exchange-row">
                  <strong>{offer.title}</strong>
                  <ArrowRight size={18} />
                  <strong>{offer.wants || 'Deschis la propuneri'}</strong>
                </div>
                <small>
                  {offer.location} ·{' '}
                  {offer.remote ? 'La distanță și în persoană' : 'În persoană'}
                  {offer.openToOffers ? ' · Deschis la alte propuneri' : ''}
                </small>
              </div>
            </>
          )}
        </motion.div>
        <div className="form-actions">
          <p className="form-error" id="offer-error" role="alert" aria-atomic="true">
            {error}
          </p>
          {step > 1 && (
            <button
              className="button button-plain"
              onClick={() => { setError(''); setStep(step - 1) }}
            >
              Înapoi
            </button>
          )}
          {step < 4 ? (
            <button className="button button-blue" onClick={advance}>
              Continuă <ArrowRight size={17} />
            </button>
          ) : (
            <button className="button button-lime" onClick={publish}>
              Publică oferta <Check size={17} />
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

function Login({
  onSwitch,
  currentUser,
  destination,
}: {
  onSwitch: (id: string) => void
  currentUser: User | null
  destination: string
}) {
  return (
    <main className="demo-login-page page-pad">
      <a className="back-home demo-login-back" href="#explore">
        <ChevronLeft size={17} /> Înapoi la oferte
      </a>
      <div className="demo-login-layout">
        <div className="demo-login-copy">
          <div className="overline">
            <span className="overline-line" />{' '}
            {currentUser
              ? 'SCHIMBĂ PROFILUL DEMO'
              : 'BINE AI VENIT PE SKILLSWAP'}
          </div>
          <h1>Alege un profil demo</h1>
          <p>
            Alege un profil pentru a testa funcționalitățile SkillSwap. Nu ai
            nevoie de parolă.
          </p>
          {destination === 'offer' && (
            <p className="demo-login-context">
              Selectează un cont pentru a publica o ofertă.
            </p>
          )}
          {currentUser && (
            <p className="demo-login-context">
              Ești conectat ca <strong>{currentUser.name}</strong>. Alege
              profilul cu care vrei să continui.
            </p>
          )}
        </div>
        <section className="demo-profile-panel" aria-label="Alege un cont demo">
          <div className="demo-profile-heading">
            <span className="eyebrow">TREI OAMENI, ABILITĂȚI DIFERITE</span>
            <span aria-hidden="true">⇄</span>
          </div>
          <div className="demo-profile-list">
            {users.map((user) => (
              <button
                className="demo-user"
                key={user.id}
                onClick={() => onSwitch(user.id)}
                aria-label={`Continuă ca ${user.name}`}
              >
                <Avatar src={user.avatar} name={user.name} size="md" />
                <span>
                  <b>{user.name}</b>
                  <small>
                    {
                      seedListings.find((listing) => listing.userId === user.id)
                        ?.offer
                    }
                  </small>
                  {currentUser?.id === user.id && (
                    <small className="demo-active-profile">Profil activ</small>
                  )}
                </span>
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="demo-storage-note">
            Mod demonstrativ. Datele sunt salvate doar în acest browser.
          </p>
        </section>
      </div>
    </main>
  )
}

function Dashboard({
  currentUser,
  listings,
  proposals,
  saved,
  chat,
  onSave,
  onSwitch,
  onOpen,
  onStatus,
  onDelete,
  onOpenListing,
  onReset,
}: {
  currentUser: User | null
  listings: Listing[]
  proposals: Proposal[]
  saved: string[]
  chat: ChatMessage[]
  onSave: (id: string) => void
  onSwitch: (id: string) => void
  onOpen: (p: Proposal) => void
  onStatus: (id: string, status: Proposal['status']) => void
  onDelete: (id: string) => void
  onOpenListing: (l: Listing) => void
  onReset: () => void
}) {
  if (!currentUser) return null
  const own = listings.filter((l) => l.userId === currentUser.id)
  const mine = proposals.filter(
    (p) => p.ownerId === currentUser.id || p.proposerId === currentUser.id,
  )
  const received = mine.filter(
    (p) => p.ownerId === currentUser.id && p.status !== 'accepted',
  )
  const sent = mine.filter(
    (p) => p.proposerId === currentUser.id && p.status !== 'accepted',
  )
  const active = mine.filter((p) => p.status === 'accepted')
  const proposalRows = (items: Proposal[], empty: string) =>
    items.length ? (
      items.map((proposal) => (
        <ProposalRow
          key={proposal.id}
          proposal={proposal}
          listings={listings}
          onOpen={onOpen}
          onStatus={onStatus}
          owner={proposal.ownerId === currentUser.id}
        />
      ))
    ) : (
      <p className="account-empty">{empty}</p>
    )
  return (
    <main className="page-pad inner-page dashboard">
      <div className="dashboard-head">
        <div>
          <div className="overline">
            <span className="overline-line" /> CONTUL MEU · PROFIL DEMO
          </div>
          <h1>
            Bună, <em>{currentUser.name.split(' ')[0]}.</em>
          </h1>
          <p className="muted">
            {currentUser.handle} · {currentUser.location}
          </p>
          <p className="profile-bio">{currentUser.bio}</p>
        </div>
        <label className="profile-switch">
          Profil demo
          <select
            aria-label="Profil demo"
            value={currentUser.id}
            onChange={(e) => onSwitch(e.target.value)}
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <nav className="account-tabs" aria-label="Secțiunile contului">
        <a href="#dashboard/my-listings">Ofertele mele</a>
        <a href="#dashboard/received">Primite</a>
        <a href="#dashboard/sent">Trimise</a>
        <a href="#dashboard/active">Schimburi active</a>
        <a href="#dashboard/saved-listings">Salvate</a>
        <a href="#messages">Mesaje</a>
      </nav>
      <div id="exchanges">
        <section id="received" className="dashboard-section">
          <h2>Propuneri primite</h2>
          {proposalRows(
            received,
            'Nu ai propuneri primite. Ceilalți membri îți pot propune un schimb din ofertele tale.',
          )}
        </section>
        <section id="sent" className="dashboard-section">
          <h2>Propuneri trimise</h2>
          {proposalRows(
            sent,
            'Nu ai trimis încă propuneri. Deschide o ofertă din Explorează pentru a începe.',
          )}
        </section>
        <section id="active" className="dashboard-section">
          <h2>Schimburi active</h2>
          {proposalRows(
            active,
            'Schimburile acceptate vor apărea aici. Stabiliți detaliile în conversație.',
          )}
        </section>
      </div>
      <section id="my-listings" className="dashboard-section">
        <div className="section-heading">
          <h2>Ofertele mele</h2>
          <a className="button button-dark small" href="#offer">
            <Plus size={16} /> Ofertă nouă
          </a>
        </div>
        {own.length ? (
          <div className="listing-grid account-offers">
            {own.map((listing) => (
              <div key={listing.id}>
                <ListingCard
                  listing={listing}
                  isOwner
                  saved={false}
                  onSave={() => {}}
                  onSelect={() => onOpenListing(listing)}
                />
                <button
                  className="text-action delete-action"
                  onClick={() => onDelete(listing.id)}
                >
                  Șterge oferta
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="account-empty">
            Nu ai publicat încă nicio ofertă. Folosește „Ofertă nouă” pentru a
            începe.
          </p>
        )}
      </section>
      <section id="saved-listings" className="dashboard-section">
        <h2>Oferte salvate</h2>
        <div className="saved-list">
          {!listings.some(
            (l) => saved.includes(l.id) && l.userId !== currentUser.id,
          ) && (
            <p className="account-empty">
              Salvează ofertele care te interesează folosind semnul de carte.
            </p>
          )}
          {listings
            .filter((l) => saved.includes(l.id) && l.userId !== currentUser.id)
            .map((listing) => (
              <div key={listing.id}>
                <button onClick={() => onOpenListing(listing)}>
                  <Bookmark size={15} /> {listing.title}
                </button>
                <button
                  className="text-action"
                  onClick={() => onSave(listing.id)}
                >
                  Elimină din salvate
                </button>
              </div>
            ))}
        </div>
      </section>
      <div className="demo-tools">
        <p>
          Datele demo sunt păstrate doar în acest browser.{' '}
          {
            chat.filter((message) =>
              mine.some((proposal) => proposal.id === message.proposalId),
            ).length
          }{' '}
          mesaje în conversațiile tale.
        </p>
        <button className="text-action" onClick={onReset}>
          Resetează datele demo
        </button>
      </div>
    </main>
  )
}
function ProposalRow({
  proposal,
  listings,
  onOpen,
  onStatus,
  owner,
}: {
  proposal: Proposal
  listings: Listing[]
  onOpen: (p: Proposal) => void
  onStatus: (id: string, status: Proposal['status']) => void
  owner: boolean
}) {
  const listing = listings.find((l) => l.id === proposal.listingId)
  const person = users.find(
    (u) => u.id === (owner ? proposal.proposerId : proposal.ownerId),
  )
  return (
    <article className="proposal-row">
      <Avatar
        src={person?.avatar ?? users[0].avatar}
        name={person?.name ?? 'Utilizator'}
        size="sm"
      />
      <div>
        <b>{person?.name}</b>
        <p>
          <strong>{proposal.offeredService}</strong> în schimbul ofertei{' '}
          {listing ? (
            <a className="proposal-listing-link" href={`#detail/${listing.id}`}>
              „{listing.title}”
            </a>
          ) : (
            'șterse'
          )}
          .
        </p>
        <motion.small key={proposal.status} className={`status status-${proposal.status}`}
          initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={transition(duration.feedback)}>
          {proposalLabel(proposal.status)}
        </motion.small>
      </div>
      <div className="proposal-actions">
        {proposal.status === 'pending' &&
          (owner ? (
            <>
              <button
                className="accept-action"
                onClick={() => onStatus(proposal.id, 'accepted')}
              >
                Acceptă
              </button>
              <button onClick={() => onStatus(proposal.id, 'declined')}>
                Refuză
              </button>
            </>
          ) : (
            <button onClick={() => onStatus(proposal.id, 'cancelled')}>
              Anulează propunerea
            </button>
          ))}
        {proposal.status === 'accepted' && (
          <button onClick={() => onStatus(proposal.id, 'completed')}>
            Marchează ca finalizat
          </button>
        )}
        <button onClick={() => onOpen(proposal)}>
          <MessageCircle size={15} /> Vezi conversația
        </button>
      </div>
    </article>
  )
}

function Messages({
  listings,
  currentUser,
  proposals,
  chat,
  activeProposal,
  setActiveProposal,
  newMessage,
  setNewMessage,
  onSend,
}: {
  listings: Listing[]
  currentUser: User
  proposals: Proposal[]
  chat: ChatMessage[]
  activeProposal: string | null
  setActiveProposal: (id: string) => void
  newMessage: string
  setNewMessage: (v: string) => void
  onSend: () => void
}) {
  const mine = proposals.filter(
    (p) => p.proposerId === currentUser.id || p.ownerId === currentUser.id,
  )
  const active = mine.find((p) => p.id === activeProposal) ?? mine[0]
  const related = chat
    .filter((m) => m.proposalId === active?.id)
    .sort((a, b) => a.createdAt - b.createdAt)
  const messageEnd = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  // Historical messages stay still when opening or switching a conversation.
  const seenMessages = useRef(new Set(chat.map((message) => message.id)))
  const previousConversation = useRef(active?.id)
  const switchingConversation = previousConversation.current !== active?.id
  useEffect(() => {
    const body = messageEnd.current?.parentElement
    if (body) body.scrollTop = body.scrollHeight
    previousConversation.current = active?.id
    chat.forEach((message) => seenMessages.current.add(message.id))
  }, [active?.id, related.length, chat])
  return (
    <main className="page-pad inner-page messages-page">
      <div className="overline">
        <span className="overline-line" /> MESAJE
      </div>
      <h1>Mesajele tale</h1>
      <div className="messages-layout">
        <aside>
          {mine.map((proposal) => {
            const other = users.find(
              (u) =>
                u.id ===
                (proposal.proposerId === currentUser.id
                  ? proposal.ownerId
                  : proposal.proposerId),
            )
            return (
              <button
                key={proposal.id}
                className={proposal.id === active?.id ? 'selected' : ''}
                onClick={() => {
                  setActiveProposal(proposal.id)
                  setNewMessage('')
                }}
              >
                <Avatar
                  src={other?.avatar ?? users[0].avatar}
                  name={other?.name ?? 'Utilizator'}
                  size="sm"
                />
                <span>
                  <b>{other?.name}</b>
                  <small className="conversation-preview">
                    {proposal.offeredService}
                  </small>
                  <small>{proposalLabel(proposal.status)}</small>
                </span>
              </button>
            )
          })}
        </aside>
        <section className="conversation">
          {active ? (
            <>
              <div className="conversation-head">
                <b>
                  {
                    users.find(
                      (u) =>
                        u.id ===
                        (active.proposerId === currentUser.id
                          ? active.ownerId
                          : active.proposerId),
                    )?.name
                  }
                </b>
                <small>
                  Oferit: {active.offeredService} ·{' '}
                  {proposalLabel(active.status)}
                </small>
                <small>
                  Pentru:{' '}
                  {listings.find((listing) => listing.id === active.listingId)
                    ?.title ?? 'Ofertă ștearsă'}
                </small>
                <a className="text-action" href={`#detail/${active.listingId}`}>
                  Vezi oferta <ArrowUpRight size={15} />
                </a>
              </div>
              <div
                className="conversation-body"
                role="log"
                aria-label="Mesajele conversației"
              >
                {related.map((message) => (
                  <motion.div
                    key={message.id}
                    className={`chat-message ${message.senderId === currentUser.id ? 'mine' : ''}`}
                    initial={reduce || switchingConversation || seenMessages.current.has(message.id) ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={transition(duration.card)}
                  >
                    {message.text}
                  </motion.div>
                ))}
                <div ref={messageEnd} />
              </div>
              <div className="conversation-compose">
                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing)
                      onSend()
                  }}
                  maxLength={2000}
                  aria-label="Mesajul tău"
                  placeholder="Scrie un mesaj..."
                />
                <button
                  className="button button-blue"
                  disabled={!newMessage.trim()}
                  onClick={onSend}
                  aria-label="Trimite mesajul"
                >
                  <Send size={16} />
                </button>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h2>Nu ai încă o conversație.</h2>
              <p>
                Propune un schimb din pagina unei oferte pentru a începe
                discuția.
              </p>
              <a className="button button-blue" href="#explore">
                Explorează ofertele
              </a>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

function HowSection({
  onExplore,
  standalone = false,
}: {
  onExplore: () => void
  standalone?: boolean
}) {
  const Heading = standalone ? 'h1' : 'h2'
  return (
    <Reveal className="how-section page-pad">
      <div className="section-heading">
        <div>
          <div className="overline">
            <span className="overline-line" /> CUM FUNCȚIONEAZĂ
          </div>
          <Heading>De la ofertă la schimb</Heading>
        </div>
        <p>
          Voi decideți ce oferiți și când vă ajutați. Fără bani sau credite.
        </p>
      </div>
      <ol className="steps">
        <li className="step">
          <span className="step-number">01</span>
          <h3>Publică ce poți oferi.</h3>
          <p>
            Descrie serviciul și ce cauți în schimb. Poți fi deschis și la alte
            propuneri.
          </p>
          <div className="step-example">
            <Avatar src={users[0].avatar} name="Milo" size="sm" />
            <span>Milo oferă reparații de biciclete.</span>
          </div>
        </li>
        <li className="step">
          <span className="step-number">02</span>
          <h3>Găsește un serviciu de care ai nevoie.</h3>
          <p>
            Caută printre oferte și citește ce își dorește celălalt în schimb.
          </p>
          <div className="step-example">
            <Avatar src={users[1].avatar} name="Jules" size="sm" />
            <span>Jules găsește oferta lui Milo.</span>
          </div>
        </li>
        <li className="step">
          <span className="step-number">03</span>
          <h3>Propune un schimb și stabiliți detaliile.</h3>
          <p>
            Jules propune lecții de chitară. Milo poate accepta sau refuza. După
            acceptare, discută în mesaje și stabiliți locul și ora.
          </p>
          <a className="text-action" href="#detail/bike-repair">
            Vezi oferta din exemplu <ArrowUpRight size={16} />
          </a>
        </li>
      </ol>
      <button className="button button-dark" onClick={onExplore}>
        Explorează ofertele <ArrowRight size={17} />
      </button>
    </Reveal>
  )
}
function Footer({
  currentUser,
  onOffer,
}: {
  currentUser: User | null
  onOffer: () => void
}) {
  return (
    <footer className="footer page-pad">
      <div className="footer-top">
        <a className="logo-button" href="#home">
          <Logo />
        </a>
        <p>
          Lucruri utile, schimbate
          <br />
          între oameni.
        </p>
        <div className="footer-links">
          <div>
            <span className="micro-label">Explorează</span>
            <a href="#explore">Toate abilitățile</a>
            <a href="#community">Comunitate</a>
            <a href="#how">Cum funcționează</a>
          </div>
          <div>
            <span className="micro-label">Contul meu</span>
            <button onClick={onOffer}>Oferă o abilitate</button>
            <a href={currentUser ? '#dashboard' : '#login'}>
              {currentUser ? 'Contul meu' : 'Conectare demo'}
            </a>
            {currentUser && (
              <>
                <a href="#dashboard/saved-listings">Oferte salvate</a>
                <a href="#messages">Mesaje</a>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 SkillSwap</span>
        <span>Proiect universitar · Frontend demo</span>
      </div>
    </footer>
  )
}
