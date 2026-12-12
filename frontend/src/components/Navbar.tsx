import { useState } from 'react'
import { Check, Menu, Palette, Upload, X } from 'lucide-react'
import type { ThemeMode } from '../App'
import type { AuthUser } from './AuthModal'

interface NavbarProps {
  activeView: 'studio' | 'library'
  theme: ThemeMode
  onThemeChange: (theme: ThemeMode) => void
  user: AuthUser | null
  onAccountClick: () => void
  onNavigate: (view: 'studio' | 'library', sectionId?: string) => void
  onUploadClick: () => void
  uploading: boolean
}

export function Navbar({
  activeView,
  theme,
  onThemeChange,
  user,
  onAccountClick,
  onNavigate,
  onUploadClick,
  uploading,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLink = (view: 'studio' | 'library', sectionId?: string) => {
    setMobileOpen(false)
    onNavigate(view, sectionId)
  }

  return (
    <header className="fixed inset-x-0 top-4 z-30 px-4 pointer-events-none">
      <div className="pointer-events-auto max-w-[780px] mx-auto h-14 px-3.5 md:px-4 rounded-full bg-[#121A2D]/94 backdrop-blur-md border border-white/12 shadow-[0_14px_38px_-12px_rgba(11,16,32,0.45)] flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Geometric mark + brand */}
        <button
          type="button"
          onClick={() => handleLink('studio', 'top')}
          className="pl-2 flex items-center gap-2.5 text-[#F8FAFC] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="8.5" stroke="#14B8A6" strokeWidth="2.1" />
            <circle cx="12" cy="12" r="3.4" fill="#5EEAD4" />
          </svg>
          <span className="font-display text-[16px] font-semibold tracking-tight whitespace-nowrap">
            BoloReader AI
          </span>
        </button>

        {/* Center: Clean links */}
        <nav aria-label="Main" className="hidden md:flex items-center gap-6">
          <button
            type="button"
            onClick={() => handleLink('studio', 'studio')}
            className={`text-[14px] font-medium transition-colors cursor-pointer ${
              activeView === 'studio'
                ? 'text-white'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Studio
          </button>
          <button type="button" onClick={onAccountClick} className="hidden h-9 max-w-[130px] items-center truncate rounded-full border border-white/15 px-3 text-[12px] font-medium text-[#F8FAFC] transition hover:border-[#14B8A6] sm:inline-flex">
            {user ? user.name : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => handleLink('library')}
            className={`text-[14px] font-medium transition-colors cursor-pointer ${
              activeView === 'library'
                ? 'text-white'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => handleLink('studio', 'translator')}
            className="text-[14px] font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
          >
            Translator
          </button>
          <button
            type="button"
            onClick={() => handleLink('studio', 'analytics')}
            className="text-[14px] font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => handleLink('studio', 'paper')}
            className="text-[14px] font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
          >
            Reader
          </button>
        </nav>

        {/* Right: Bright White Pill CTA */}
        <div className="flex items-center gap-2">
          <label className="relative hidden sm:block">
            <span className="sr-only">Choose theme</span>
            <Palette className="pointer-events-none absolute left-3 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <select
              aria-label="Choose theme"
              value={theme}
              onChange={(event) => onThemeChange(event.target.value as ThemeMode)}
              className="h-9 appearance-none rounded-full border border-white/15 bg-[#18233A] pl-8 pr-3 text-[12px] font-medium text-[#F8FAFC] outline-none transition-colors hover:border-[#14B8A6] focus:border-[#14B8A6]"
            >
              <option value="midnight">Midnight</option>
              <option value="classic">Classic</option>
              <option value="sepia">Library</option>
            </select>
          </label>
          <button
            type="button"
            onClick={onUploadClick}
            disabled={uploading}
            className="h-9 px-4 rounded-full bg-[#14B8A6] text-[#07111F] text-[13.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#5EEAD4] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Reading...' : 'Upload Document'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Menu"
            className="md:hidden h-9 w-9 rounded-full border border-white/15 inline-flex items-center justify-center text-[#F8FAFC]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="pointer-events-auto md:hidden max-w-[780px] mx-auto mt-2 rounded-[20px] bg-[#121A2D]/96 backdrop-blur-md border border-white/12 px-5 py-3 flex flex-col divide-y divide-white/10 text-[15px] font-medium text-[#F8FAFC]">
          <button type="button" className="text-left min-h-[44px] flex items-center" onClick={() => handleLink('studio', 'studio')}>
            Studio
          </button>
          <button type="button" className="text-left min-h-[44px] flex items-center" onClick={() => handleLink('library')}>
            Library
          </button>
          <button type="button" className="text-left min-h-[44px] flex items-center" onClick={() => handleLink('studio', 'translator')}>
            Translator
          </button>
          <button type="button" className="text-left min-h-[44px] flex items-center" onClick={() => handleLink('studio', 'analytics')}>
            Analytics
          </button>
          <button type="button" className="text-left min-h-[44px] flex items-center" onClick={() => handleLink('studio', 'paper')}>
            Reader
          </button>
          <div className="flex items-center gap-2 py-3 text-[#94A3B8]">
            <Palette className="h-4 w-4" />
            <span>Theme</span>
            <div className="ml-auto flex items-center gap-1">
              {(['midnight', 'classic', 'sepia'] as ThemeMode[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={`Use ${option} theme`}
                  onClick={() => onThemeChange(option)}
                  className="h-7 rounded-full border border-white/15 px-2 text-[11px] capitalize text-[#F8FAFC] hover:border-[#14B8A6]"
                >
                  {theme === option ? <Check className="inline h-3 w-3" /> : option}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
