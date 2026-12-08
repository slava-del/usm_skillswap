import Link from 'next/link'

export const metadata = {
  title: '404 - SkillSwap',
}

export default function NotFound() {
  return (
    <main className="not-found-page page-pad">
      <div className="not-found-mark">404</div>
      <h1>Pagina nu a fost găsită.</h1>
      <p>Revino la pagina principală pentru a explora ofertele și comunitatea SkillSwap.</p>
      <Link className="button button-blue" href="/">
        Înapoi la SkillSwap
      </Link>
    </main>
  )
}
