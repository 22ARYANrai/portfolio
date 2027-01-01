/* "Talk to my AI twin" + "Play my profile".
   Open with #twin or #play, so both can be linked from anywhere.
   The twin's answers are scripted from this site's own facts: no live model, nothing invented. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { playLinks, profile } from '../data/content'
import play from '../data/play-stats.json'
import { openCase } from '../lib/hooks'
import { Face } from './Mascot'
import { Icon } from './ui'
import '../fun.css'

type Mode = 'twin' | 'play'
const read = (): Mode | null => (location.hash === '#twin' ? 'twin' : location.hash === '#play' ? 'play' : null)

export function Fun() {
  const [mode, setMode] = useState<Mode | null>(read)
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const on = () => setMode(read())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    const d = box.current!
    if (mode && !d.open) d.showModal()
    if (!mode && d.open) d.close()
    document.documentElement.style.overflow = mode ? 'hidden' : ''
  }, [mode])
  const close = () => {
    speechSynthesis?.cancel()
    if (read()) history.replaceState(null, '', location.pathname + location.search)
    setMode(null)
  }
  return (
    <dialog ref={box} onClose={close} onClick={(e) => e.target === box.current && close()} className="fun" aria-label={mode === 'play' ? 'Play my profile' : 'Talk to my AI twin'}>
      <button type="button" onClick={close} aria-label="Close" className="fun-x">
        <Icon name="close" className="size-5" />
      </button>
      {mode === 'twin' && <Twin leave={close} />}
      {mode === 'play' && <Game />}
    </dialog>
  )
}

export function FunSection() {
  return (
    <section aria-labelledby="fun-title" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="fun-title" className="display text-3xl uppercase sm:text-5xl">Too long to scroll?</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <a href="#twin" className="press brut flex items-center gap-4 bg-[var(--pop)] p-4 text-black sm:p-6">
          <span className="w-24 shrink-0 sm:w-32"><Face id="f1" /></span>
          <span>
            <strong className="block text-xl leading-tight sm:text-2xl">Talk to my AI twin →</strong>
            <span className="mt-1 block text-sm">Tap a question. Cartoon me answers.</span>
          </span>
        </a>
        <a href="#play" className="press brut flex items-center gap-4 bg-[var(--acid)] p-4 text-black sm:p-6">
          <span aria-hidden="true" className="w-24 shrink-0 text-center text-6xl sm:w-32 sm:text-7xl">🎮</span>
          <span>
            <strong className="block text-xl leading-tight sm:text-2xl">Play my profile →</strong>
            <span className="mt-1 block text-sm">4 tiny levels, each one something I built. Under a minute.</span>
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

/* ---------- Game: four levels, then the contact card. Wrong tap = +3 seconds, never a dead end. ---------- */
const LEVELS = [
  { name: 'Kuku AI Coach', what: 'I work on an AI tutor that teaches English to Hindi speakers.', task: 'Tap the words in order to say it in English.' },
  { name: 'Dicta', what: 'I work on an app that turns spoken Hinglish into English, in the tone you need.', task: 'Pick the right tone.' },
  { name: 'ReelLens', what: 'I built a tool that reviews videos and finds mistakes before the audience does.', task: 'Tap the mistake in this ad.' },
  { name: 'AdPulse', what: 'I built a dashboard that tells you which ad deserves more money.', task: 'Which ad would you put more money on?' },
]
const WORDS = ['I', 'want', 'a', 'cup', 'of', 'tea']
const SHUFFLED = ['cup', 'I', 'tea', 'a', 'want', 'of']
const TONES = ['Not coming tomorrow yaar 😅', 'I regret to inform you that I shall be absent tomorrow.']
const TO = [{ who: 'your best friend', ok: 0 }, { who: 'a formal email', ok: 1 }]
const AD = ['Fresh', 'mango', 'juice.', 'Delicous', 'in', 'every', 'sip!']
const ADS = [
  { n: 'Ad A', spend: 10000, clicks: 900, buys: 20 },
  { n: 'Ad B', spend: 6000, clicks: 400, buys: 20 },
  { n: 'Ad C', spend: 3000, clicks: 950, buys: 5 },
]
const WIN = [
  'Correct! That’s one lesson done.',
  'Spot on. Same message, right tone.',
  'Nice catch: it’s “Delicious”.',
  'Yes! Ad B costs ₹300 per sale. Ad A costs ₹500 and Ad C ₹600, even with the most clicks.',
]

function Game() {
  const [lvl, setLvl] = useState(-1) // -1 intro, 0..3 levels, 4 contact card
  const [won, setWon] = useState(false)
  const [step, setStep] = useState(0)
  const [secs, setSecs] = useState(0)
  const [bad, setBad] = useState(0)
  const [copied, setCopied] = useState(false)
  const running = lvl >= 0 && lvl < 4 && !won
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [running])

  const start = () => (setLvl(0), setWon(false), setStep(0), setSecs(0), setBad(0), setCopied(false))
  const next = () => (setLvl((l) => l + 1), setWon(false), setStep(0))
  // a tap is right or wrong; `of` is how many right taps finish the level
  const tap = (ok: boolean, of = 1) => {
    if (won) return
    if (!ok) return (setBad((b) => b + 1), setSecs((s) => s + 3))
    if (step + 1 >= of) setWon(true)
    setStep((s) => s + 1)
  }

  let body: ReactNode
  if (lvl === -1)
    body = (
      <div className="m-auto max-w-sm text-center">
        <span className="mx-auto block w-36"><Face id="f3" /></span>
        <h2 className="display mt-4 text-4xl uppercase">Play my profile</h2>
        <p className="mt-2">4 levels. Each one is something I built. Beat 60 seconds and the last door opens.</p>
        <p className="mt-1 text-sm text-muted">Wrong tap costs 3 seconds.</p>
        <button type="button" onClick={start} className="press btn-solid mt-6 px-8 py-3 text-lg font-bold">Start ▶</button>
        <button type="button" onClick={() => setLvl(4)} className="mx-auto mt-5 block text-sm underline">Skip to my contact card</button>
      </div>
    )
  else if (lvl === 4)
    body = (
      <div className="m-auto w-full max-w-sm">
        {secs > 0 && (
          <p className="mb-4 text-center text-lg font-bold" role="status">
            {secs <= 60 ? `🏆 Cleared in ${secs} seconds!` : `🏁 Cleared in ${secs} seconds. Coffee break included.`}
          </p>
        )}
        <div className="brut fun-card bg-[var(--pop)] p-5 text-center text-black">
          <span className="mx-auto block w-28"><Face id="f4" /></span>
          <h2 className="display mt-3 text-3xl uppercase">Aryan Rai</h2>
          <p className="text-sm font-bold">I build AI products people talk to</p>
          <div className="mt-4 grid gap-2.5">
            <a className="fun-c" href={profile.linkedin} target="_blank" rel="noopener noreferrer"><Icon name="linkedin" /> Connect on LinkedIn</a>
            <a className="fun-c" href={`mailto:${profile.email}`}><Icon name="mail" /> {profile.email}</a>
            <a className="fun-c" href={profile.github} target="_blank" rel="noopener noreferrer"><Icon name="github" /> GitHub</a>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {secs > 0 && (
            <button
              type="button"
              className="fun-q"
              onClick={() =>
                navigator.clipboard?.writeText(`I cleared Aryan Rai’s profile in ${secs} seconds 🎮 Can you beat it? ${location.origin}${location.pathname}#play`).then(() => setCopied(true), () => {})
              }
            >
              {copied ? 'Copied ✓' : '📋 Copy my score'}
            </button>
          )}
          <button type="button" className="fun-q" onClick={start}>{secs > 0 ? '↻ Play again' : '▶ Play the game'}</button>
          <a href="#twin" className="fun-q">💬 Ask my twin</a>
        </div>
      </div>
    )
  else
    body = (
      <div className="m-auto w-full max-w-md">
        <p className="num text-xs font-bold uppercase">Level {lvl + 1} of 4 · {LEVELS[lvl].name}</p>
        <p className="mt-1 text-sm text-muted">{LEVELS[lvl].what}</p>
        <h2 className="mt-3 text-2xl leading-tight font-bold">{LEVELS[lvl].task}</h2>
        {/* a new key on every wrong tap replays the shake */}
        <div key={`${lvl}-${bad}`} className={`mt-5 ${bad ? 'fun-shake' : ''}`}>
          {lvl === 0 && (
            <>
              <p lang="hi" className="fun-b text-xl">मुझे एक कप चाय चाहिए</p>
              <p className="my-4 min-h-10 border-b-[3px] border-dashed border-ink text-2xl font-bold" aria-live="polite">{WORDS.slice(0, step).join(' ')}</p>
              <div className="flex flex-wrap gap-2.5">
                {SHUFFLED.map((w) => <button key={w} type="button" disabled={WORDS.indexOf(w) < step} className="fun-t" onClick={() => tap(WORDS[step] === w, 6)}>{w}</button>)}
              </div>
            </>
          )}
          {lvl === 1 && (
            <>
              <p className="fun-b text-lg">🎙️ “Bhai, kal nahi aa paunga”</p>
              <p className="my-4 text-lg">Send it to <mark className="v2-mark">{TO[Math.min(step, 1)].who}</mark></p>
              <div className="grid gap-2.5">
                {TONES.map((t, i) => <button key={t} type="button" className="fun-t text-left" onClick={() => tap(TO[step]?.ok === i, 2)}>{t}</button>)}
              </div>
            </>
          )}
          {lvl === 2 && (
            <div className="brut bg-[#ff8a00] p-6 text-center text-black">
              <span aria-hidden="true" className="text-6xl">🥭🧃</span>
              <p className="mt-3 flex flex-wrap justify-center gap-x-1 text-3xl font-black">
                {AD.map((w, i) => <button key={w} type="button" className={`fun-w ${won && i === 3 ? 'hit' : ''}`} onClick={() => tap(i === 3)}>{w}</button>)}
              </p>
            </div>
          )}
          {lvl === 3 && (
            <>
              <div className="grid gap-2.5">
                {ADS.map((a, i) => (
                  <button key={a.n} type="button" className="fun-t flex flex-wrap items-center justify-between gap-x-3 text-left" onClick={() => tap(i === 1)}>
                    <span>{a.n}</span>
                    <span className="num text-xs">₹{a.spend.toLocaleString('en-IN')} spent · {a.clicks} clicks · {a.buys} sales</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Made-up numbers.</p>
            </>
          )}
        </div>
        <div className="mt-5 min-h-28" role="status">
          {won && (
            <div className="fun-pop">
              <p className="font-bold">✅ {WIN[lvl]}</p>
              <button type="button" autoFocus onClick={next} className="press btn-solid mt-3 px-6 py-2.5 font-bold">{lvl === 3 ? 'Open the last door 🚪' : 'Next level →'}</button>
            </div>
          )}
        </div>
      </div>
    )

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-4 border-b-[3px] border-ink pr-16 pl-4">
        <div className="relative h-3 flex-1 border-2 border-ink bg-paper-2" aria-hidden="true">
          <span className="fun-bar" style={{ width: `${Math.max(0, lvl + (won ? 1 : 0)) * 25}%` }} />
        </div>
        <span className={`num text-sm font-bold ${secs > 60 ? 'text-[var(--coral)]' : ''}`}>⏱ {secs}s</span>
      </div>
      <div className="flex min-h-0 flex-1 overflow-y-auto p-5">{body}</div>
    </div>
  )
}
