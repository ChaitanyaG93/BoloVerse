import { useState } from 'react'
import { Bot, ClipboardList, Lightbulb, Loader2, Send } from 'lucide-react'
import { apiUrl, authHeaders } from '../lib/api'

interface Citation {
  page: number
  excerpt: string
}

interface QuizQuestion {
  question: string
  answer: string
  source_page: number
}

interface DocumentChatPanelProps {
  jobId: string
  title: string
}

export function DocumentChatPanel({ jobId, title }: DocumentChatPanelProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<string | null>(null)
  const [citations, setCitations] = useState<Citation[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [quiz, setQuiz] = useState<QuizQuestion[]>([])

  const ask = async (event: React.FormEvent<HTMLFormElement>, overrideQuestion?: string) => {
    event.preventDefault()
    const submittedQuestion = (overrideQuestion ?? question).trim()
    if (!submittedQuestion) return
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(apiUrl(`/api/jobs/${jobId}/chat`), {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: submittedQuestion }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.detail || 'Unable to answer this question')
      setAnswer(data.answer)
      setCitations(data.citations || [])
    } catch (askError) {
      setError(askError instanceof Error ? askError.message : 'Unable to answer this question')
    } finally {
      setLoading(false)
    }
  }

  const generateQuiz = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(apiUrl(`/api/jobs/${jobId}/quiz`), {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: 3 }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.detail || 'Unable to generate quiz')
      setQuiz(data.questions || [])
    } catch (quizError) {
      setError(quizError instanceof Error ? quizError.message : 'Unable to generate quiz')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="rounded-[16px] border border-[#8B5CF6]/30 bg-[#18233A] p-5 shadow-[0_18px_50px_-30px_rgba(139,92,246,0.8)]">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8B5CF6]/20 text-[#C4B5FD]">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <p className="font-mono-num text-[11px] uppercase tracking-wider text-[#C4B5FD]">Document-aware assistant</p>
          <h3 className="mt-1 font-display text-[20px] font-semibold text-[#F8FAFC]">Ask about {title}</h3>
          <p className="mt-1 text-[13px] text-[#94A3B8]">Answers are grounded in the extracted document pages.</p>
        </div>
      </div>

      <form onSubmit={ask} className="mt-4 flex gap-2">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about this document..."
          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#121A2D] px-3.5 py-3 text-[14px] text-[#F8FAFC] outline-none focus:border-[#8B5CF6]"
        />
        <button disabled={loading} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#8B5CF6] px-4 text-[13px] font-semibold text-white transition hover:bg-[#A78BFA] disabled:opacity-60">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Ask
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => { setQuestion('Explain the selected document content simply'); void ask(new Event('submit') as unknown as React.FormEvent<HTMLFormElement>, 'Explain the selected document content simply') }} className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/35 px-3 py-1.5 text-[12px] text-[#C4B5FD] hover:bg-[#8B5CF6]/10">
          <Lightbulb className="h-3.5 w-3.5" />
          Explain simply
        </button>
        <button type="button" onClick={() => void generateQuiz()} className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/35 px-3 py-1.5 text-[12px] text-[#5EEAD4] hover:bg-[#0F2F2C]">
          <ClipboardList className="h-3.5 w-3.5" />
          Generate quiz
        </button>
      </div>

      {error && <p className="mt-3 rounded-xl border border-[#FB7185]/30 bg-[#3B1F2A] p-3 text-[13px] text-[#FDA4AF]">{error}</p>}
      {answer && (
        <div className="mt-4 space-y-3">
          <p className="text-[14px] leading-6 text-[#E2E8F0]">{answer}</p>
          <div className="flex flex-wrap gap-2">
            {citations.map((citation) => (
              <span key={citation.page} title={citation.excerpt} className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-3 py-1.5 text-[12px] text-[#C4B5FD]">
                Source: Page {citation.page}
              </span>
            ))}
          </div>
        </div>
      )}
      {quiz.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[#5EEAD4]">Quick revision quiz</p>
          {quiz.map((item, index) => (
            <details key={`${item.source_page}-${index}`} className="rounded-xl border border-white/10 bg-[#121A2D] p-3">
              <summary className="cursor-pointer text-[13px] font-medium text-[#F8FAFC]">{index + 1}. {item.question}</summary>
              <p className="mt-2 text-[13px] leading-5 text-[#94A3B8]">{item.answer}</p>
              <span className="mt-2 inline-block text-[11px] text-[#C4B5FD]">Source: Page {item.source_page}</span>
            </details>
          ))}
        </div>
      )}
    </section>
  )
}
