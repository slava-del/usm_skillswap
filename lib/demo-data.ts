export type User = {
  id: string
  name: string
  handle: string
  email: string
  avatar: string
  bio: string
  location: string
}
export type Listing = {
  id: string
  userId: string
  title: string
  category: string
  description: string
  offer: string
  wants: string
  openToOffers: boolean
  location: string
  remote: boolean
  avatar: string
  user: string
  handle: string
  accent: string
  createdAt: number
}
export type Proposal = {
  id: string
  listingId: string
  proposerId: string
  ownerId: string
  offeredService: string
  message: string
  status: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled'
  createdAt: number
}
export type ChatMessage = {
  id: string
  proposalId: string
  senderId: string
  text: string
  createdAt: number
}

export const users: User[] = [
  {
    id: 'milo',
    name: 'Milo Chen',
    handle: '@milomakes',
    email: 'milo@demo.skillswap',
    avatar: '/profiles/milo.jpg',
    bio: 'Îmi place să repar lucruri și să-i ajut pe ceilalți să capete încredere.',
    location: 'Portland, OR',
  },
  {
    id: 'jules',
    name: 'Jules Marín',
    handle: '@julesonkeys',
    email: 'jules@demo.skillswap',
    avatar: '/profiles/jules.jpg',
    bio: 'Muzician curios, mereu pregătit să transform o melodie într-o lecție.',
    location: 'Austin, TX',
  },
  {
    id: 'nadia',
    name: 'Nadia Okafor',
    handle: '@nadiaforms',
    email: 'nadia@demo.skillswap',
    avatar: '/profiles/nadia.jpg',
    bio: 'Designer de brand pentru proiecte mici și idei mari.',
    location: 'Brooklyn, NY',
  },
]

export const seedListings: Listing[] = [
  {
    id: 'bike-repair',
    userId: 'milo',
    title: 'Reparații de biciclete pentru începători',
    category: 'Casă și reparații',
    user: 'Milo Chen',
    handle: '@milomakes',
    location: 'Portland, OR',
    avatar: users[0].avatar,
    accent: 'lime',
    offer: 'Reglaje și reparații de biciclete',
    wants: 'Lecții de chitară',
    description:
      'Te ajut cu reglaje, frâne și probleme obișnuite, explicând fiecare pas.',
    remote: false,
    openToOffers: true,
    createdAt: 6,
  },
  {
    id: 'brand-identity',
    userId: 'nadia',
    title: 'O identitate de brand care prinde viață',
    category: 'Design și creativitate',
    user: 'Nadia Okafor',
    handle: '@nadiaforms',
    location: 'Brooklyn, NY',
    avatar: users[2].avatar,
    accent: 'coral',
    offer: 'Logo și direcție vizuală',
    wants: 'Fotografie de portret',
    description: 'Creez logo-uri și identități vizuale pentru proiecte mici.',
    remote: true,
    openToOffers: true,
    createdAt: 5,
  },
  {
    id: 'guitar-lessons',
    userId: 'jules',
    title: 'Lecții de chitară fără presiune',
    category: 'Muzică',
    user: 'Jules Marín',
    handle: '@julesonkeys',
    location: 'Austin, TX',
    avatar: users[1].avatar,
    accent: 'blue',
    offer: 'Lecții de chitară pentru începători',
    wants: 'Reparații de biciclete',
    description:
      'Pornim de la o melodie care îți place și învățăm în ritmul tău.',
    remote: true,
    openToOffers: true,
    createdAt: 4,
  },
  {
    id: 'spanish-coffee',
    userId: 'nadia',
    title: 'Conversație în spaniolă la o cafea',
    category: 'Limbi străine',
    user: 'Nadia Okafor',
    handle: '@nadiaforms',
    location: 'Chicago, IL',
    avatar: users[2].avatar,
    accent: 'orange',
    offer: 'Conversație în spaniolă',
    wants: 'Îngrijirea plantelor',
    description: 'Exersăm conversația natural, fără presiune și fără teste.',
    remote: true,
    openToOffers: true,
    createdAt: 3,
  },
  {
    id: 'webflow-site',
    userId: 'milo',
    title: 'Un site care te reprezintă',
    category: 'Tehnologie',
    user: 'Milo Chen',
    handle: '@milomakes',
    location: 'La distanță / GMT-5',
    avatar: users[0].avatar,
    accent: 'purple',
    offer: 'Site-uri în Webflow și Framer',
    wants: 'Mese gătite acasă',
    description:
      'Transform ideile neclare într-un site simplu, clar și prietenos.',
    remote: true,
    openToOffers: true,
    createdAt: 2,
  },
  {
    id: 'balcony-garden',
    userId: 'jules',
    title: 'O grădină mică, oriunde',
    category: 'Stil de viață',
    user: 'Jules Marín',
    handle: '@julesonkeys',
    location: 'Austin, TX',
    avatar: users[1].avatar,
    accent: 'green',
    offer: 'Amenajare grădină pe balcon',
    wants: 'Maia pentru pâine',
    description: 'Plante aromatice, lumină, ghivece și un plan ușor de urmat.',
    remote: false,
    openToOffers: false,
    createdAt: 1,
  },
]
export const categories = [
  'Toate abilitățile',
  'Design și creativitate',
  'Tehnologie',
  'Educație',
  'Casă și reparații',
  'Muzică',
  'Fotografie',
  'Limbi străine',
  'Stil de viață',
]

export const proposalLabel = (status: Proposal['status']) =>
  ({
    pending: 'În așteptare',
    accepted: 'Acceptat',
    declined: 'Refuzat',
    completed: 'Finalizat',
    cancelled: 'Anulat',
  })[status]

export function canTransition(
  proposal: Proposal,
  userId: string,
  next: Proposal['status'],
) {
  if (proposal.status === 'pending')
    return (
      (proposal.ownerId === userId &&
        (next === 'accepted' || next === 'declined')) ||
      (proposal.proposerId === userId && next === 'cancelled')
    )
  return (
    proposal.status === 'accepted' &&
    next === 'completed' &&
    (proposal.ownerId === userId || proposal.proposerId === userId)
  )
}
