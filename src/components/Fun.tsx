/* "Talk to my AI twin". Open with #twin, so it can be linked from anywhere.
   The twin's answers are scripted from this site's own facts: no live model, nothing invented. */
import { useEffect, useRef, useState } from 'react'
import { playLinks, profile } from '../data/content'
import play from '../data/play-stats.json'
import { openCase } from '../lib/hooks'
import { Face } from './Mascot'
import { Icon } from './ui'
import '../fun.css'

const read = () => location.hash === '#twin'

export function Fun() {
  const [open, setOpen] = useState(read)
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const on = () => setOpen(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    const d = box.current!
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    document.documentElement.style.overflow = open ? 'hidden' : ''
  }, [open])
  const close = () => {
    speechSynthesis?.cancel()
    if (read()) history.replaceState(null, '', location.pathname + location.search)
    setOpen(false)
  }
  return (
    <dialog ref={box} onClose={close} onClick={(e) => e.target === box.current && close()} className="fun" aria-label="Talk to my AI twin">
      <button type="button" onClick={close} aria-label="Close" className="fun-x">
        <Icon name="close" className="size-5" />
      </button>
      {open && <Twin leave={close} />}
    </dialog>
  )
}

export function FunSection() {
  return (
    <section aria-labelledby="fun-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="fun-title" className="display text-3xl uppercase sm:text-5xl">Too long to scroll?</h2>
      <div className="mt-6 max-w-2xl">
        <a href="#twin" className="press brut flex items-center gap-4 bg-[var(--pop)] p-4 text-black sm:p-6">
          <span className="w-24 shrink-0 sm:w-32"><Face id="f1" /></span>
          <span>
            <strong className="block text-xl leading-tight sm:text-2xl">Talk to my AI twin →</strong>
            <span className="mt-1 block text-sm">Tap a question. Cartoon me answers.</span>
          </span>
        </a>
      </div>
    </section>
  )
}

/* ---------- AI twin ---------- */
type Act = { label: string; href?: string; work?: string }
const QA: { q: string; a: string; acts?: Act[] }[] = [
  {
    q: 'Who are you, in 10 seconds?',
    a: `I’m Aryan. I studied Mechanical Engineering at BITS Pilani and now I build AI products. At Kuku I work on Kuku AI Coach, with ${play.coach.downloads} downloads, and Dicta, with ${play.dicta.downloads}.`,
    acts: [{ label: 'Kuku AI Coach', work: 'kuku-ai-coach' }, { label: 'Dicta', work: 'dicta' }],
  },
  {
    q: 'What was the hardest part?',
    a: 'Not the AI! It was making voice calls feel instant, getting UPI autopay to work on every phone, and making sure the tutor never says something it shouldn’t.',
    acts: [{ label: 'How it works', work: 'kuku-ai-coach' }],
  },
  {
    q: 'Something you believe about AI products?',
    a: 'The model is 20% of the product. Latency, billing, safety and evals are the other 80%. And always use a control group, because half of what looks like a win is luck.',
  },
  {
    q: 'Show me something I can try',
    a: 'Three things. Dicta turns spoken Hinglish into clean English. ReelLens subtitles and reviews your videos on your own laptop. AdPulse is an ads dashboard with a live demo.',
    acts: [
      { label: 'Get Dicta', href: playLinks.dicta },
      { label: 'Get ReelLens', href: 'https://github.com/22ARYANrai/reellens-releases' },
      { label: 'Open AdPulse', href: 'https://22aryanrai.github.io/adpulse/' },
    ],
  },
  {
    q: 'A mechanical engineer in AI?',
    a: 'Yes! I went from water-hammer models and solar stills to diffusion models and a PM fellowship, and then to shipping AI apps. Same habit every time: break the problem down, test it, fix it.',
    acts: [{ label: 'The diffusion project', work: 'wilp-diffusion' }],
  },
  {
    q: 'Do you say thank you to your AI?',
    a: 'In 2026 I said please 19 times, thank you 0 times and sorry 0 times. I finally said thank you in my last post of the year, so the score is now 1.',
  },
  {
    q: 'How do I reach the real you?',
    a: 'Easy. Email me or message me on LinkedIn. The real one replies slower than I do, but he’s nicer.',
    acts: [{ label: 'Email', href: `mailto:${profile.email}` }, { label: 'LinkedIn', href: profile.linkedin }],
  },
]

// browsers don't label voices by gender, so match known male names: Indian English first, then any English
const MALE = /\b(rishi|prabhat|ravi|aarav|kunal|daniel|alex|aaron|arthur|david|mark|guy|ryan|george|james|male)\b/i
const maleVoice = () => {
  const en = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang) && MALE.test(v.name))
  return en.find((v) => /^en[-_]IN/i.test(v.lang)) ?? en[0]
}

function Twin({ leave }: { leave: () => void }) {
  const [asked, setAsked] = useState<number[]>([])
  const [n, setN] = useState(0) // characters of the newest answer shown so far
  const [voice, setVoice] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const cur = asked.at(-1)
  const text = cur === undefined ? '' : QA[cur].a
  const talking = n < text.length

  useEffect(() => {
    if (!text) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(text.length)
    const t = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(t), x) : x + 2)), 28)
    return () => clearInterval(t)
  }, [text])
  useEffect(() => void window.speechSynthesis?.getVoices(), []) // voices load late: ask early
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [asked, talking])

  const speak = (t: string) => {
    if (!('speechSynthesis' in window)) return
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(t)
    const v = maleVoice()
    u.lang = v?.lang ?? 'en-IN'
    if (v) u.voice = v
    else u.pitch = 0.6 // no known male voice on this device: deepen the default one
    speechSynthesis.speak(u)
  }
  const ask = (i: number) => {
    setN(0)
    setAsked((a) => [...a.filter((x) => x !== i), i])
    if (voice) speak(QA[i].a)
  }
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-4 border-b-[3px] border-ink bg-[var(--pop)] py-3 pr-16 pl-4 text-black">
        <span className={`w-20 shrink-0 ${talking ? 'talking' : ''}`}><Face id="f2" /></span>
        <span className="min-w-0">
          <strong className="block text-lg leading-tight">AI Aryan</strong>
          <span className="block text-xs leading-snug">Scripted from my real work, so nothing is made up.</span>
          <button
            type="button"
            aria-pressed={voice}
            onClick={() => {
              if (voice) speechSynthesis?.cancel()
              else if (text) speak(text)
              setVoice(!voice)
            }}
            className="num mt-1.5 border-2 border-black bg-white px-2 py-1 text-xs font-bold"
          >
            {voice ? '🔊 Voice on' : '🔇 Voice off'}
          </button>
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <ul className="flex flex-col gap-3">
          <li className="fun-b">Hi! I’m the cartoon version. Ask me anything below 👇</li>
          {asked.map((i) => {
            const now = i === cur
            return (
              <li key={i} className="contents">
                <p className="fun-b me">{QA[i].q}</p>
                <div className="fun-b">
                  <span className="sr-only">{QA[i].a}</span>
                  <span aria-hidden="true">{now ? QA[i].a.slice(0, n) : QA[i].a}</span>
                  {!(now && talking) && QA[i].acts && (
                    <span className="mt-2.5 flex flex-wrap gap-2">
                      {QA[i].acts!.map((x) =>
                        x.work ? (
                          <button key={x.label} type="button" className="fun-a" onClick={() => (leave(), openCase(x.work!))}>{x.label} →</button>
                        ) : (
                          <a key={x.label} href={x.href} target="_blank" rel="noopener noreferrer" className="fun-a">{x.label} ↗</a>
                        ),
                      )}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        <div ref={end} />
      </div>
      <div className="flex max-h-[38%] flex-wrap gap-2 overflow-y-auto border-t-[3px] border-ink p-3">
        {QA.map((x, i) => !asked.includes(i) && <button key={i} type="button" className="fun-q" onClick={() => ask(i)}>{x.q}</button>)}
      </div>
    </div>
  )
}
