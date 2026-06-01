import {useEffect, useMemo, useRef, useState} from 'react'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Card } from '../components/Card'
import { Select } from '../components/Select'
import { FeedbackReport } from '../components/FeedbackReport'
import { VoiceInterview } from '../components/VoiceInterview'

const interviewTypeOptions = [
  { value: 'technical', label: 'Technical Interview', note: 'Algorithms, system design, code depth' },
  { value: 'system_design', label: 'System Design', note: 'Scalability, tradeoffs, architecture' },
  { value: 'behavioral', label: 'Behavioral', note: 'Ownership, communication, reflection' },
  { value: 'faang', label: 'FAANG-Style', note: 'Fast-paced, precision-focused rounds' },
]

const personalityOptions = [
  { value: 'challenging', label: 'Challenging', note: 'Pushes boundaries' },
  { value: 'strict', label: 'Strict', note: 'Demands precision' },
  { value: 'friendly', label: 'Friendly', note: 'Supportive approach' },
  { value: 'socratic', label: 'Socratic', note: 'Asks deeper questions' },
  { value: 'pragmatic', label: 'Pragmatic', note: 'Focuses on real-world tradeoffs' },
]

function StatPill({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/75 px-4 py-3 shadow-sm backdrop-blur">
      <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className="mt-1 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  )
}

export default function Home() {
  const [interviewId, setInterviewId] = useState(null)
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [interviewType, setInterviewType] = useState('technical')
  const [personality, setPersonality] = useState('challenging')
  const [loading, setLoading] = useState(false)
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedbackReport, setFeedbackReport] = useState(null)
  const [voiceMode, setVoiceMode] = useState(false)
  const [interviewerName, setInterviewerName] = useState('')
  const [timeRemaining, setTimeRemaining] = useState(null)
  const fileRef = useRef()
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const selectedType = useMemo(
    () => interviewTypeOptions.find((option) => option.value === interviewType),
    [interviewType]
  )

  const selectedPersonality = useMemo(
    () => personalityOptions.find((option) => option.value === personality),
    [personality]
  )

  const remainingLabel = timeRemaining == null ? 'No timer yet' : `${timeRemaining}s remaining`
  const sessionStage = interviewId ? 'Interview live' : 'Ready to begin'

  async function startInterview(e) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData()
    if (fileRef.current?.files?.[0]) form.append('resume', fileRef.current.files[0])
    form.append('type', interviewType)
    form.append('personality', personality)

    try {
      const res = await fetch('http://localhost:4000/interview/start', { method: 'POST', body: form })
      const data = await res.json()
      setInterviewId(data.id)
      setMessages([{ from: 'interviewer', text: data.question }])
      setShowFeedback(false)
      setFeedbackReport(null)
      setInterviewerName(data.interviewerName)
      setTimeRemaining(data.timeLimit)
    } catch (err) {
      console.error('Interview start failed:', err)
      alert('Failed to start interview')
    } finally {
      setLoading(false)
    }
  }

  async function sendAnswer() {
    if (!interviewId || !inputValue.trim()) return
    const answer = inputValue.trim()
    setMessages((current) => [...current, { from: 'you', text: answer }])
    setInputValue('')
    setLoading(true)

    try {
      const res = await fetch('http://localhost:4000/interview/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: interviewId, answer }),
      })
      const data = await res.json()
      setMessages((current) => [...current, { from: 'interviewer', text: data.nextQuestion }])
    } catch (err) {
      console.error('Answer submission failed:', err)
    } finally {
      setLoading(false)
    }
  }

  async function endInterview() {
    if (!interviewId) return
    setLoading(true)
    try {
      const res = await fetch('http://localhost:4000/interview/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: interviewId }),
      })
      const feedback = await res.json()
      setFeedbackReport(feedback)
      setShowFeedback(true)
      setInterviewId(null)
    } catch (err) {
      console.error('Feedback retrieval failed:', err)
      alert('Failed to generate feedback')
    } finally {
      setLoading(false)
    }
  }

  if (showFeedback && feedbackReport) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.16),_transparent_30%),linear-gradient(180deg,_#f8fbff_0%,_#eef4ff_100%)] p-4 text-slate-900">
        <div className="mx-auto mb-6 max-w-5xl">
          <button
            onClick={() => setShowFeedback(false)}
            className="text-sm font-semibold text-sky-700 transition hover:text-sky-900"
          >
            ← Back to interview
          </button>
        </div>
        <FeedbackReport
          report={feedbackReport}
          onRestart={() => {
            setShowFeedback(false)
            setFeedbackReport(null)
            setMessages([])
          }}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.16),_transparent_25%),radial-gradient(circle_at_top_right,_rgba(99,102,241,0.14),_transparent_24%),linear-gradient(180deg,_#f8fbff_0%,_#eef4ff_100%)] text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-6 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-slate-950 px-6 py-7 text-white shadow-[0_25px_70px_rgba(15,23,42,0.25)]">
            <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(14,165,233,0.35),rgba(99,102,241,0.14)_55%,rgba(15,23,42,0)_100%)]" />
            <div className="relative flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-sky-100/80">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">VisionAI</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">Live interview engine</span>
                <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-emerald-100">{sessionStage}</span>
              </div>

              <div className="max-w-3xl">
                <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                  AI interviews with pressure, pacing, and voice.
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200/90 sm:text-base">
                  Run realistic mock interviews with a typed or spoken answer flow, resume-aware questions, personality-driven follow-ups, and audio output from the interviewer.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <StatPill label="Mode" value={voiceMode ? 'Voice + text' : 'Text only'} />
                <StatPill label="Timer" value={remainingLabel} />
                <StatPill label="Persona" value={selectedPersonality?.label || personality} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Card className="bg-white/75">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Session Snapshot</div>
              <div className="mt-4 space-y-4 text-sm text-slate-700">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <span>Interviewer</span>
                  <span className="font-semibold text-slate-900">{interviewerName || 'Not started'}</span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <span>Type</span>
                  <span className="font-semibold text-slate-900">{selectedType?.label}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Question style</span>
                  <span className="font-semibold text-slate-900">{selectedPersonality?.label}</span>
                </div>
              </div>
            </Card>

            <Card className="bg-slate-900 text-white">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">Quick Notes</div>
              <ul className="mt-4 space-y-3 text-sm text-slate-200">
                <li>• Voice mode uses the interviewer audio response endpoint.</li>
                <li>• Resume uploads are optional and stay in the backend session.</li>
                <li>• Use End & Get Feedback when you want the final report.</li>
              </ul>
            </Card>
          </div>
        </div>

        {!interviewId && (
          <Card className="mb-6">
            <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Start Interview</h2>
                <p className="text-sm text-slate-600">Choose a format, set the interviewer tone, then launch a session.</p>
              </div>
              <div className="rounded-full bg-sky-50 px-4 py-2 text-sm font-medium text-sky-800 ring-1 ring-sky-100">
                Ready for live audio or text
              </div>
            </div>

            <form onSubmit={startInterview} className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Interview Type</label>
                  <Select value={interviewType} onChange={(e) => setInterviewType(e.target.value)} className="w-full">
                    {interviewTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-2 text-xs text-slate-500">{selectedType?.note}</p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Interviewer Personality</label>
                  <Select value={personality} onChange={(e) => setPersonality(e.target.value)} className="w-full">
                    {personalityOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label} - {option.note}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-2 text-xs text-slate-500">{selectedPersonality?.note}</p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Upload Resume (Optional)</label>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.txt,.docx"
                    className="block w-full rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:border-sky-400"
                  />
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-slate-50 p-5">
                <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">Interview Preview</h3>
                <div className="mt-4 space-y-3 text-sm text-slate-700">
                  <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Persona</div>
                    <div className="mt-1 font-semibold text-slate-900">{selectedPersonality?.label}</div>
                    <div className="mt-2 text-slate-600">{selectedPersonality?.note}</div>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Format</div>
                    <div className="mt-1 font-semibold text-slate-900">{selectedType?.label}</div>
                    <div className="mt-2 text-slate-600">{selectedType?.note}</div>
                  </div>
                  <p className="pt-2 text-xs leading-5 text-slate-500">
                    The interviewer can speak back in voice mode, interrupt vague answers, and generate feedback at the end of the session.
                  </p>
                </div>

                <Button type="submit" disabled={loading} className="mt-6 w-full bg-sky-600 hover:bg-sky-500">
                  {loading ? 'Starting...' : 'Start Interview'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {interviewId && (
          <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
            <div className="space-y-6">
              <Card>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Interview in Progress</h2>
                    <p className="mt-1 text-sm text-slate-600">{interviewerName ? `Interviewer: ${interviewerName}` : 'Interviewer ready'}</p>
                  </div>
                  <div className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${voiceMode ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {voiceMode ? 'Voice live' : 'Text live'}
                  </div>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Timer</div>
                    <div className="mt-1 text-lg font-bold text-slate-900">{remainingLabel}</div>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Mode</div>
                    <label className="mt-3 flex items-center gap-3 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={voiceMode}
                        onChange={(e) => setVoiceMode(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                        disabled={interviewId === null}
                      />
                      Enable interviewer voice
                    </label>
                  </div>

                  <button
                    onClick={endInterview}
                    disabled={loading}
                    className="w-full rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:-translate-y-0.5 hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? 'Processing...' : 'End & Get Feedback'}
                  </button>
                </div>
              </Card>

              <Card>
                <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Conversation</div>
                <div className="mt-4 space-y-3 text-sm text-slate-700">
                  <p>Recent answer count: {messages.filter((message) => message.from === 'you').length}</p>
                  <p>Current prompt: {messages[messages.length - 1]?.text || 'Loading...'}</p>
                </div>
              </Card>
            </div>

            <Card className="overflow-hidden">
              {voiceMode ? (
                <VoiceInterview
                  interviewId={interviewId}
                  currentQuestion={messages[messages.length - 1]?.text || 'Loading...'}
                  onAnswerComplete={(nextQuestion) =>
                    setMessages((current) => [...current, { from: 'interviewer', text: nextQuestion }])
                  }
                  isLoading={loading}
                />
              ) : (
                <>
                  <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Live Transcript</h3>
                      <p className="text-sm text-slate-500">Type your response and continue the session.</p>
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
                      {messages.length} turns
                    </div>
                  </div>

                  <div className="max-h-[460px] overflow-y-auto rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    {messages.length === 0 ? (
                      <div className="py-16 text-center text-slate-500">Waiting for interviewer...</div>
                    ) : (
                      messages.map((message, index) => (
                        <div key={index} className={`mb-4 flex ${message.from === 'you' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[82%] rounded-3xl px-4 py-3 text-sm shadow-sm ${message.from === 'you' ? 'bg-sky-600 text-white' : 'bg-white text-slate-800 ring-1 ring-slate-200'}`}>
                            <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] opacity-70">
                              {message.from === 'you' ? 'You' : 'Interviewer'}
                            </div>
                            <p className="leading-6">{message.text}</p>
                          </div>
                        </div>
                      ))
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <Input
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendAnswer()}
                      placeholder="Type your answer..."
                      disabled={loading}
                      className="flex-1"
                    />
                    <Button onClick={sendAnswer} disabled={loading || !inputValue.trim()} className="bg-sky-600 hover:bg-sky-500 sm:px-6">
                      {loading ? 'Sending...' : 'Send answer'}
                    </Button>
                  </div>
                </>
              )}
            </Card>
          </div>
        )}

        <div className="mt-8 text-center text-xs font-medium uppercase tracking-[0.22em] text-slate-500">
          Phase 5 MVP · Personalities, interruptions, pressure, STT/TTS
        </div>
      </div>
    </div>
  )
}
