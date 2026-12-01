import { useEffect } from 'react'
import { EmptyState, Loading, PageHeader, Pill } from '../components/ui'
import Icon from '../components/Icon'
import { api } from '../lib/api'
import { useFetch } from '../lib/useFetch'

interface Media { id: string; kind: string; url: string }
interface Item {
  id: string; ts: number; title: string; text: string; pinned: boolean; media: Media[]
}

const isBullet = (l: string) => /^\s*[-•–—*]\s+/.test(l)
const stripBullet = (l: string) => l.replace(/^\s*[-•–—*]\s+/, '')

/** Matnni maqola ko‘rinishida chiqaradi: bo‘sh qator — yangi abzats, "-" bilan boshlangan qatorlar — ro‘yxat. */
function Body({ text }: { text: string }) {
  const blocks = text.replace(/\r\n?/g, '\n').trim().split(/\n{2,}/).filter(Boolean)
  return (
    <div className="space-y-4 text-[17px] leading-[1.7] text-ink break-words">
      {blocks.map((b, i) => {
        const lines = b.split('\n')
        const bullets = lines.filter(isBullet).length
        if (bullets && bullets === lines.length) {
          return (
            <ul key={i} className="space-y-2">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-3">
                  <span className="mt-[0.7em] size-2 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
                  <span>{stripBullet(l)}</span>
                </li>
              ))}
            </ul>
          )
        }
        return <p key={i} className="whitespace-pre-line">{b}</p>
      })}
    </div>
  )
}

function Hero({ m }: { m: Media }) {
  return m.kind === 'video'
    ? <video src={m.url} controls playsInline preload="metadata" className="block max-h-[70vh] w-full bg-black" />
    : <img src={m.url} alt="" loading="lazy" className="block max-h-[70vh] w-full bg-brand-50 object-cover" />
}

function Article({ n }: { n: Item }) {
  const [hero, ...rest] = n.media
  return (
    <article className="card overflow-hidden">
      {hero && <Hero m={hero} />}
      <div className="p-5 md:p-7">
        <div className="mb-3 flex flex-wrap items-center gap-2.5 text-sm font-semibold text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="calendar" className="size-4" />
            {new Date(n.ts).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
          {n.pinned && <Pill tone="amber">Muhim</Pill>}
        </div>
        {n.title && <h2 className="mb-4 text-2xl font-extrabold leading-tight tracking-tight text-ink break-words md:text-[28px]">{n.title}</h2>}
        {n.text && <Body text={n.text} />}
        {rest.length > 0 && (
          <div className={'mt-6 grid gap-3 ' + (rest.length > 1 ? 'sm:grid-cols-2' : '')}>
            {rest.map((m) => (
              <div key={m.id} className="overflow-hidden rounded-2xl bg-brand-50">
                {m.kind === 'video'
                  ? <video src={m.url} controls playsInline preload="metadata" className="block max-h-[420px] w-full bg-black" />
                  : <img src={m.url} alt="" loading="lazy" className="block max-h-[420px] w-full object-cover" />}
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export default function News() {
  const { data, loading } = useFetch<{ items: Item[] }>('/api/news')
  useEffect(() => { api.post('/api/news/seen').catch(() => {}) }, [])
  return (
    <div>
      <PageHeader title="Yangiliklar" subtitle="Maktabdan so‘nggi e’lonlar" />
      {loading ? <Loading /> : !data?.items.length ? (
        <div className="card"><EmptyState icon="bell" title="Hozircha yangilik yo‘q" text="Yangi e’lonlar shu yerda paydo bo‘ladi." /></div>
      ) : (
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          {data.items.map((n) => <Article key={n.id} n={n} />)}
        </div>
      )}
    </div>
  )
}
