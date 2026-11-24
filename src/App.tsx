import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Droplets,
  FastForward,
  Headphones,
  MapPin,
  MessageCircle,
  Mic,
  Phone,
  PhoneOff,
  SendHorizontal,
  Waves,
} from 'lucide-react'
import { examples } from './ui/examples'
import { LANDMARKS, label, statusOf } from './core'
import type { Lang, Status } from './core'
import { ReportMap } from './map/ReportMap'
import { languages, useCall } from './ui/useCall'
const statusText: Record<Status, string> = {
  unconfirmed: 'Unconfirmed',
  confirmed: 'Confirmed',
  cleared: 'Cleared',
  expired: 'Expired',
}
function Waveform() {
  return (
    <div aria-hidden="true" className="waveform">
      {Array.from({ length: 44 }, (_, i) => (
        <i
          key={i}
          style={{
            height: 6 + Math.abs(Math.sin(i * 0.8) * Math.cos(i * 0.28)) * 33,
          }}
        />
      ))}
    </div>
  )
}
function App() {
  const call = useCall(),
    [input, setInput] = useState(''),
    end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const pane = end.current?.parentElement
    if (pane) pane.scrollTop = pane.scrollHeight
  }, [call.messages, call.phase])
  const reports = call.reports.toSorted(
    (a, b) =>
      Math.max(b.clearedAt ?? 0, b.lastConfirmedAt) -
      Math.max(a.clearedAt ?? 0, a.lastConfirmedAt),
  )
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  }).format(call.now)
  const yesNo =
    call.callback ||
    call.state === 'awaitConfirm' ||
    call.state === 'offerCallback'
  const suggestions = yesNo
    ? {
        Yes: { en: 'Yes', hi: 'हाँ', gu: 'હા' }[call.language],
        No: { en: 'No', hi: 'नहीं', gu: 'ના' }[call.language],
      }
    : {
        'Report flooding': examples[call.language].report,
        'Ask about a route': examples[call.language].ask,
      }
  return (
    <>
      <header className="mast">
        <div className="mast-inner">
          <div className="brand">
            <span className="brand-icon">
              <Waves size={25} />
            </span>
            Paani Khabar
          </div>
          <div className="city">
            <MapPin size={16} /> Surat, Gujarat
          </div>
        </div>
      </header>
      <main>
        <div className="page-head">
          <div>
            <h1>Street flood reports</h1>
            <p>
              Report a flooded street or hear the latest from other callers.
            </p>
          </div>
          <span className="demo">
            <span />
            Demo workspace
          </span>
        </div>
        <div className="workspace">
          <section className="card station">
            <div className="card-head">
              <div className="heading">
                <Headphones />
                <h2>Call station</h2>
              </div>
              <span className={'phase ' + (call.active ? 'on' : '')}>
                <i />
                {call.phase}
              </span>
            </div>
            <div className="station-body">
              <div className="controls">
                <fieldset disabled={call.active}>
                  <legend>Caller</legend>
                  <div className="segments">
                    {['A', 'B'].map((id) => (
                      <button
                        key={id}
                        onClick={() => call.setCaller(id)}
                        aria-pressed={id === call.caller}
                        className={id === call.caller ? 'selected' : ''}
                      >
                        Caller {id}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="language">
                  Call language
                  <span>
                    <select
                      disabled={call.active}
                      value={call.language}
                      onChange={(e) => call.setLanguage(e.target.value as Lang)}
                    >
                      {Object.entries(languages).map(([v, name]) => (
                        <option key={v} value={v}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={15} />
                  </span>
                </label>
              </div>
              <div className={'call-panel ' + (call.active ? 'in-call' : '')}>
                <div className="waves-row">
                  <Waveform />
                  <button
                    className="dial"
                    aria-label={call.active ? 'End call' : 'Start call'}
                    onClick={() => {
                      setInput('')
                      if (call.active) call.close()
                      else call.begin()
                    }}
                  >
                    {call.active ? <PhoneOff /> : <Phone />}
                  </button>
                  <Waveform />
                </div>
                <strong>{call.active ? 'End call' : 'Start a call'}</strong>
                <small>
                  {call.active
                    ? 'Caller ' + call.caller + ' · ' + languages[call.language]
                    : 'Speak in Gujarati, Hindi or English'}
                </small>
              </div>
              <div className="subhead">
                <MessageCircle />
                <h3>Call transcript</h3>
              </div>
              <div
                className="transcript"
                role="log"
                aria-label="Call transcript"
              >
                {!call.messages.length ? (
                  <p className="empty">
                    Your conversation will appear here when you start a call.
                  </p>
                ) : (
                  call.messages.map((m, i) => (
                    <div
                      className={'bubble ' + (m.who === 'You' ? 'mine' : '')}
                      key={i}
                    >
                      <b>{m.who}</b>
                      <div lang={m.lang}>{m.text}</div>
                      {m.badge && <small>{m.badge}</small>}
                    </div>
                  ))
                )}
                <div ref={end} />
              </div>
              {call.error && (
                <div className="speech-error" role="status">
                  <Mic size={15} />
                  {call.error}
                </div>
              )}
              <form
                className="type-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (input.trim()) {
                    call.receive(input)
                    setInput('')
                  }
                }}
              >
                <input
                  aria-label="Type a reply"
                  autoComplete="off"
                  disabled={!call.active}
                  placeholder="Type a reply…"
                  value={input}
                  onChange={(e) => {
                    call.useText()
                    setInput(e.target.value)
                  }}
                />
                <button
                  aria-label="Send reply"
                  disabled={!call.active || !input.trim()}
                >
                  <SendHorizontal size={18} />
                </button>
              </form>
              {call.active && (yesNo || call.state === 'awaitIntent') && (
                <div className="choices">
                  <small>Try a sample</small>
                  {Object.entries(suggestions).map(([name, v]) => (
                    <button
                      key={name}
                      onClick={() => {
                        call.receive(v)
                        setInput('')
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {call.understood && (
                <div className="understood">
                  <strong>
                    <AudioLines size={16} /> What we understood
                  </strong>
                  <dl>
                    {Object.entries({
                      Language: languages[call.understood.language],
                      Landmark: call.understood.landmark,
                      Destination: call.understood.destination,
                      Hazard:
                        call.understood.hazard && label(call.understood.hazard),
                      Depth:
                        call.understood.depth && label(call.understood.depth),
                      Confidence:
                        Math.round(call.understood.confidence * 100) + '%',
                    }).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v ?? '—'}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
            <div className="callback">
              <div>
                <Clock3 size={18} />
                <span>
                  {call.callbacks.length ? 'Callback scheduled' : 'Demo clock'}
                  <small>{time} IST</small>
                </span>
              </div>
              <button disabled={call.active} onClick={call.fastForward}>
                <FastForward size={15} />
                Forward 20 min
              </button>
            </div>
          </section>
          <div className="right-col">
            <section className="card map-card">
              <div className="card-head">
                <div className="heading">
                  <MapPin />
                  <h2>Surat report map</h2>
                </div>
                <span className="meta">{LANDMARKS.length} landmarks</span>
              </div>
              <ReportMap reports={reports} now={call.now} route={call.route} />
              <div className="legend">
                {Object.entries(statusText).map(([s, v]) => (
                  <span key={s}>
                    <i className={'dot ' + s} />
                    {v}
                  </span>
                ))}
                <span>
                  <CircleHelp size={13} /> No report
                </span>
              </div>
            </section>
            <section className="card feed">
              <div className="card-head">
                <div className="heading">
                  <Droplets />
                  <h2>Recent reports</h2>
                </div>
                <span className="meta">{reports.length} reports</span>
              </div>
              <ul>
                {reports.map((r) => {
                  const status = statusOf(r, call.now),
                    age = Math.max(
                      0,
                      Math.floor(
                        (call.now -
                          Math.max(r.clearedAt ?? 0, r.lastConfirmedAt)) /
                          60000,
                      ),
                    )
                  return (
                    <li key={r.id}>
                      <span className={'event-icon ' + status}>
                        {status === 'cleared' ? <Check /> : <Waves />}
                      </span>
                      <div className="report-detail">
                        <strong>{r.landmark}</strong>
                        <small>
                          {status === 'cleared'
                            ? 'Reported clear'
                            : [r.depth && label(r.depth), label(r.hazard)]
                                .filter(Boolean)
                                .join(' · ')}
                        </small>
                      </div>
                      <div className="report-age">
                        <span className={'status ' + status}>
                          {statusText[status]}
                        </span>
                        <small>{age} min ago</small>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>
        </div>
        <footer>
          Demo data · Reports stay in this browser. Speech and typed replies use the local parser.
        </footer>
      </main>
    </>
  )
}
export default App
