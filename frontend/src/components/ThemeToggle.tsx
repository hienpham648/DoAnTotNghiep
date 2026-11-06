import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { getTheme, setTheme, type Theme } from '../lib/theme'

export default function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'

  return (
    <button
      type="button"
      onClick={() => { setTheme(next); setThemeState(next) }}
      title={label}
      className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
      <span className="sr-only">{label}</span>
    </button>
  )
}
