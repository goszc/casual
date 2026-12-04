import { useEffect, useState } from "react"
import { RefreshCw, Sparkles, WifiOff } from "./components/Glyphs"
import { useCasual } from "./store"
import { Login, Sidebar, StatusBar, Toasts, Topbar } from "./components/Chrome"
import { Thread } from "./components/Thread"
import { Composer } from "./components/Composer"
import { SessionRail } from "./components/SessionRail"
import { MediaSheet } from "./components/MediaSheet"
import { AgentDialog, CommandPalette, ContextSheet, CostSheet, GitHubSheet, SettingsSheet } from "./components/Dialogs"

export default function App() {
  const {
    ready,
    bootError,
    authed,
    agents,
    agentId,
    chats,
    chatId,
    messages,
    live,
    running,
    permissions,
    activeAgent,
    activeChat,
    loadingChat,
    newChat,
    boot,
  } = useCasual()

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [agentDialog, setAgentDialog] = useState<{ open: boolean; id: string | null }>({ open: false, id: null })
  const [contextOpen, setContextOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [costOpen, setCostOpen] = useState(false)
  const [githubOpen, setGithubOpen] = useState(false)
  const [mediaOpen, setMediaOpen] = useState(false)
  const [railOpen, setRailOpen] = useState(() => {
    try {
      return localStorage.getItem("casual.rail") !== "0"
    } catch {
      return true
    }
  })
  const [seed, setSeed] = useState<{ text: string; id: number } | null>(null)

  function toggleRail() {
    setRailOpen((value) => {
      const next = !value
      try {
        localStorage.setItem("casual.rail", next ? "1" : "0")
      } catch {
        // storage is optional
      }
      return next
    })
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setPaletteOpen((value) => !value)
      } else if (mod && event.key.toLowerCase() === "b") {
        event.preventDefault()
        setSidebarOpen((value) => !value)
      } else if (mod && event.key === ",") {
        event.preventDefault()
        setSettingsOpen(true)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  if (!ready) {
    return (
      <div className="login">
        <div className="login__card" aria-busy="true">
          <div className="login__mark" aria-hidden="true">
            <span />
          </div>
          <h1 className="login__title">Casual</h1>
          <p className="login__lead">Abrindo o estúdio…</p>
          <div className="skeleton" style={{ width: "70%" }} />
          <div className="skeleton" style={{ width: "92%" }} />
          <div className="skeleton" style={{ width: "54%" }} />
        </div>
      </div>
    )
  }

  if (bootError) {
    return (
      <div className="center-state" style={{ minHeight: "100dvh" }}>
        <div className="center-state__card">
          <div className="center-state__icon">
            <WifiOff />
          </div>
          <h2>Não consegui falar com o OpenCode</h2>
          <p>{bootError}</p>
          <p className="sheet__note">
            O servidor do Casual está em <code>localhost:8787</code> e espera o OpenCode em <code>127.0.0.1:28894</code>.
          </p>
          <button type="button" className="btn btn--primary" onClick={() => void boot()}>
            <RefreshCw /> Tentar de novo
          </button>
        </div>
      </div>
    )
  }

  if (!authed) return <Login />

  return (
    <div className="app">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={() => {
          void newChat()
          setSidebarOpen(false)
        }}
        onEditAgent={(id) => setAgentDialog({ open: true, id })}
        onOpenContext={() => setContextOpen(true)}
        onOpenCosts={() => setCostOpen(true)}
        onOpenGithub={() => setGithubOpen(true)}
        onOpenMedia={() => setMediaOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
      />
      <main className="main">
        <Topbar
          onMenu={() => setSidebarOpen(true)}
          railOpen={railOpen}
          onToggleRail={toggleRail}
        />
        <div className="main__body">
          <div className="conversation">
            <Thread
              agent={activeAgent}
              chat={activeChat}
              messages={messages}
              live={live}
              running={running}
              loading={loadingChat}
              permissions={permissions}
              onSuggestion={(text) => setSeed({ text, id: Date.now() })}
              onOpenContext={() => setContextOpen(true)}
            />
            <Composer seed={seed} onOpenMedia={() => setMediaOpen(true)} />
          </div>
          <SessionRail
            open={railOpen}
            onClose={() => {
              setRailOpen(false)
              try {
                localStorage.setItem("casual.rail", "0")
              } catch {
                // storage is optional
              }
            }}
            onOpenCosts={() => setCostOpen(true)}
            onOpenGithub={() => setGithubOpen(true)}
          />
        </div>
        <StatusBar />
      </main>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNewChat={() => void newChat()}
        onOpenContext={() => setContextOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenCosts={() => setCostOpen(true)}
        onOpenGithub={() => setGithubOpen(true)}
        onOpenMedia={() => setMediaOpen(true)}
        onEditAgent={(id) => setAgentDialog({ open: true, id })}
      />
      <AgentDialog
        open={agentDialog.open}
        agentId={agentDialog.id}
        onClose={() => setAgentDialog({ open: false, id: null })}
      />
      <ContextSheet open={contextOpen} onClose={() => setContextOpen(false)} />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CostSheet open={costOpen} onClose={() => setCostOpen(false)} />
      <GitHubSheet open={githubOpen} onClose={() => setGithubOpen(false)} />
      <MediaSheet
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onUse={(text) => setSeed({ text, id: Date.now() })}
      />
      <Toasts />
    </div>
  )
}
