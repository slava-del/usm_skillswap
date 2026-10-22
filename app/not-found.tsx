import Link from 'next/link'

export const metadata = {
  title: '404 - SkillSwap',
}

export default function NotFound() {
  return (
    <main className="not-found-page page-pad">
      <div className="not-found-mark">404</div>
      <h1>Pagina nu este disponibilă public.</h1>
      <p>Pe domeniul public sunt active ofertele disponibile și pagina de descriere a fiecărei abilități.</p>
      <Link className="button button-blue" href="/">
        Înapoi la SkillSwap
      </Link>
    </main>
  )
}
