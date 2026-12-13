import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { Star, Trash2, Volume2, Plus, Search, Pencil, Check, X, Copy } from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { speak } from '../../lib/speech'

const CATEGORIES = ['All', 'General', 'Greeting', 'Emergency', 'Question', 'Custom']

export function SavedPhrases() {
  const phrases = useSignBridge((s) => s.phrases)
  const addPhrase = useSignBridge((s) => s.addPhrase)
  const removePhrase = useSignBridge((s) => s.removePhrase)
  const updatePhrase = useSignBridge((s) => s.updatePhrase)
  const settings = useSignBridge((s) => s.settings)

  const [newText, setNewText] = useState('')
  const [newCategory, setNewCategory] = useState('General')
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')

  const handleAdd = () => {
    const text = newText.trim()
    if (!text) {
      toast.error('Type a phrase first.')
      return
    }
    addPhrase(text, newCategory)
    setNewText('')
    toast.success('Phrase saved.')
  }

  const handlePlay = (text) => {
    speak(text, {
      rate: settings.speechRate,
      pitch: settings.speechPitch,
      lang: settings.speechLang,
      voiceURI: settings.voiceURI,
    })
  }

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Phrase copied.')
    } catch {
      toast.error('Copy is unavailable in this browser.')
    }
  }

  const filtered = phrases.filter((p) => {
    if (filter !== 'All' && p.category !== filter) return false
    if (search && !p.text.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-1 font-head text-base font-semibold">Add a phrase</h3>
        <p className="mb-4 text-xs text-muted-foreground">
          Save phrases you use often so they're one tap away.
        </p>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="newPhrase" className="text-sm font-semibold">
              Phrase
            </label>
            <input
              id="newPhrase"
              placeholder="e.g. Can you repeat that?"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="newCategory" className="text-sm font-semibold">
              Category
            </label>
            <select
              id="newCategory"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleAdd}
            className="flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand to-brand-deep text-sm font-semibold text-white shadow-md shadow-brand/30 hover:shadow-lg hover:shadow-brand/40"
          >
            <Plus className="mr-2 h-4 w-4" /> Save phrase
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-head text-base font-semibold">
            <Star className="h-4 w-4 text-brand" /> Saved phrases
            <span className="text-xs text-muted-foreground">({filtered.length})</span>
          </h3>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 w-40 rounded-md border border-border bg-background pl-8 pr-3 text-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === c
                  ? 'bg-brand text-white'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Star className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              No saved phrases yet. Add one to get started.
            </p>
          </div>
        ) : (
          <div className="h-[460px] overflow-y-auto pr-3 sb-scroll">
            <ul className="space-y-2">
              {filtered.map((p) => (
                <li
                  key={p.id}
                  className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    {editingId === p.id ? (
                      <input
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editText.trim()) {
                            updatePhrase(p.id, editText)
                            setEditingId(null)
                            toast.success('Phrase updated.')
                          }
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        className="h-8 w-full rounded-md border border-brand bg-background px-2 text-sm"
                        autoFocus
                      />
                    ) : (
                      <>
                        <p className="truncate text-sm font-medium">{p.text}</p>
                        <p className="text-xs text-muted-foreground">{p.category}</p>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {editingId === p.id ? (
                      <>
                        <button
                          onClick={() => {
                            if (!editText.trim()) return
                            updatePhrase(p.id, editText)
                            setEditingId(null)
                            toast.success('Phrase updated.')
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-teal-600 hover:bg-teal-500/10"
                          aria-label="Save phrase"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                          aria-label="Cancel editing"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingId(p.id)
                          setEditText(p.text)
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-brand-soft hover:text-brand-deep"
                        aria-label="Edit phrase"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => handleCopy(p.text)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                      aria-label="Copy phrase"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handlePlay(p.text)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-brand-deep hover:bg-brand hover:text-white"
                      aria-label="Play phrase"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => removePhrase(p.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-red-500/10 hover:text-red-600"
                      aria-label="Delete phrase"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
