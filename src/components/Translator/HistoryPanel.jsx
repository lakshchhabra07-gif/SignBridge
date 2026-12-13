import { useState } from 'react'
import { toast } from 'react-hot-toast'
import {
  Trash2,
  FileJson,
  FileSpreadsheet,
  History as HistoryIcon,
  Inbox,
  Search,
} from 'lucide-react'
import { useSignBridge } from '../../store/useSignBridge'
import { downloadCsv, downloadJson, formatDate } from '../../lib/storage'

export function HistoryPanel() {
  const history = useSignBridge((s) => s.history)
  const clearHistory = useSignBridge((s) => s.clearHistory)
  const removeHistory = useSignBridge((s) => s.removeHistory)
  const sourceFilter = useSignBridge((s) => s.historySourceFilter)
  const setSourceFilter = useSignBridge((s) => s.setHistorySourceFilter)
  const [search, setSearch] = useState('')
  const filteredHistory = history.filter((item) => {
    if (sourceFilter !== 'all' && item.source !== sourceFilter) return false
    const query = search.trim().toLowerCase()
    if (!query) return true
    return item.name.toLowerCase().includes(query)
      || item.source.toLowerCase().includes(query)
  })

  const handleExportCsv = () => {
    if (filteredHistory.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    downloadCsv(
      `signbridge-history-${Date.now()}.csv`,
      filteredHistory.map((h) => ({
        time: formatDate(h.timestamp),
        gesture: h.name,
        source: h.source,
      })),
    )
    toast.success('History exported as CSV.')
  }

  const handleExportJson = () => {
    if (filteredHistory.length === 0) {
      toast.error('Nothing to export yet.')
      return
    }
    downloadJson(`signbridge-history-${Date.now()}.json`, filteredHistory)
    toast.success('History exported as JSON.')
  }

  const handleClear = () => {
    if (history.length === 0) return
    if (!window.confirm('Clear all translation history?')) return
    clearHistory()
    toast.success('History cleared.')
  }

  const sourceBadge = (source) => {
    if (source === 'voice')
      return <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">🎙️ voice</span>
    if (source === 'conversation')
      return <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">💬 conversation</span>
    if (source === 'text')
      return <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">⌨️ text</span>
    return <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">🖐️ sign</span>
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HistoryIcon className="h-5 w-5 text-brand" />
              <h3 className="font-head text-base font-semibold">Full session history</h3>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                {filteredHistory.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportCsv}
                className="flex h-8 items-center rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted"
              >
                <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                CSV
              </button>
              <button
                onClick={handleExportJson}
                className="flex h-8 items-center rounded-lg border border-border px-3 text-xs font-medium hover:bg-muted"
              >
                <FileJson className="mr-1.5 h-3.5 w-3.5" />
                JSON
              </button>
              <button
                onClick={handleClear}
                disabled={history.length === 0}
                className="flex h-8 items-center rounded-lg border border-border px-3 text-xs font-medium text-red-600 hover:bg-red-500/10 disabled:opacity-50"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            <div className="relative min-w-[12rem] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search history by text…"
                className="h-9 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm"
              />
            </div>
            <select
              aria-label="Filter history source"
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="all">All sources</option>
              <option value="sign">Sign</option>
              <option value="text">Text</option>
              <option value="voice">Voice</option>
              <option value="conversation">Conversation</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Inbox className="h-10 w-10 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {history.length === 0
                  ? <>Nothing translated yet this session.<br />Start the camera or type a phrase to begin.</>
                  : 'No history entries match your search.'}
              </p>
            </div>
          ) : (
            <div className="h-[460px] overflow-y-auto pr-3 sb-scroll">
              <ul className="space-y-1">
                {filteredHistory.map((item) => (
                  <li
                    key={item.id}
                    className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.emoji && <span className="text-lg">{item.emoji}</span>}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(item.timestamp)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {sourceBadge(item.source)}
                      <button
                        onClick={() => removeHistory(item.id)}
                        className="opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove from history"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-red-600" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-3 font-head text-sm font-semibold">About history</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Every translated gesture, typed phrase, or spoken transcript is logged
          here with a timestamp and source tag. Use the export buttons to
          download your session as a CSV (for spreadsheets) or JSON (for
          programmatic use).
        </p>

        <div className="mt-4 space-y-2 rounded-lg bg-muted/40 p-4 text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Total entries</span>
            <span className="font-mono text-foreground">{filteredHistory.length}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Sign entries</span>
            <span className="font-mono text-foreground">
              {filteredHistory.filter((h) => h.source === 'sign').length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Text entries</span>
            <span className="font-mono text-foreground">
              {filteredHistory.filter((h) => h.source === 'text').length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Voice entries</span>
            <span className="font-mono text-foreground">
              {filteredHistory.filter((h) => h.source === 'voice').length}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Conversation entries</span>
            <span className="font-mono text-foreground">
              {filteredHistory.filter((h) => h.source === 'conversation').length}
            </span>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          History is saved to your signed-in account and remains available after
          logout and page refresh.
        </p>
      </div>
    </div>
  )
}
