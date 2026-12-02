import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { Card, PageHeader } from '../components/ui'
import Icon from '../components/Icon'

/** O‘qituvchi, o‘quvchi va ota-ona uchun: o‘z parolini almashtirish */
export default function Settings() {
  const [old, setOld] = useState('')
  const [n1, setN1] = useState('')
  const [n2, setN2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(''); setOk('')
    if (!old) return setErr('Joriy parolni kiriting')
    if (n1.length < 4) return setErr('Yangi parol kamida 4 belgidan iborat bo‘lsin')
    if (n1 !== n2) return setErr('Yangi parollar mos emas')
    setBusy(true)
    try {
      await api.post('/api/auth/password', { old, new: n1 })
      setOk('Parol muvaffaqiyatli yangilandi')
      setOld(''); setN1(''); setN2('')
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Xatolik')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Sozlamalar" subtitle="Hisobingiz parolini o‘zgartiring." />
      <div className="max-w-xl">
        <Card title="Parolni almashtirish" icon="lock">
          <form onSubmit={submit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-soft">
              Joriy parol
              <input type="password" className="field" value={old} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-soft">
              Yangi parol
              <input type="password" className="field" value={n1} onChange={(e) => setN1(e.target.value)} autoComplete="new-password" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-ink-soft">
              Yangi parol (takror)
              <input type="password" className="field" value={n2} onChange={(e) => setN2(e.target.value)} autoComplete="new-password" />
            </label>
            {err && <p role="alert" className="rounded-xl bg-rose-soft px-4 py-2.5 text-sm font-semibold text-rose-brand">{err}</p>}
            {ok && <p role="status" className="rounded-xl bg-mint-soft px-4 py-2.5 text-sm font-semibold text-mint-brand">{ok}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full">
              <Icon name="lock" className="size-5" /> {busy ? 'Saqlanmoqda…' : 'Parolni yangilash'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  )
}
