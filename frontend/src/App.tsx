import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, FileUp, Library, Upload } from 'lucide-react'
import { Navbar } from './components/Navbar'
import { apiUrl, formatNetworkError } from './lib/api'
import { HeroWindow } from './components/HeroWindow'
import { LiveStudio } from './components/LiveStudio'
import { AudiobookAlbum } from './components/AudiobookAlbum'
import { LatexPlayground } from './components/LatexPlayground'
import { AnalyticsSection } from './components/AnalyticsSection'
import { AuthModal } from './components/AuthModal'
import type { AuthUser } from './components/AuthModal'
import type {
  AudiobookJobStatus,
  PdfAnalysisResponse,
  VoiceOption,
} from './types'

export type ThemeMode = 'midnight' | 'classic' | 'sepia'

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const savedTheme = window.localStorage.getItem('boloreader-theme')
    return savedTheme === 'classic' || savedTheme === 'sepia' ? savedTheme : 'midnight'
  })
  const [activeView, setActiveView] = useState<'studio' | 'library'>(() =>
    window.location.hash === '#library' || new URLSearchParams(window.location.search).has('job') ? 'library' : 'studio',
  )
  const [sharedJobId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('job'))
  const [user, setUser] = useState<AuthUser | null>(() => {
    const savedUser = window.localStorage.getItem('boloreader-user')
    return savedUser ? JSON.parse(savedUser) as AuthUser : null
  })
  const [authOpen, setAuthOpen] = useState(false)
  const [docData, setDocData] = useState<PdfAnalysisResponse | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [libraryRefreshKey, setLibraryRefreshKey] = useState(0)
  const [completedJob, setCompletedJob] = useState<AudiobookJobStatus | null>(null)
  const [voices, setVoices] = useState<VoiceOption[]>([
    { id: 'en-US-AriaNeural', label: 'Aria (US English, Natural)' },
  ])
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('boloreader-theme', theme)
  }, [theme])

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(window.location.hash === '#library' ? 'library' : 'studio')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const loadVoices = async () => {
      try {
        const res = await fetch(apiUrl('/api/voices'))
        if (res.ok) {
          setVoices(await res.json())
        }
      } catch {
        // Keep default voice option if backend is offline
      }
    }
    void loadVoices()
  }, [])

  const navigateTo = (view: 'studio' | 'library', sectionId?: string) => {
    setActiveView(view)
    if (view === 'library') {
      window.history.replaceState(null, '', '#library')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.history.replaceState(null, '', sectionId ? `#${sectionId}` : '#studio')
    if (sectionId) {
      requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
      })
    }
  }

  const handleAuthenticated = (nextUser: AuthUser, token: string) => {
    window.localStorage.setItem('boloreader-token', token)
    window.localStorage.setItem('boloreader-user', JSON.stringify(nextUser))
    setUser(nextUser)
  }

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return
    setSelectedFile(file)
    setActiveView('studio')
    setUploading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(apiUrl('/api/analyze-pdf'), {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Upload failed' }))
        throw new Error(err.detail || 'Failed to parse PDF')
      }
      setDocData(await res.json())
      requestAnimationFrame(() => {
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
      })
    } catch (err) {
      setError(formatNetworkError(err, 'PDF upload failed'))
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div id="top" className="min-h-screen bg-[#0B1020] text-[#F8FAFC] flex flex-col">
      <Navbar
        activeView={activeView}
        user={user}
        onAccountClick={() => setAuthOpen(true)}
        theme={theme}
        onThemeChange={setTheme}
        onNavigate={navigateTo}
        onUploadClick={() => fileInputRef.current?.click()}
        uploading={uploading}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => void handleFileSelected(e.target.files?.[0])}
      />

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onAuthenticated={handleAuthenticated} />}

      {activeView === 'library' ? (
        <main className="flex-1 pt-24 md:pt-32 pb-20">
          <section className="max-w-[1280px] mx-auto px-6 md:px-10">
            <div className="max-w-2xl mb-8">
              <p className="text-[13px] font-mono-num uppercase tracking-wider text-[#14B8A6]">
                My Library &amp; Public Library
              </p>
              <h1 className="mt-2 font-display text-[34px] md:text-[46px] font-medium leading-[1.08] text-[#F8FAFC]">
                Your Documents, Audiobooks &amp; Shared Library
              </h1>
              <p className="mt-3 text-[16px] text-[#94A3B8]">
                Browse your private documents and discover public audiobooks. Select a document
                to read, listen, and continue where you left off.
              </p>
            </div>

            <AudiobookAlbum
              refreshKey={libraryRefreshKey}
              newlyCompletedJob={completedJob}
              voices={voices}
              initialJobId={sharedJobId}
              onBackToStudio={() => navigateTo('studio', 'studio')}
            />
          </section>
        </main>
      ) : (
        <main className="flex-1 pt-20 md:pt-28">
          {/* Taste-Skill Centred Hero + Lit Window */}
          <section className="max-w-[1280px] mx-auto px-6 md:px-10 pt-8 md:pt-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[820px] mx-auto text-center"
            >
              <button
                type="button"
                onClick={() => navigateTo('library')}
                className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#121A2D]/75 border border-[#F8FAFC]/10 text-[13px] font-medium text-[#F8FAFC] hover:border-[#F8FAFC]/30 transition-colors cursor-pointer"
              >
                <span>BoloReader AI</span>
                <span className="text-[#94A3B8]">Open My Library →</span>
              </button>

              <h1 className="mt-5 font-display text-[40px] sm:text-[54px] md:text-[68px] font-medium leading-[1.03] tracking-[-0.04em] text-[#F8FAFC]">
                Understand anything you read
              </h1>

              <p className="mt-5 text-[17px] md:text-[19px] leading-[1.55] text-[#94A3B8] max-w-[52ch] mx-auto">
                BoloReader AI turns books, textbooks, notes, research papers, and documents
                into interactive reading, listening, and learning experiences.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 px-6 rounded-full bg-[#14B8A6] text-white text-[15px] font-medium inline-flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0 transition-transform cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload a Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('library')}
                  className="h-11 px-6 rounded-full border border-[#F8FAFC]/18 bg-transparent text-[#F8FAFC] text-[15px] font-medium inline-flex items-center gap-2 hover:bg-[#121A2D]/60 transition-colors cursor-pointer"
                >
                  <Library className="w-4 h-4" />
                  <span>Open My Library</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>

            <div className="mt-10 md:mt-12">
              <HeroWindow />
            </div>
          </section>

          {/* Interactive Document & Audio Studio */}
          <section id="studio" className="max-w-[1280px] mx-auto px-6 md:px-10 py-20">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div className="max-w-2xl">
                <h2 className="font-display text-[28px] md:text-[38px] font-medium text-[#F8FAFC]">
                  BoloReader AI Studio.{' '}
                  <span className="text-[#94A3B8]">Upload a document to begin.</span>
                </h2>
              </div>
              {completedJob && (
                <button
                  type="button"
                  onClick={() => navigateTo('library')}
                  className="h-10 px-5 rounded-full bg-[#F8FAFC] text-[#0B1020] text-[14px] font-medium inline-flex items-center gap-2 hover:bg-[#14B8A6] transition-colors cursor-pointer"
                >
                  <Library className="w-4 h-4" />
                  <span>Open Album in Library</span>
                </button>
              )}
            </div>

            {error && (
              <div className="mb-6 p-4 rounded-[12px] bg-[#3B1F2A] border border-[#FB7185]/20 text-[14px] text-[#FDA4AF]">
                {error}
              </div>
            )}

            {docData ? (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#14B8A6]/25 bg-[#0F2F2C] px-5 py-4">
                  <div>
                    <p className="font-mono-num text-[11px] uppercase tracking-wider text-[#5EEAD4]">Adaptive document mode</p>
                    <h3 className="mt-1 font-display text-[21px] font-semibold text-[#F8FAFC]">
                      {docData.document_mode?.label ?? 'General Reading Mode'}
                    </h3>
                  </div>
                  <span className="rounded-full border border-[#5EEAD4]/30 px-3 py-1.5 text-[12px] text-[#A7F3D0]">
                    Content-aware tools enabled
                  </span>
                </div>
                <LiveStudio
                  filename={docData.filename}
                  pdfFile={selectedFile}
                  totalPages={docData.total_pages}
                  pages={docData.pages}
                  voices={voices}
                  onJobCompleted={(job) => {
                    setCompletedJob(job)
                    setLibraryRefreshKey((k) => k + 1)
                  }}
                  onJobProgress={(job) => {
                    const live = job.live_analytics
                    if (!live) return
                    setDocData((prev) =>
                      prev
                        ? {
                            ...prev,
                            processed_pages: live.processed_pages,
                            analytics: {
                              ...prev.analytics,
                              total_words: live.total_words,
                              math_segments: live.math_segments,
                              formula_density_pct: live.formula_density_pct,
                              estimated_minutes: live.estimated_minutes,
                              page_stats: live.page_stats,
                            },
                          }
                        : prev,
                    )
                  }}
                />
              </>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragActive(false)
                  void handleFileSelected(e.dataTransfer.files?.[0])
                }}
                className={`rounded-[16px] border-2 border-dashed p-12 text-center transition-colors ${
                  dragActive
                    ? 'border-[#14B8A6] bg-[#0F2F2C]'
                    : 'border-[#F8FAFC]/18 bg-[#18233A]'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-[#14B8A6]/12 text-[#14B8A6] mx-auto flex items-center justify-center mb-4">
                  <FileUp className="w-5 h-5" />
                </div>
                <h3 className="font-display text-[22px] font-medium text-[#F8FAFC]">
                  {uploading
                    ? 'Extracting text and equations...'
                    : 'Drop a document here to create your audiobook'}
                </h3>
                <p className="mt-2 text-[15px] text-[#94A3B8] max-w-md mx-auto">
                  Supports books, textbooks, lecture notes, research papers, and PDFs up to
                  50 MB. Content is prepared for reading, listening, and AI assistance.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="mt-6 h-11 px-6 rounded-full bg-[#F8FAFC] text-[#0B1020] text-[15px] font-medium inline-flex items-center gap-2 hover:bg-[#14B8A6] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{uploading ? 'Processing...' : 'Choose Document'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Interactive LaTeX Normalizer + Broken Reader Comparison */}
          <section
            id="translator"
            className="border-t border-[#F8FAFC]/10 bg-[#121A2D]/35 py-20"
          >
            <div className="max-w-[1280px] mx-auto px-6 md:px-10">
              <div className="max-w-2xl mb-10">
                <h2 className="font-display text-[28px] md:text-[38px] font-medium text-[#F8FAFC]">
                  LaTeX to Spoken English.{' '}
                  <span className="text-[#94A3B8]">Side-by-side comparison.</span>
                </h2>
                <p className="mt-3 text-[16px] leading-[1.6] text-[#94A3B8]">
                  See how BoloReader AI transforms difficult document content into clear,
                  readable, and spoken explanations.
                </p>
              </div>
              <LatexPlayground />
            </div>
          </section>

          {/* Document Analytics & Benchmark */}
          {docData && (
            <section id="analytics" className="border-t border-[#F8FAFC]/10 py-20">
              <div className="max-w-[1280px] mx-auto px-6 md:px-10">
                <div className="max-w-2xl mb-10">
                  <h2 className="font-display text-[28px] md:text-[38px] font-medium text-[#F8FAFC]">
                    Document Analytics &amp; Clarity Benchmark.
                  </h2>
                  <p className="mt-3 text-[16px] leading-[1.6] text-[#94A3B8]">
                    Real-time extraction telemetry from your uploaded document alongside Word
                    Error Rate benchmarks.
                  </p>
                </div>
                <AnalyticsSection data={docData} />
              </div>
            </section>
          )}

          {/* Dark Contrast Band: Architecture */}
          <section id="paper" className="bg-[#121A2D] text-[#F8FAFC] py-20">
            <div className="max-w-[1280px] mx-auto px-6 md:px-10 grid grid-cols-1 md:grid-cols-3 gap-10">
              <div>
                <p className="text-[13px] font-mono-num text-[#5EEAD4] mb-2">
                  01 / EXTRACTION
                </p>
                <h3 className="font-display text-[22px] font-medium">
                  Layout-Aware PDF Parsing
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#94A3B8]">
                  PyMuPDF extracts blocks cleanly, rejoins hyphenated academic columns,
                  and isolates mathematical segments from prose.
                </p>
              </div>

              <div>
                <p className="text-[13px] font-mono-num text-[#5EEAD4] mb-2">
                  02 / NORMALIZATION
                </p>
                <h3 className="font-display text-[22px] font-medium">
                  LaTeX to Spoken English
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#94A3B8]">
                  Translates powers, fractions, integrals, and Greek notation into natural
                  spoken English phrasing before audio synthesis.
                </p>
              </div>

              <div>
                <p className="text-[13px] font-mono-num text-[#5EEAD4] mb-2">
                  03 / SYNTHESIS
                </p>
                <h3 className="font-display text-[22px] font-medium">
                  Full-Book Neural Audio
                </h3>
                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#94A3B8]">
                  Streams neural voices (English &amp; Marathi) with live frequency
                  waveforms and chapter-based audiobook albums.
                </p>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="border-t border-[#F8FAFC]/10 bg-[#0B1020] py-9">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 flex flex-wrap items-center justify-between gap-4 text-[14px] text-[#94A3B8]">
          <span>BoloReader AI — Intelligent Reading &amp; Audio Studio</span>
          <span className="font-mono-num">FastAPI · PyMuPDF · KaTeX · Edge-TTS</span>
        </div>
      </footer>
    </div>
  )
}

export default App
