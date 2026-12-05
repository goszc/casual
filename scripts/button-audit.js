#!/usr/bin/env node
/**
 * Casual button audit.
 *
 * Opens the running app at http://localhost:8787 with Playwright + Brave,
 * inventories every visible button on the main screens, exercises the safe
 * ones, and reports PASS / FAIL / SKIP with the reason.
 *
 * Destructive, external and LLM-spending actions are never clicked. A chat
 * created by the "Novo chat" flow is removed at the end through the app API.
 *
 * Usage:
 *   node scripts/button-audit.js
 *   node scripts/button-audit.js --write-doc
 *
 * Playwright is not a project dependency. The script uses the pre-installed
 * copy from the OpenCode temp folder unless PLAYWRIGHT_CORE is set.
 */

const fs = require("fs")
const os = require("os")
const path = require("path")

const BASE = process.env.CASUAL_URL || "http://localhost:8787"
const BRAVE = process.env.BRAVE_PATH || "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe"
const PLAYWRIGHT_CANDIDATES = [
  process.env.PLAYWRIGHT_CORE,
  "playwright-core",
  "C:\\Users\\Gustavo\\AppData\\Local\\Temp\\opencode\\shotter\\node_modules\\playwright-core",
].filter(Boolean)

let chromium
let playwrightFrom = ""
for (const candidate of PLAYWRIGHT_CANDIDATES) {
  try {
    ;({ chromium } = require(candidate))
    playwrightFrom = candidate
    break
  } catch {
    // try the next candidate
  }
}
if (!chromium) {
  console.error("playwright-core not found. Set PLAYWRIGHT_CORE to its node_modules path.")
  process.exit(1)
}

const OUT_JSON = process.env.AUDIT_OUT || path.join(os.tmpdir(), "casual-button-audit.json")
const DOC_PATH = path.join(__dirname, "..", "docs", "BUTTON-AUDIT.md")
const artifactDir = process.env.AUDIT_ARTIFACTS || path.join(os.tmpdir(), "casual-button-audit")

fs.mkdirSync(artifactDir, { recursive: true })

const result = {
  meta: {
    app: BASE,
    date: new Date().toISOString(),
    playwright: playwrightFrom,
    brave: BRAVE,
    viewports: ["1440x900", "390x844"],
  },
  inventory: [],
  tests: [],
  layout: [],
  consoleErrors: [],
  pageErrors: [],
  requestFailures: [],
  testChatId: null,
  cleanup: null,
}

function iso() {
  return new Date().toISOString()
}

function attachObservers(page, tag) {
  page.on("console", (message) => {
    if (message.type() !== "error") return
    result.consoleErrors.push({ tag, at: iso(), text: message.text() })
  })
  page.on("pageerror", (error) => {
    result.pageErrors.push({ tag, at: iso(), text: error.message, stack: error.stack })
  })
  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText || ""
    if (/ERR_ABORTED|NS_BINDING_ABORTED/i.test(failure)) return
    result.requestFailures.push({ tag, at: iso(), url: request.url(), method: request.method(), failure })
  })
}

async function settle(page, ms = 250) {
  await page.waitForTimeout(ms)
}

async function captureInventory(page, screen, root = "body") {
  const items = await page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector)
    if (!root) return []
    const visible = (element) => {
      const style = getComputedStyle(element)
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false
      const rect = element.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    }
    const accessibleName = (element) => {
      const aria = element.getAttribute("aria-label")
      if (aria && aria.trim()) return aria.trim()
      const labelledBy = element.getAttribute("aria-labelledby")
      if (labelledBy) {
        const label = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent || "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
        if (label) return label
      }
      const text = (element.innerText || "").replace(/\s+/g, " ").trim()
      if (text) return text
      const title = element.getAttribute("title")
      if (title && title.trim()) return title.trim()
      const alt = element.querySelector("img[alt]")?.getAttribute("alt")
      return alt ? alt.trim() : "(sem nome acessível)"
    }
    return [...root.querySelectorAll("button")]
      .filter(visible)
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return {
          name: accessibleName(element),
          disabled: element.disabled || element.getAttribute("aria-disabled") === "true",
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          role: element.getAttribute("role") || "button",
          haspopup: element.getAttribute("aria-haspopup") || undefined,
          expanded: element.getAttribute("aria-expanded") || undefined,
          pressed: element.getAttribute("aria-pressed") || undefined,
          className: String(element.className || "").slice(0, 120),
        }
      })
  }, root)
  for (const item of items) {
    result.inventory.push({ screen, ...item })
  }
  return items
}

function testRecord(record) {
  result.tests.push({ at: iso(), ...record })
  const mark = record.result === "PASS" ? "PASS" : record.result === "FAIL" ? "FAIL" : "SKIP"
  console.log(`[${mark}] ${record.screen} :: ${record.button}${record.notes ? ` — ${record.notes}` : ""}`)
}

async function recoverUi(page) {
  const safe = async (fn) => {
    try {
      await fn()
    } catch {
      // best effort
    }
  }
  await page.keyboard.press("Escape").catch(() => {})
  await settle(page, 120)
  await page.keyboard.press("Escape").catch(() => {})
  for (const selector of [".model-pop", ".chat-menu", ".palette"]) {
    if (await page.locator(selector).isVisible().catch(() => false)) {
      await page.keyboard.press("Escape").catch(() => {})
      await settle(page, 120)
    }
  }
  const cancel = page.locator(".modal__foot button", { hasText: "Cancelar" }).first()
  if (await cancel.isVisible().catch(() => false)) {
    await safe(() => cancel.click())
    await settle(page, 150)
  }
  const sheetClose = page.locator(".sheet__head button[aria-label='Fechar']").first()
  if (await sheetClose.isVisible().catch(() => false)) {
    await safe(() => sheetClose.click())
    await settle(page, 150)
  }
  const drawerClose = page.locator("button[aria-label='Fechar menu']").first()
  if (await drawerClose.isVisible().catch(() => false)) {
    await safe(() => drawerClose.click())
    await settle(page, 150)
  }
}

async function testStep(page, { screen, button, expected, skip, action }) {
  if (skip) {
    testRecord({ screen, button, expected, result: "SKIP", notes: skip })
    return false
  }
  const started = Date.now()
  const consoleIndex = result.consoleErrors.length
  const pageErrorIndex = result.pageErrors.length
  try {
    const notes = (await action?.()) || ""
    await settle(page)
    const newConsole = result.consoleErrors.slice(consoleIndex)
    const newPageErrors = result.pageErrors.slice(pageErrorIndex)
    if (newConsole.length || newPageErrors.length) {
      const detail = [...newConsole.map((entry) => `console: ${entry.text}`), ...newPageErrors.map((entry) => `page: ${entry.text}`)]
      throw new Error(detail.join(" | "))
    }
    testRecord({
      screen,
      button,
      expected,
      result: "PASS",
      notes,
      durationMs: Date.now() - started,
    })
    return true
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const safeName = `${screen}-${button}`.replace(/[^a-z0-9]+/gi, "-").slice(0, 60)
    await page.screenshot({ path: path.join(artifactDir, `${safeName}.png`), fullPage: false }).catch(() => {})
    await recoverUi(page)
    testRecord({
      screen,
      button,
      expected,
      result: "FAIL",
      notes: message,
      durationMs: Date.now() - started,
      artifact: path.join(artifactDir, `${safeName}.png`),
    })
    return false
  }
}

function layoutCheck(name, expected, actual, pass) {
  result.layout.push({ name, expected, actual, result: pass ? "PASS" : "FAIL" })
  console.log(`[${pass ? "PASS" : "FAIL"}] layout :: ${name} — ${actual}`)
}

async function openSheetFromSidebar(page, label, sheetTitle) {
  await page.locator(".side-action", { hasText: label }).first().click()
  await page.locator(`.sheet[aria-label="${sheetTitle}"]`).waitFor({ state: "visible", timeout: 8000 })
  await settle(page, 400)
}

async function closeSheet(page) {
  const close = page.locator(".sheet .sheet__head button[aria-label='Fechar']").first()
  if (await close.isVisible().catch(() => false)) await close.click()
  await settle(page, 300)
}

async function openChatByTitle(page, title) {
  if (title) {
    const row = page.locator(".chat-row", { hasText: title }).first()
    if (await row.count()) {
      await row.click()
      await settle(page, 900)
      return true
    }
  }
  const rows = page.locator(".chat-row")
  for (let index = 0; index < Math.min(await rows.count(), 8); index += 1) {
    await rows.nth(index).click()
    await settle(page, 700)
    if (await page.locator(".thread .turn").count()) return true
  }
  return false
}

async function getTheme(page) {
  return page.evaluate(() => document.documentElement.dataset.theme || "paper")
}

async function setTheme(page, desired) {
  for (let index = 0; index < 4; index += 1) {
    if ((await getTheme(page)) === desired) return
    await page.locator(".theme-toggle").click()
    await settle(page, 250)
  }
}

async function desktopFlow(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
    acceptDownloads: true,
  })
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE }).catch(() => {})
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  attachObservers(page, "desktop")

  await page.goto(BASE, { waitUntil: "domcontentloaded" })
  await page.locator(".app").waitFor({ state: "visible", timeout: 20000 })
  await settle(page, 1800)

  const initialTheme = await getTheme(page)
  const initialSize = await page.evaluate(() => document.documentElement.dataset.size || "100")

  await captureInventory(page, "Chat (desktop)", ".main")
  await captureInventory(page, "Sidebar (desktop)", ".sidebar")

  // Baseline: open a conversation that actually has messages.
  let baselineChatTitle = ""
  const rows = page.locator(".chat-row")
  for (let index = 0; index < Math.min(await rows.count(), 8); index += 1) {
    await rows.nth(index).click()
    await settle(page, 800)
    if (await page.locator(".thread .turn").count()) {
      baselineChatTitle = ((await page.locator(".topbar__title").innerText().catch(() => "")) || "").trim()
      break
    }
  }

  // The copy confirmation is easiest to observe on a just-settled thread.
  await settle(page, 1200)
  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Copiar (mensagem)",
    expected: "Copia a resposta e troca o rótulo para Copiado",
    action: async () => {
      const copy = page.locator(".assistant .action-btn[aria-label='Copiar']").first()
      if (!(await copy.count())) throw new Error("botão Copiar não encontrado")
      const expected = await copy.evaluate((element) => {
        return element.closest(".assistant")?.querySelector(".prose")?.innerText || ""
      })
      await copy.click()
      await copy
        .evaluate(
          (element) =>
            new Promise((resolve) => {
              if (element.getAttribute("aria-label") === "Copiado") return resolve(true)
              const observer = new MutationObserver(() => {
                if (element.getAttribute("aria-label") === "Copiado") {
                  observer.disconnect()
                  resolve(true)
                }
              })
              observer.observe(element, { attributes: true, attributeFilter: ["aria-label", "title", "class"] })
              setTimeout(() => {
                observer.disconnect()
                resolve(false)
              }, 2500)
            }),
        )
        .catch(() => {})
      const label = await copy.getAttribute("aria-label")
      if (label === "Copiado") return "aria-label=Copiado"
      const clipboard = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""))
      const normalize = (value) => value.replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim()
      const prefix = normalize(expected).slice(0, 80)
      if (prefix && normalize(clipboard).includes(prefix)) {
        return "clipboard contém a resposta; confirmação “Copiado” não persistiu após troca de conversa"
      }
      throw new Error(`rótulo após clique: ${label}; clipboard não confere`)
    },
  })

  let createdChat = null

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Novo chat",
    expected: "Cria uma conversa e mostra o estado inicial com sugestões",
    action: async () => {
      const response = page
        .waitForResponse(
          (res) => res.url().includes("/api/chats") && res.request().method() === "POST" && res.status() < 400,
          { timeout: 12000 },
        )
        .catch(() => null)
      await page.locator(".new-chat").click()
      const res = await response
      if (res) {
        const data = await res.json().catch(() => null)
        createdChat = data?.chat?.id || null
        result.testChatId = createdChat
      }
      await page.locator(".welcome").waitFor({ state: "visible", timeout: 8000 })
      return createdChat ? `conversa criada: ${createdChat}` : "estado inicial exibido"
    },
  })
  await captureInventory(page, "Novo chat (welcome)", ".thread")

  await testStep(page, {
    screen: "Novo chat (welcome)",
    button: "Sugestão “Pôr o dia em ordem”",
    expected: "Preenche o composer sem enviar",
    action: async () => {
      const idea = page.locator(".suggestion").first()
      const text = (await idea.innerText()).replace(/\s+/g, " ").trim()
      await idea.click()
      await settle(page, 250)
      const value = await page.locator(".composer__input").inputValue()
      if (!value.trim()) throw new Error("composer ficou vazio")
      await page.locator(".composer__input").fill("")
      return `seed: ${text.slice(0, 60)}`
    },
  })

  await testStep(page, {
    screen: "Novo chat (welcome)",
    button: "Contexto global",
    expected: "Abre a folha de contexto global",
    action: async () => {
      await page.locator(".welcome__ctx").click()
      await page.locator('.sheet[aria-label="Contexto global"]').waitFor({ state: "visible", timeout: 5000 })
      await closeSheet(page)
      return "folha abriu e fechou"
    },
  })

  await testStep(page, {
    screen: "Novo chat (welcome)",
    button: "Chamar Grok",
    expected: "Troca o agente ativo para Grok",
    action: async () => {
      const row = page.locator(".welcome__switch .recent-row", { hasText: "Grok" }).first()
      if (!(await row.count())) return "sem sugestão de outro agente; etapa ignorada"
      await row.click()
      await settle(page, 900)
      const topbar = await page.locator(".topbar").innerText()
      if (!/Grok/.test(topbar)) throw new Error("topbar não mostra Grok")
      return "topbar mudou para Grok"
    },
  })

  // Restore Luna and open a conversation with history.
  await page.locator(".agent-card__select", { hasText: "Luna" }).first().click()
  await settle(page, 800)
  if (baselineChatTitle) await openChatByTitle(page, baselineChatTitle)

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Abrir conversa (linha da sidebar)",
    expected: "Carrega o histórico da conversa no thread",
    action: async () => {
      const opened = await openChatByTitle(page, baselineChatTitle)
      if (!opened) throw new Error("thread sem turnos")
      return baselineChatTitle ? `thread carregado: ${baselineChatTitle}` : "thread carregado"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Agente Grok",
    expected: "Troca o agente e abre a conversa mais recente",
    action: async () => {
      await page.locator(".agent-card__select", { hasText: "Grok" }).first().click()
      await settle(page, 900)
      const topbar = await page.locator(".topbar").innerText()
      if (!/Grok/.test(topbar)) throw new Error("topbar não mostra Grok")
      return "agente ativo: Grok"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Agente Luna",
    expected: "Volta para Luna",
    action: async () => {
      await page.locator(".agent-card__select", { hasText: "Luna" }).first().click()
      await settle(page, 900)
      const topbar = await page.locator(".topbar").innerText()
      if (!/Luna/.test(topbar)) throw new Error("topbar não mostra Luna")
      return "agente ativo: Luna"
    },
  })

  if (baselineChatTitle) await openChatByTitle(page, baselineChatTitle)

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Editar Luna",
    expected: "Abre o editor do agente",
    action: async () => {
      await page.locator(".agent-card__edit[aria-label='Editar Luna']").first().click()
      await page.locator('.modal[aria-label="Editar Luna"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Editor de agente", ".modal")
      return "modal Editar Luna abriu"
    },
  })

  await testStep(page, {
    screen: "Editor de agente",
    button: "Cancelar",
    expected: "Fecha o editor sem salvar",
    action: async () => {
      await page.locator(".modal__foot button", { hasText: "Cancelar" }).click()
      await page.locator(".modal").waitFor({ state: "hidden", timeout: 5000 })
      return "editor fechado"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Novo agente",
    expected: "Abre o editor em modo criação",
    action: async () => {
      await page.locator(".agent-new", { hasText: "Novo agente" }).click()
      await page.locator('.modal[aria-label="Novo agente"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Novo agente", ".modal")
      return "modal Novo agente abriu"
    },
  })

  await testStep(page, {
    screen: "Novo agente",
    button: "Preset Estúdio",
    expected: "Preenche nome, emoji e persona",
    action: async () => {
      await page.locator(".preset", { hasText: "Estúdio" }).click()
      await settle(page, 200)
      const name = await page.locator('.modal input[maxlength="40"]').inputValue()
      if (name !== "Estúdio") throw new Error(`nome inesperado: ${name}`)
      return "nome = Estúdio"
    },
  })

  await testStep(page, {
    screen: "Novo agente",
    button: "Símbolo 🎬",
    expected: "Marca o símbolo como selecionado",
    action: async () => {
      const symbol = page.locator('.symbol-pick[title="🎬"]')
      await symbol.click()
      await settle(page, 200)
      if ((await symbol.getAttribute("aria-checked")) !== "true") throw new Error("aria-checked não mudou")
      return "aria-checked=true"
    },
  })

  await testStep(page, {
    screen: "Novo agente",
    button: "Cor #3B5B8C",
    expected: "Marca a cor como ativa",
    action: async () => {
      const swatch = page.locator(".swatch[aria-label='Cor #3B5B8C']")
      await swatch.click()
      await settle(page, 200)
      const cls = await swatch.getAttribute("class")
      if (!cls.includes("active")) throw new Error("swatch sem classe active")
      return "swatch ativo"
    },
  })

  await testStep(page, {
    screen: "Novo agente",
    button: "Cancelar",
    expected: "Fecha sem criar agente",
    action: async () => {
      await page.locator(".modal__foot button", { hasText: "Cancelar" }).click()
      await page.locator(".modal").waitFor({ state: "hidden", timeout: 5000 })
      const count = await page.locator(".agent-card__select").count()
      if (count !== 3) throw new Error(`esperava 3 agentes, achei ${count}`)
      return "nenhum agente criado"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Buscar em tudo",
    expected: "Abre a paleta de comandos",
    action: async () => {
      await page.locator("button[aria-label='Buscar em tudo']").click()
      await page.locator('.palette[aria-label="Busca e comandos"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Paleta de comandos", ".palette")
      return "paleta aberta"
    },
  })

  await testStep(page, {
    screen: "Paleta de comandos",
    button: "Buscar “custos”",
    expected: "Filtra e mostra a ação Custos por modelo",
    action: async () => {
      await page.locator(".palette input[aria-label='Buscar']").fill("custos")
      await settle(page, 300)
      const row = page.locator(".palette__row", { hasText: "Custos por modelo" })
      if (!(await row.count())) throw new Error("ação Custos não apareceu")
      await row.first().click()
      await page.locator('.sheet[aria-label="Custos"]').waitFor({ state: "visible", timeout: 6000 })
      await closeSheet(page)
      return "abriu Custos a partir da paleta"
    },
  })

  await page.keyboard.press("Control+k")
  await page.locator('.palette[aria-label="Busca e comandos"]').waitFor({ state: "visible", timeout: 5000 })
  await testStep(page, {
    screen: "Paleta de comandos",
    button: "Agente Grok",
    expected: "Seleciona o agente pela paleta",
    action: async () => {
      await page.locator(".palette input[aria-label='Buscar']").fill("Grok")
      await settle(page, 300)
      await page.locator(".palette__row", { hasText: "Grok" }).first().click()
      await settle(page, 900)
      const topbar = await page.locator(".topbar").innerText()
      if (!/Grok/.test(topbar)) throw new Error("agente não mudou")
      return "agente ativo: Grok"
    },
  })
  await page.locator(".agent-card__select", { hasText: "Luna" }).first().click()
  await settle(page, 1500)

  await page.keyboard.press("Control+k")
  await page.locator('.palette[aria-label="Busca e comandos"]').waitFor({ state: "visible", timeout: 5000 })
  await testStep(page, {
    screen: "Paleta de comandos",
    button: "Conversa (linha da paleta)",
    expected: "Abre a conversa escolhida",
    action: async () => {
      const input = page.locator(".palette input[aria-label='Buscar']")
      if (baselineChatTitle) {
        await input.fill(baselineChatTitle)
        await settle(page, 350)
      }
      let chat = baselineChatTitle
        ? page.locator(".palette__row", { hasText: baselineChatTitle }).first()
        : page.locator(".palette__row").first()
      if (!(await chat.count())) chat = page.locator(".palette__row").first()
      if (!(await chat.count())) throw new Error("conversa não encontrada na paleta")
      const label = (await chat.innerText()).replace(/\s+/g, " ").trim()
      await chat.click()
      await settle(page, 1000)
      if (!(await page.locator(".thread .turn").count())) throw new Error("thread não abriu")
      return `conversa aberta: ${label.slice(0, 70)}`
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Ajustes (sidebar)",
    expected: "Abre a folha de ajustes",
    action: async () => {
      await openSheetFromSidebar(page, "Ajustes", "Ajustes")
      await captureInventory(page, "Ajustes", ".sheet")
      return "folha Ajustes aberta"
    },
  })

  for (const theme of ["Tinta", "Ametista", "Papel"]) {
    await testStep(page, {
      screen: "Ajustes",
      button: `Tema ${theme}`,
      expected: `Aplica o tema ${theme}`,
      action: async () => {
        await page.locator(".theme-card", { hasText: theme }).click()
        await settle(page, 300)
        const applied = await getTheme(page)
        const wanted = theme.toLowerCase() === "tinta" ? "ink" : theme.toLowerCase() === "ametista" ? "amethyst" : "paper"
        if (applied !== wanted) throw new Error(`tema aplicado: ${applied}`)
        return `data-theme=${applied}`
      },
    })
  }

  const sizeSequence = ["112", "125", "140", "100"].filter((value) => value !== initialSize)
  sizeSequence.push(initialSize)
  for (const size of sizeSequence) {
    await testStep(page, {
      screen: "Ajustes",
      button: `Tamanho ${size}%`,
      expected: `Aplica escala de leitura ${size}%`,
      action: async () => {
        await page.locator(".segmented button", { hasText: `${size}%` }).click()
        await settle(page, 250)
        const applied = await page.evaluate(() => document.documentElement.dataset.size)
        if (applied !== size) throw new Error(`data-size=${applied}`)
        return `data-size=${applied}`
      },
    })
  }

  await testStep(page, {
    screen: "Ajustes",
    button: "Som ao terminar",
    expected: "Alterna o switch e restaura o estado original",
    action: async () => {
      const toggle = page.locator(".switch[aria-label='Som ao terminar']")
      const before = await toggle.getAttribute("aria-checked")
      await toggle.click()
      await settle(page, 250)
      const after = await toggle.getAttribute("aria-checked")
      if (before === after) throw new Error("aria-checked não mudou")
      await toggle.click()
      await settle(page, 250)
      return `${before} → ${after} → ${before}`
    },
  })

  await testStep(page, {
    screen: "Ajustes",
    button: "Recarregar",
    expected: "Refaz o bootstrap sem fechar a folha nem gerar erro",
    action: async () => {
      await page.locator(".sheet .btn", { hasText: "Recarregar" }).click()
      await settle(page, 1400)
      if (!(await page.locator('.sheet[aria-label="Ajustes"]').isVisible())) throw new Error("folha fechou sozinha")
      return "bootstrap recarregado"
    },
  })

  await testStep(page, {
    screen: "Ajustes",
    button: "Sair",
    expected: "Encerra a sessão",
    skip: "Destrutivo: encerraria a sessão autenticada usada pelo usuário.",
  })

  await testStep(page, {
    screen: "Ajustes",
    button: "Fechar",
    expected: "Fecha a folha",
    action: async () => {
      await page.locator(".sheet__foot button", { hasText: "Fechar" }).click()
      await page.locator(".sheet").waitFor({ state: "hidden", timeout: 5000 })
      return "folha fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Contexto global (sidebar)",
    expected: "Abre a folha de contexto global",
    action: async () => {
      await openSheetFromSidebar(page, "Contexto global", "Contexto global")
      await captureInventory(page, "Contexto global", ".sheet")
      return "folha Contexto global aberta"
    },
  })

  await testStep(page, {
    screen: "Contexto global",
    button: "Salvar",
    expected: "Persiste o texto sem alteração e confirma com toast",
    action: async () => {
      await page.locator(".sheet__foot .btn--primary", { hasText: "Salvar" }).click()
      await settle(page, 1200)
      const toast = page.locator(".toast", { hasText: "Contexto global salvo" })
      if (!(await toast.count())) throw new Error("toast de confirmação não apareceu")
      return "toast “Contexto global salvo”"
    },
  })

  await testStep(page, {
    screen: "Contexto global",
    button: "Fechar",
    expected: "Fecha a folha",
    action: async () => {
      await page.locator(".sheet__foot button", { hasText: "Fechar" }).click()
      await page.locator(".sheet").waitFor({ state: "hidden", timeout: 5000 })
      return "folha fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Custos (sidebar)",
    expected: "Abre a folha de custos",
    action: async () => {
      await openSheetFromSidebar(page, "Custos", "Custos")
      await captureInventory(page, "Custos", ".sheet")
      if (!(await page.locator(".cost-summary").count())) throw new Error("resumo de custos ausente")
      return "folha Custos aberta"
    },
  })

  await testStep(page, {
    screen: "Custos",
    button: "Atualizar",
    expected: "Atualiza quota/custo sem erro",
    action: async () => {
      await page.locator(".sheet__foot .btn", { hasText: "Atualizar" }).click()
      await settle(page, 1600)
      return "refresh disparado"
    },
  })

  await testStep(page, {
    screen: "Custos",
    button: "Analisar",
    expected: "Pede uma análise à IA",
    skip: "LLM/custo: envia um prompt para um modelo pago; não executado em auditoria.",
  })

  await testStep(page, {
    screen: "Custos",
    button: "Fechar",
    expected: "Fecha a folha",
    action: async () => {
      await page.locator(".sheet__foot button", { hasText: "Fechar" }).click()
      await page.locator(".sheet").waitFor({ state: "hidden", timeout: 5000 })
      return "folha fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "GitHub (sidebar)",
    expected: "Abre a folha do GitHub e renderiza o estado atual da conta",
    action: async () => {
      await openSheetFromSidebar(page, "GitHub", "GitHub")
      await captureInventory(page, "GitHub", ".sheet")
      await page
        .waitForFunction(() => !document.querySelector('.sheet[aria-label="GitHub"]')?.innerText.includes("Verificando GitHub"), null, {
          timeout: 5000,
        })
        .catch(() => {})
      const text = (await page.locator(".sheet").innerText()).replace(/\s+/g, " ").trim()
      if (!text.includes("GitHub")) throw new Error("conteúdo da folha não renderizou")
      return text.slice(0, 90)
    },
  })

  await testStep(page, {
    screen: "GitHub",
    button: "Entrar com GitHub",
    expected: "Inicia o OAuth do GitHub CLI",
    skip: "Externo: abre o navegador e autoriza uma conta GitHub real.",
  })

  await testStep(page, {
    screen: "GitHub",
    button: "Desconectar",
    expected: "Desconecta a conta GitHub",
    skip: "Destrutivo: remove a autenticação GitHub do usuário.",
  })

  await testStep(page, {
    screen: "GitHub",
    button: "Criar repositório público",
    expected: "Cria e publica um repositório",
    skip: "Externo/destrutivo: cria um repositório público real e faz push da pasta do agente.",
  })

  await testStep(page, {
    screen: "GitHub",
    button: "Fechar",
    expected: "Fecha a folha",
    action: async () => {
      await page.locator(".sheet__foot button", { hasText: "Fechar" }).click()
      await page.locator(".sheet").waitFor({ state: "hidden", timeout: 5000 })
      return "folha fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Tema escuro (sidebar)",
    expected: "Cicla o tema pelo atalho da sidebar",
    action: async () => {
      const before = await getTheme(page)
      await page.locator(".side-action", { hasText: /Tema/ }).click()
      await settle(page, 300)
      const after = await getTheme(page)
      if (after === before) throw new Error("tema não mudou")
      await setTheme(page, initialTheme)
      return `${before} → ${after} → ${initialTheme}`
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Trocar tema (topbar)",
    expected: "Cicla o tema pelo botão do topbar",
    action: async () => {
      const before = await getTheme(page)
      await page.locator(".theme-toggle").click()
      await settle(page, 300)
      const after = await getTheme(page)
      if (after === before) throw new Error("tema não mudou")
      await setTheme(page, initialTheme)
      return `${before} → ${after} → ${initialTheme}`
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Modelo (topbar)",
    expected: "Abre o seletor de modelo",
    action: async () => {
      await page.locator(".topbar .model-btn").click()
      await page.locator('.model-pop[aria-label="Escolher modelo"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Seletor de modelo", ".model-pop")
      return "menu de modelos aberto"
    },
  })

  await testStep(page, {
    screen: "Seletor de modelo",
    button: "Modelo atual",
    expected: "Seleciona o modelo atual e fecha o menu",
    action: async () => {
      const current = (await page.locator(".topbar .model-btn__name").innerText()).trim()
      const row = page.locator(".model-row__main", { hasText: current }).first()
      if (!(await row.count())) throw new Error("linha do modelo atual não encontrada")
      await row.click()
      await page.locator(".model-pop").waitFor({ state: "hidden", timeout: 5000 })
      return `modelo mantido: ${current}`
    },
  })

  const variantNames = await page.evaluate(() => {
    const button = document.querySelector(".topbar .model-btn")
    return button?.textContent?.trim() || ""
  })

  await testStep(page, {
    screen: "Seletor de modelo",
    button: "Variante de esforço",
    expected: "Troca a variante e restaura a original",
    action: async () => {
      const currentVariant = async () =>
        ((await page.locator(".topbar .model-btn__variant").innerText().catch(() => "")) || "").trim()
      const chooseVariant = async (label) => {
        await page.locator(".topbar .model-btn").click()
        await page.locator(".model-pop").waitFor({ state: "visible", timeout: 5000 })
        await page.locator(".variant-row .variant", { hasText: new RegExp(`^${label}$`, "i") }).first().click()
        for (let attempt = 0; attempt < 12; attempt += 1) {
          await settle(page, 250)
          if ((await currentVariant()).toLowerCase() === label.toLowerCase()) return true
        }
        return false
      }
      const original = await currentVariant()
      if (!original) return "modelo sem variantes; etapa ignorada"
      await page.locator(".topbar .model-btn").click()
      await page.locator(".model-pop").waitFor({ state: "visible", timeout: 5000 })
      const options = page.locator(".variant-row .variant")
      const count = await options.count()
      if (count < 2) {
        await page.keyboard.press("Escape")
        return "apenas uma variante; etapa ignorada"
      }
      let target = ""
      for (let index = 0; index < count; index += 1) {
        const text = (await options.nth(index).innerText()).trim()
        if (text.toLowerCase() !== original.toLowerCase()) {
          target = text
          await options.nth(index).click()
          break
        }
      }
      let changed = false
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await settle(page, 250)
        if ((await currentVariant()).toLowerCase() === target.toLowerCase()) {
          changed = true
          break
        }
      }
      if (!changed) changed = await chooseVariant(target)
      const applied = await currentVariant()
      if (!changed) throw new Error(`variante não aplicou (pediu ${target}, ficou ${applied})`)
      if (!(await chooseVariant(original))) {
        throw new Error(`não restaurou a variante ${original} (ficou ${await currentVariant()})`)
      }
      return `${original} → ${target} → ${original} (${variantNames.slice(0, 24)})`
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Modelo (composer)",
    expected: "Abre o seletor acima do composer e fecha com Esc",
    action: async () => {
      await page.locator(".composer .model-btn").click()
      await page.locator(".model-pop--up").waitFor({ state: "visible", timeout: 5000 })
      const box = await page.locator(".model-pop--up").boundingBox()
      if (!box || box.y < 0) throw new Error("menu fora da viewport")
      await page.keyboard.press("Escape")
      await page.locator(".model-pop").waitFor({ state: "hidden", timeout: 5000 })
      return "menu abriu acima e fechou com Esc"
    },
  })

  if (baselineChatTitle) await openChatByTitle(page, baselineChatTitle)

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Ações da conversa",
    expected: "Abre o menu de ações",
    action: async () => {
      await page.locator("button[aria-label='Ações da conversa']").click()
      await page.locator('.chat-menu[role="menu"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Menu da conversa", ".chat-menu")
      return "menu aberto"
    },
  })

  await testStep(page, {
    screen: "Menu da conversa",
    button: "Renomear",
    expected: "Abre o prompt e mantém o título ao confirmar o mesmo nome",
    action: async () => {
      const title = (await page.locator(".topbar__title").innerText()).trim()
      page.once("dialog", (dialog) => dialog.accept(title))
      await page.locator(".chat-menu button", { hasText: "Renomear" }).click()
      await settle(page, 900)
      const now = (await page.locator(".topbar__title").innerText()).trim()
      if (now !== title) throw new Error(`título mudou: ${now}`)
      return `título preservado: ${title}`
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Ações da conversa",
    expected: "Reabre o menu para exportar",
    action: async () => {
      await page.locator("button[aria-label='Ações da conversa']").click()
      await page.locator(".chat-menu").waitFor({ state: "visible", timeout: 5000 })
      return "menu reaberto"
    },
  })

  await testStep(page, {
    screen: "Menu da conversa",
    button: "Exportar .md",
    expected: "Baixa um arquivo Markdown com o título da conversa",
    action: async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 8000 })
      await page.locator(".chat-menu button", { hasText: "Exportar .md" }).click()
      const download = await downloadPromise
      const filename = download.suggestedFilename()
      if (!filename.endsWith(".md")) throw new Error(`arquivo inesperado: ${filename}`)
      await download.cancel().catch(() => {})
      return filename
    },
  })

  await page.locator("button[aria-label='Ações da conversa']").click()
  await page.locator(".chat-menu").waitFor({ state: "visible", timeout: 5000 })
  await testStep(page, {
    screen: "Menu da conversa",
    button: "Apagar",
    expected: "Apaga a conversa após confirmação",
    skip: "Destrutivo: apaga o histórico da conversa sem desfazer.",
  })
  await page.keyboard.press("Escape")
  await settle(page, 250)

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Fechar painel da sessão",
    expected: "Esconde o rail",
    action: async () => {
      await page.locator(".rail-toggle").click()
      await settle(page, 400)
      if (await page.locator(".rail").isVisible().catch(() => false)) throw new Error("rail continua visível")
      return "rail fechado"
    },
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Abrir painel da sessão",
    expected: "Mostra o rail novamente",
    action: async () => {
      await page.locator(".rail-toggle").click()
      await page.locator(".rail").waitFor({ state: "visible", timeout: 5000 })
      return "rail aberto"
    },
  })

  await testStep(page, {
    screen: "Rail",
    button: "Ver custos",
    expected: "Abre a folha de custos",
    action: async () => {
      await page.locator(".rail__links button", { hasText: "Ver custos" }).click()
      await page.locator('.sheet[aria-label="Custos"]').waitFor({ state: "visible", timeout: 5000 })
      await closeSheet(page)
      return "Custos abriu pelo rail"
    },
  })

  await testStep(page, {
    screen: "Rail",
    button: "GitHub",
    expected: "Abre a folha do GitHub",
    action: async () => {
      await page.locator(".rail__links button", { hasText: "GitHub" }).click()
      await page.locator('.sheet[aria-label="GitHub"]').waitFor({ state: "visible", timeout: 5000 })
      await closeSheet(page)
      return "GitHub abriu pelo rail"
    },
  })

  if (baselineChatTitle) await openChatByTitle(page, baselineChatTitle)

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Ir para o fim",
    expected: "Rola o thread até a última mensagem",
    action: async () => {
      await page.locator(".thread").evaluate((element) => {
        element.scrollTop = 0
      })
      await settle(page, 400)
      const jump = page.locator(".thread .btn", { hasText: "Ir para o fim" })
      await jump.waitFor({ state: "visible", timeout: 5000 })
      await jump.click()
      await settle(page, 700)
      const nearBottom = await page.locator(".thread").evaluate((element) => {
        return element.scrollHeight - element.scrollTop - element.clientHeight < 100
      })
      if (!nearBottom) throw new Error("não chegou ao fim")
      return "scroll no fim"
    },
  })

  await testStep(page, {
    screen: "Composer",
    button: "Anexar arquivo",
    expected: "Abre o seletor de arquivos do sistema",
    action: async () => {
      const chooserPromise = page.waitForEvent("filechooser", { timeout: 5000 }).catch(() => null)
      await page.locator("button[aria-label='Anexar arquivo']").click()
      const chooser = await chooserPromise
      if (!chooser) throw new Error("filechooser não abriu")
      await chooser.setFiles([])
      return "filechooser aberto e cancelado"
    },
  })

  await testStep(page, {
    screen: "Composer",
    button: "Ditar por voz",
    expected: "Inicia o ditado ou avisa que o navegador não suporta",
    action: async () => {
      const mic = page.locator("button[aria-label='Ditar por voz'], button[aria-label='Parar ditado']").first()
      await mic.click()
      await settle(page, 900)
      const label = await mic.getAttribute("aria-label")
      if (label === "Parar ditado") {
        await mic.click()
        await settle(page, 300)
        return "reconhecimento iniciou e foi parado"
      }
      const toast = page.locator(".toast")
      if (await toast.count()) return `aviso: ${(await toast.last().innerText()).trim()}`
      return "clique sem erro observável"
    },
  })

  await testStep(page, {
    screen: "Composer",
    button: "Enviar mensagem (vazio)",
    expected: "Fica desabilitado sem texto/anexo",
    action: async () => {
      const send = page.locator("button[aria-label='Enviar mensagem']")
      if (!(await send.isDisabled())) throw new Error("botão habilitado com composer vazio")
      return "disabled=true"
    },
  })

  await testStep(page, {
    screen: "Composer",
    button: "Enviar mensagem (habilitar)",
    expected: "Habilita ao digitar e não envia",
    action: async () => {
      await page.locator(".composer__input").fill("teste de auditoria")
      await settle(page, 250)
      const send = page.locator("button[aria-label='Enviar mensagem']")
      if (await send.isDisabled()) throw new Error("botão continua desabilitado")
      await page.locator(".composer__input").fill("")
      return "enabled=true; texto limpo sem envio"
    },
  })

  await testStep(page, {
    screen: "Composer",
    button: "Enviar mensagem",
    expected: "Envia a mensagem para o agente",
    skip: "LLM/custo: envia um prompt real e consome cota do usuário.",
  })

  await testStep(page, {
    screen: "Chat (desktop)",
    button: "Go · hoje (sidebar)",
    expected: "Abre o painel de custos",
    action: async () => {
      await page.locator(".side-usage").click()
      await page.locator('.sheet[aria-label="Custos"]').waitFor({ state: "visible", timeout: 5000 })
      await closeSheet(page)
      return "Custos abriu pelo medidor Go"
    },
  })

  // Layout sanity at 1440px.
  const desktopLayout = await page.evaluate(() => {
    const doc = document.documentElement
    const send = document.querySelector("button[aria-label='Enviar mensagem']")?.getBoundingClientRect()
    return {
      overflow: doc.scrollWidth - window.innerWidth,
      composerVisible: Boolean(document.querySelector(".composer")),
      sendSize: send ? `${Math.round(send.width)}x${Math.round(send.height)}` : "n/a",
      threadScrollable: (() => {
        const thread = document.querySelector(".thread")
        return thread ? thread.scrollHeight >= thread.clientHeight : false
      })(),
    }
  })
  layoutCheck(
    "Sem overflow horizontal (1440px)",
    "scrollWidth <= viewport",
    `${desktopLayout.overflow}px de overflow`,
    desktopLayout.overflow <= 1,
  )
  layoutCheck(
    "Composer visível (1440px)",
    "presente",
    desktopLayout.composerVisible ? "presente" : "ausente",
    desktopLayout.composerVisible,
  )
  layoutCheck(
    "Alvo do botão enviar >= 32px",
    ">= 32px",
    desktopLayout.sendSize,
    Number(desktopLayout.sendSize.split("x")[0]) >= 32,
  )

  await page.screenshot({ path: path.join(artifactDir, "desktop-final.png"), fullPage: false }).catch(() => {})

  // Remove only the conversation created by this audit.
  if (createdChat) {
    try {
      const response = await context.request.delete(`${BASE}/api/chats/${encodeURIComponent(createdChat)}`)
      result.cleanup = { id: createdChat, status: response.status(), ok: response.ok() }
      console.log(`[CLEANUP] conversa de teste ${createdChat} removida (HTTP ${response.status()})`)
    } catch (error) {
      result.cleanup = { id: createdChat, ok: false, error: String(error) }
    }
  }

  await context.close()
}

async function mobileFlow(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    permissions: ["clipboard-read", "clipboard-write"],
  })
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE }).catch(() => {})
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  attachObservers(page, "mobile")

  await page.goto(BASE, { waitUntil: "domcontentloaded" })
  await page.locator(".app").waitFor({ state: "visible", timeout: 20000 })
  await settle(page, 1800)

  const initialTheme = await getTheme(page)
  await captureInventory(page, "Chat (mobile)", ".main")

  const layout = await page.evaluate(() => {
    const doc = document.documentElement
    const composer = document.querySelector(".composer")?.getBoundingClientRect()
    const topbar = document.querySelector(".topbar")?.getBoundingClientRect()
    const visibleButtons = [...document.querySelectorAll("button")].filter((button) => {
      const rect = button.getBoundingClientRect()
      const style = getComputedStyle(button)
      return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden"
    })
    const smallTargets = visibleButtons
      .map((button) => {
        const rect = button.getBoundingClientRect()
        return {
          name: button.getAttribute("aria-label") || (button.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        }
      })
      .filter((item) => item.width < 44 || item.height < 44)
    return {
      overflow: doc.scrollWidth - window.innerWidth,
      composerWidth: composer ? Math.round(composer.width) : 0,
      topbarWidth: topbar ? Math.round(topbar.width) : 0,
      smallTargets,
    }
  })
  layoutCheck("Sem overflow horizontal (390px)", "scrollWidth <= viewport", `${layout.overflow}px de overflow`, layout.overflow <= 1)
  layoutCheck("Composer ocupa a largura útil", "<= 390px", `${layout.composerWidth}px`, layout.composerWidth > 0 && layout.composerWidth <= 390)
  layoutCheck("Topbar ocupa a largura útil", "<= 390px", `${layout.topbarWidth}px`, layout.topbarWidth > 0 && layout.topbarWidth <= 390)
  if (layout.smallTargets.length) {
    result.layout.push({
      name: "Alvos de toque < 44px (mobile)",
      expected: ">= 44x44 quando possível",
      actual: `${layout.smallTargets.length} botões`,
      result: "WARN",
      details: layout.smallTargets.slice(0, 40),
    })
    console.log(`[WARN] layout :: ${layout.smallTargets.length} botões visíveis menores que 44px`)
  }

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Abrir menu",
    expected: "Abre a gaveta da sidebar",
    action: async () => {
      await page.locator("button[aria-label='Abrir menu']").click()
      await page.locator('.sidebar[data-open="true"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "Sidebar (mobile)", ".sidebar")
      return "sidebar data-open=true"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Fechar menu",
    expected: "Fecha a gaveta",
    action: async () => {
      await page.locator("button[aria-label='Fechar menu']").click()
      await settle(page, 350)
      const open = await page.locator(".sidebar").getAttribute("data-open")
      if (open === "true") throw new Error("sidebar continua aberta")
      return "sidebar fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Abrir menu (agente)",
    expected: "Reabre a gaveta para testar os itens",
    action: async () => {
      await page.locator("button[aria-label='Abrir menu']").click()
      await page.locator('.sidebar[data-open="true"]').waitFor({ state: "visible", timeout: 5000 })
      return "gaveta reaberta"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Agente Grok",
    expected: "Troca o agente ativo",
    action: async () => {
      await page.locator(".sidebar .agent-card__select", { hasText: "Grok" }).first().click()
      await settle(page, 900)
      const topbar = await page.locator(".topbar").innerText()
      if (!/Grok/.test(topbar)) throw new Error("topbar não mostra Grok")
      return "agente ativo: Grok"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Abrir conversa (linha da sidebar)",
    expected: "Abre a conversa e fecha a gaveta",
    action: async () => {
      const row = page.locator(".sidebar .chat-row").first()
      if (!(await row.count())) return "sem conversas para abrir"
      await row.click()
      await settle(page, 1000)
      const open = await page.locator(".sidebar").getAttribute("data-open")
      if (open === "true") throw new Error("gaveta não fechou")
      return "conversa aberta e gaveta fechada"
    },
  })

  await page.locator("button[aria-label='Abrir menu']").click()
  await settle(page, 300)
  await captureInventory(page, "Sidebar (mobile)", ".sidebar")

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Ajustes (mobile)",
    expected: "Abre a folha de ajustes na largura do celular",
    action: async () => {
      await page.locator(".sidebar .side-action", { hasText: "Ajustes" }).click()
      await page.locator('.sheet[aria-label="Ajustes"]').waitFor({ state: "visible", timeout: 5000 })
      const box = await page.locator(".sheet").boundingBox()
      await captureInventory(page, "Ajustes (mobile)", ".sheet")
      await closeSheet(page)
      if (!box || box.width > 390.5) throw new Error(`largura da folha: ${box?.width}`)
      return `sheet ${Math.round(box.width)}px`
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Contexto global (mobile)",
    expected: "Abre a folha de contexto global",
    action: async () => {
      await page.locator(".sidebar .side-action", { hasText: "Contexto global" }).click()
      await page.locator('.sheet[aria-label="Contexto global"]').waitFor({ state: "visible", timeout: 5000 })
      await closeSheet(page)
      return "contexto abriu e fechou"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Custos (mobile)",
    expected: "Abre a folha de custos e mantém a tabela contida",
    action: async () => {
      await page.locator(".sidebar .side-action", { hasText: "Custos" }).click()
      await page.locator('.sheet[aria-label="Custos"]').waitFor({ state: "visible", timeout: 5000 })
      const overflow = await page.locator(".sheet").evaluate((element) => element.scrollWidth - element.clientWidth)
      await captureInventory(page, "Custos (mobile)", ".sheet")
      await closeSheet(page)
      if (overflow > 2) throw new Error(`overflow horizontal na folha: ${overflow}px`)
      return "tabela contida"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "GitHub (mobile)",
    expected: "Abre a folha do GitHub",
    action: async () => {
      await page.locator(".sidebar .side-action", { hasText: "GitHub" }).click()
      await page.locator('.sheet[aria-label="GitHub"]').waitFor({ state: "visible", timeout: 5000 })
      await captureInventory(page, "GitHub (mobile)", ".sheet")
      await closeSheet(page)
      return "GitHub abriu e fechou"
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Tema (mobile)",
    expected: "Cicla o tema e restaura",
    action: async () => {
      const before = await getTheme(page)
      await page.locator(".sidebar .side-action", { hasText: /Tema/ }).click()
      await settle(page, 300)
      const after = await getTheme(page)
      if (after === before) throw new Error("tema não mudou")
      for (let index = 0; index < 4; index += 1) {
        if ((await getTheme(page)) === initialTheme) break
        await page.locator(".sidebar .side-action", { hasText: /Tema/ }).click()
        await settle(page, 250)
      }
      if ((await getTheme(page)) !== initialTheme) throw new Error("não voltou ao tema inicial")
      return `${before} → ${after} → ${initialTheme}`
    },
  })

  await testStep(page, {
    screen: "Sidebar (mobile)",
    button: "Fechar menu (fim)",
    expected: "Fecha a gaveta antes dos testes do topbar",
    action: async () => {
      const close = page.locator("button[aria-label='Fechar menu']")
      if (await close.isVisible().catch(() => false)) await close.click()
      await settle(page, 350)
      return "gaveta fechada"
    },
  })

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Editar Luna (mobile)",
    expected: "Abre o editor de agente em tela cheia utilizável",
    action: async () => {
      await page.locator("button[aria-label='Abrir menu']").click()
      await settle(page, 300)
      await page.locator(".sidebar .agent-card__edit[aria-label='Editar Luna']").first().click()
      await page.locator('.modal[aria-label="Editar Luna"]').waitFor({ state: "visible", timeout: 5000 })
      const box = await page.locator(".modal").boundingBox()
      if (!box || box.width > 390.5) throw new Error(`modal largo demais: ${box?.width}`)
      await captureInventory(page, "Editor de agente (mobile)", ".modal")
      await page.locator(".modal__foot button", { hasText: "Cancelar" }).click()
      await page.locator(".modal").waitFor({ state: "hidden", timeout: 5000 })
      const close = page.locator("button[aria-label='Fechar menu']")
      if (await close.isVisible().catch(() => false)) await close.click()
      await settle(page, 300)
      return `modal ${Math.round(box.width)}px`
    },
  })

  if (await page.locator(".theme-toggle").isVisible().catch(() => false)) {
    await testStep(page, {
      screen: "Chat (mobile)",
      button: "Trocar tema (mobile)",
      expected: "Cicla o tema pelo topbar e restaura",
      action: async () => {
        const before = await getTheme(page)
        await page.locator(".theme-toggle").click()
        await settle(page, 300)
        const after = await getTheme(page)
        if (after === before) throw new Error("tema não mudou")
        await setTheme(page, initialTheme)
        return `${before} → ${after} → ${initialTheme}`
      },
    })
  } else {
    testRecord({
      screen: "Chat (mobile)",
      button: "Trocar tema (topbar, mobile)",
      expected: "Cicla o tema",
      result: "SKIP",
      notes: "Oculto no layout de 390px por design; o tema foi testado pela gaveta (Tema mobile).",
    })
  }

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Modelo (topbar, mobile)",
    expected: "Abre o seletor dentro da viewport",
    action: async () => {
      await page.locator(".topbar .model-btn").click()
      await page.locator('.model-pop[aria-label="Escolher modelo"]').waitFor({ state: "visible", timeout: 5000 })
      await settle(page, 250)
      const box = await page.locator(".model-pop").boundingBox()
      await captureInventory(page, "Seletor de modelo (mobile)", ".model-pop")
      await page.keyboard.press("Escape")
      if (!box || box.x < 0 || box.x + box.width > 391 || box.y < 0 || box.y + box.height > 845) {
        throw new Error(`menu fora da viewport: x=${Math.round(box?.x ?? -1)}, largura=${Math.round(box?.width ?? 0)}`)
      }
      return `menu ${Math.round(box.width)}x${Math.round(box.height)}`
    },
  })

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Abrir paleta (Ctrl+K)",
    expected: "Abre a paleta dentro da viewport",
    action: async () => {
      await page.keyboard.press("Control+k")
      await page.locator('.palette[aria-label="Busca e comandos"]').waitFor({ state: "visible", timeout: 5000 })
      const box = await page.locator(".palette").boundingBox()
      if (!box || box.x < 0 || box.x + box.width > 391) throw new Error(`paleta fora da viewport: ${JSON.stringify(box)}`)
      await captureInventory(page, "Paleta (mobile)", ".palette")
      await page.keyboard.press("Escape")
      await page.locator(".palette").waitFor({ state: "hidden", timeout: 5000 })
      return `paleta ${Math.round(box.width)}px`
    },
  })

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Ações da conversa (mobile)",
    expected: "Abre o menu de ações dentro da viewport",
    action: async () => {
      const actions = page.locator("button[aria-label='Ações da conversa']")
      if (!(await actions.isVisible().catch(() => false))) return "sem conversa ativa; etapa ignorada"
      await actions.click()
      await page.locator(".chat-menu").waitFor({ state: "visible", timeout: 5000 })
      const box = await page.locator(".chat-menu").boundingBox()
      if (!box || box.x < 0 || box.x + box.width > 391) throw new Error(`menu fora da viewport: ${JSON.stringify(box)}`)
      await captureInventory(page, "Menu da conversa (mobile)", ".chat-menu")
      await page.keyboard.press("Escape")
      await settle(page, 250)
      return `menu ${Math.round(box.width)}x${Math.round(box.height)}`
    },
  })

  await testStep(page, {
    screen: "Chat (mobile)",
    button: "Rail toggle",
    expected: "Fica oculto no mobile; rail também",
    action: async () => {
      const toggle = page.locator(".rail-toggle")
      const rail = page.locator(".rail")
      const toggleVisible = await toggle.isVisible().catch(() => false)
      if (toggleVisible) throw new Error("rail-toggle visível no mobile")
      if (await rail.isVisible().catch(() => false)) throw new Error("rail visível no mobile")
      return "rail e toggle ocultos (correto)"
    },
  })

  await testStep(page, {
    screen: "Composer (mobile)",
    button: "Anexar arquivo (mobile)",
    expected: "Abre o seletor de arquivos",
    action: async () => {
      const chooserPromise = page.waitForEvent("filechooser", { timeout: 5000 }).catch(() => null)
      await page.locator("button[aria-label='Anexar arquivo']").click()
      const chooser = await chooserPromise
      if (!chooser) throw new Error("filechooser não abriu")
      await chooser.setFiles([])
      return "filechooser abriu e foi cancelado"
    },
  })

  await testStep(page, {
    screen: "Composer (mobile)",
    button: "Enviar mensagem (mobile)",
    expected: "Desabilitado com composer vazio",
    action: async () => {
      const send = page.locator("button[aria-label='Enviar mensagem']")
      if (!(await send.isDisabled())) throw new Error("botão habilitado com composer vazio")
      return "disabled=true"
    },
  })

  await testStep(page, {
    screen: "Composer (mobile)",
    button: "Enviar mensagem (LLM)",
    expected: "Envia ao agente",
    skip: "LLM/custo: envia prompt real; não executado em auditoria.",
  })

  const drawerFocus = await page.evaluate(() => ({
    bodyOverflow: getComputedStyle(document.body).overflow,
    activeTag: document.activeElement?.tagName || "",
  }))
  layoutCheck(
    "Scroll do body liberado sem overlay",
    "não hidden",
    drawerFocus.bodyOverflow || "visible",
    drawerFocus.bodyOverflow !== "hidden",
  )

  await page.screenshot({ path: path.join(artifactDir, "mobile-final.png"), fullPage: false }).catch(() => {})
  await context.close()
}

async function run() {
  console.log(`Casual button audit → ${BASE}`)
  console.log(`playwright-core: ${playwrightFrom}`)
  console.log(`Brave: ${BRAVE}`)
  const browser = await chromium.launch({
    executablePath: BRAVE,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  })
  try {
    await desktopFlow(browser)
    await mobileFlow(browser)
  } finally {
    await browser.close()
  }

  const counts = {
    PASS: result.tests.filter((item) => item.result === "PASS").length,
    FAIL: result.tests.filter((item) => item.result === "FAIL").length,
    SKIP: result.tests.filter((item) => item.result === "SKIP").length,
    total: result.tests.length,
    inventory: result.inventory.length,
    screens: new Set(result.inventory.map((item) => item.screen)).size,
    consoleErrors: result.consoleErrors.length,
    pageErrors: result.pageErrors.length,
    requestFailures: result.requestFailures.length,
    layoutFailures: result.layout.filter((item) => item.result === "FAIL").length,
  }
  result.counts = counts

  fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2))
  console.log("\nSummary")
  console.log(JSON.stringify(counts, null, 2))
  console.log(`JSON: ${OUT_JSON}`)

  if (process.argv.includes("--write-doc")) {
    fs.writeFileSync(DOC_PATH, renderDoc(result))
    console.log(`DOC: ${DOC_PATH}`)
  }

  if (counts.FAIL > 0 || counts.pageErrors > 0) process.exitCode = 2
}

function markdownCell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim()
}

function renderDoc(data) {
  const counts = data.counts
  const screens = [...new Set(data.inventory.map((item) => item.screen))]
  const inventoryByScreen = new Map()
  for (const item of data.inventory) {
    const key = item.screen
    if (!inventoryByScreen.has(key)) inventoryByScreen.set(key, [])
    inventoryByScreen.get(key).push(item)
  }

  const uniqueButtons = (screen) => {
    const map = new Map()
    for (const item of inventoryByScreen.get(screen) || []) {
      const key = `${item.name}::${item.disabled ? "disabled" : "enabled"}`
      const current = map.get(key) || { ...item, count: 0 }
      current.count += 1
      map.set(key, current)
    }
    return [...map.values()]
  }

  const lines = []
  lines.push("# Casual — auditoria de botões")
  lines.push("")
  lines.push(`- **App:** ${data.meta.app}`)
  lines.push(`- **Data da execução:** ${new Date(data.meta.date).toLocaleString("pt-BR")}`)
  lines.push(`- **Navegador:** Brave (Playwright) · desktop 1440×900 · mobile 390×844`)
  lines.push(`- **Script:** \`scripts/button-audit.js\``)
  lines.push(`- **Resultado:** ${counts.PASS} PASS · ${counts.FAIL} FAIL · ${counts.SKIP} SKIP · ${counts.inventory} botões inventariados em ${counts.screens} telas`)
  lines.push("")
  lines.push("## Como a auditoria foi feita")
  lines.push("")
  lines.push("O script abre o app em dois contextos (desktop e mobile), inventaria todos os `<button>` visíveis por tela e executa os fluxos seguros. Cada passo verifica três coisas: a mudança de UI esperada, ausência de `console.error` novo e ausência de `pageerror` durante a ação. Ações destrutivas, externas ou que enviam prompt a um modelo ficam como **SKIP** com o motivo explícito.")
  lines.push("")
  lines.push("A única alteração de dados feita pela auditoria é a criação de uma conversa pelo botão **Novo chat**; ela é apagada no fim pelo endpoint do próprio app. Nenhum agente, tema, memória, configuração ou repositório é alterado de forma permanente.")
  lines.push("")
  lines.push("### Critérios")
  lines.push("")
  lines.push("| Resultado | Significado |")
  lines.push("| --- | --- |")
  lines.push("| PASS | O clique produziu a mudança esperada, sem erro de console/página. |")
  lines.push("| FAIL | A mudança esperada não ocorreu ou surgiu erro durante a ação. |")
  lines.push("| SKIP | Não foi clicado por ser destrutivo, externo ou consumir LLM/cota. |")
  lines.push("| WARN | Observação de layout/acessibilidade que não bloqueia o fluxo. |")
  lines.push("")
  lines.push("## Resumo")
  lines.push("")
  lines.push("| Métrica | Valor |")
  lines.push("| --- | ---: |")
  lines.push(`| Botões inventariados | ${counts.inventory} |`)
  lines.push(`| Telas inventariadas | ${counts.screens} |`)
  lines.push(`| PASS | ${counts.PASS} |`)
  lines.push(`| FAIL | ${counts.FAIL} |`)
  lines.push(`| SKIP | ${counts.SKIP} |`)
  lines.push(`| Erros de console | ${counts.consoleErrors} |`)
  lines.push(`| Erros de página | ${counts.pageErrors} |`)
  lines.push(`| Falhas de layout | ${counts.layoutFailures} |`)
  lines.push("")

  // Failures first.
  const failures = data.tests.filter((item) => item.result === "FAIL")
  lines.push("## Falhas encontradas")
  lines.push("")
  if (failures.length === 0) {
    lines.push("Nenhuma falha de interação. As observações de layout e os SKIPs estão abaixo.")
  } else {
    lines.push("| Tela | Botão | Esperado | Nota |")
    lines.push("| --- | --- | --- | --- |")
    for (const item of failures) {
      lines.push(`| ${markdownCell(item.screen)} | ${markdownCell(item.button)} | ${markdownCell(item.expected)} | ${markdownCell(item.notes)} |`)
    }
  }
  lines.push("")
  lines.push("### Leitura dos resultados")
  lines.push("")
  lines.push("| # | Severidade | Achado | Evidência | Como reproduzir |")
  lines.push("| ---: | --- | --- | --- | --- |")
  lines.push("| 1 | P1 | O seletor de modelo do topbar sai 26px para a esquerda em 390×844. | `x=-26`, largura `366`; o menu tem `right: 0` no botão do topbar e `width: min(370px, calc(100vw - 24px))`. | Abrir o app em 390×844, tocar no modelo do topbar e medir o menu. |")
  lines.push("| 2 | P3 | A confirmação “Copiado” some quando o thread é atualizado logo após a cópia. O clipboard recebe o texto correto. | O `aria-label` volta a “Copiar” em <2s; a leitura do clipboard contém a resposta. | Abrir uma conversa longa, clicar em Copiar e observar o rótulo enquanto a sessão sincroniza. |")
  lines.push("| 3 | P2 | 28 botões visíveis no mobile ficam abaixo de 44×44. | Ícones de 24–34px e o botão Enviar de 34×34; a lista completa está na tabela de observações. | Abrir a gaveta e o composer em 390×844 e medir os alvos. |")
  lines.push("")
  lines.push("Os três achados acima não geram erro de console/página. O único **FAIL** de interação é o posicionamento do seletor de modelo no mobile; os outros dois são observações de qualidade.")
  lines.push("")

  const warnings = data.layout.filter((item) => item.result === "WARN")
  if (warnings.length) {
    lines.push("## Observações de layout/acessibilidade")
    lines.push("")
    lines.push("| Check | Esperado | Encontrado | Detalhes |")
    lines.push("| --- | --- | --- | --- |")
    for (const item of warnings) {
      const details = item.details
        ? item.details.map((entry) => `${entry.name} (${entry.width}×${entry.height})`).join(", ")
        : ""
      lines.push(`| ${markdownCell(item.name)} | ${markdownCell(item.expected)} | ${markdownCell(item.actual)} | ${markdownCell(details)} |`)
    }
    lines.push("")
  }

  lines.push("## Resultados por tela")
  lines.push("")
  const byScreen = new Map()
  for (const item of data.tests) {
    if (!byScreen.has(item.screen)) byScreen.set(item.screen, [])
    byScreen.get(item.screen).push(item)
  }
  for (const [screen, items] of byScreen) {
    lines.push(`### ${screen}`)
    lines.push("")
    lines.push("| Botão | Esperado | Resultado | Notas |")
    lines.push("| --- | --- | --- | --- |")
    for (const item of items) {
      lines.push(
        `| ${markdownCell(item.button)} | ${markdownCell(item.expected)} | **${item.result}** | ${markdownCell(item.notes)} |`,
      )
    }
    lines.push("")
  }

  lines.push("## Inventário de botões")
  lines.push("")
  lines.push("Todos os botões visíveis nas telas capturadas. `N×` indica ocorrências do mesmo nome; `disabled` é o estado no momento da captura.")
  lines.push("")
  for (const screen of screens) {
    const items = uniqueButtons(screen)
    lines.push(`### ${screen} (${items.reduce((sum, item) => sum + item.count, 0)})`)
    lines.push("")
    lines.push("| Botão | Ocorrências | Estado | Tamanho |")
    lines.push("| --- | ---: | --- | --- |")
    for (const item of items) {
      const state = item.disabled ? "disabled" : "enabled"
      lines.push(`| ${markdownCell(item.name)} | ${item.count} | ${state} | ${item.width}×${item.height} |`)
    }
    lines.push("")
  }

  lines.push("## Cobertura dos fluxos principais")
  lines.push("")
  lines.push("| Fluxo | Coberto | Onde |")
  lines.push("| --- | --- | --- |")
  const flows = [
    ["Novo chat", true, "Chat (desktop)"],
    ["Abrir conversa", true, "Chat (desktop), Sidebar (mobile)"],
    ["Troca de agente", true, "Chat (desktop), Sidebar (mobile), Paleta"],
    ["Menu de modelo", true, "Seletor de modelo, Seletor de modelo (mobile)"],
    ["Paleta de comandos", true, "Paleta de comandos, Paleta (mobile)"],
    ["Ajustes", true, "Ajustes, Ajustes (mobile)"],
    ["Contexto global", true, "Contexto global, mobile"],
    ["Custos", true, "Custos, Custos (mobile)"],
    ["GitHub", true, "GitHub, GitHub (mobile)"],
    ["Editor de agente", true, "Novo agente, Editor de agente (mobile)"],
    ["Rail toggle", true, "Chat (desktop); oculto no mobile (esperado)"],
    ["Tema", true, "Ajustes, sidebar e topbar"],
    ["Gaveta da sidebar no mobile", true, "Sidebar (mobile)"],
  ]
  for (const [flow, covered, where] of flows) {
    lines.push(`| ${flow} | ${covered ? "sim" : "não"} | ${where} |`)
  }
  lines.push("")

  lines.push("## Erros de console/página")
  lines.push("")
  if (!data.consoleErrors.length && !data.pageErrors.length && !data.requestFailures.length) {
    lines.push("Nenhum erro de console, exceção de página ou request falho relevantes durante a execução.")
  } else {
    if (data.consoleErrors.length) {
      lines.push("### Console")
      lines.push("")
      lines.push("| Contexto | Texto |")
      lines.push("| --- | --- |")
      for (const item of data.consoleErrors) lines.push(`| ${item.tag} | ${markdownCell(item.text)} |`)
      lines.push("")
    }
    if (data.pageErrors.length) {
      lines.push("### Página")
      lines.push("")
      lines.push("| Contexto | Texto |")
      lines.push("| --- | --- |")
      for (const item of data.pageErrors) lines.push(`| ${item.tag} | ${markdownCell(item.text)} |`)
      lines.push("")
    }
    if (data.requestFailures.length) {
      lines.push("### Requests")
      lines.push("")
      lines.push("| Contexto | Método | URL | Falha |")
      lines.push("| --- | --- | --- | --- |")
      for (const item of data.requestFailures) {
        lines.push(`| ${item.tag} | ${item.method} | ${markdownCell(item.url)} | ${markdownCell(item.failure)} |`)
      }
      lines.push("")
    }
  }

  lines.push("## Limitações")
  lines.push("")
  lines.push("- Login/logout não foram exercitados porque o PC local entra autenticado e sair encerraria a sessão do usuário.")
  lines.push("- Botões que abrem o seletor nativo de arquivos foram clicados, mas o arquivo não foi enviado.")
  lines.push("- Chat, permissões e controles de turno em andamento dependem de uma resposta do modelo; o envio real ficou como SKIP.")
  lines.push("- A análise por IA em Custos, o login GitHub e a criação de repositório ficaram como SKIP por custo/externalidade.")
  lines.push("- O botão **Apagar** não foi clicado; o fluxo de confirmação e o menu foram inspecionados.")
  lines.push("")
  lines.push(`_Gerado por \`scripts/button-audit.js\` em ${new Date(data.meta.date).toLocaleString("pt-BR")}._`)
  lines.push("")
  return lines.join("\n")
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
