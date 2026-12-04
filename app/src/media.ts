export type MediaKind = "image" | "video"

export type MediaPreset = {
  id: string
  label: string
  hint: string
  kind: MediaKind
  aspect: string
  template: string
  tool?: string
  requiresReference?: boolean
}

export const MEDIA_DEFAULTS = {
  image: { aspect: "9:16", variations: 1, economy: true },
  video: { aspect: "9:16", seconds: 5, draftFirst: true },
  confirmBeforeSpend: true,
} as const

export const MEDIA_ASPECTS = ["9:16", "16:9", "1:1", "4:5"] as const
export const IMAGE_VARIATIONS = [1, 2, 4] as const
export const VIDEO_SECONDS = [5, 8, 10] as const

/**
 * Prompt recipes for the Real Oficial MCP.
 *
 * Structure borrowed from the strongest image/video prompt skills:
 * - GPT Image / visual skills: intent → subject → composition → text → style → constraints.
 * - Video prompting skills: one subject → one action → frame → camera → light → timeline.
 * The app owns the defaults; the agent only fills the subject and calls the tools.
 */
export const IMAGE_PRESETS: MediaPreset[] = [
  {
    id: "cover",
    label: "Capa de vídeo",
    hint: "16:9 · thumbnail",
    kind: "image",
    aspect: "16:9",
    template:
      "Capa de vídeo sobre {subject}: sujeito expressivo à esquerda, espaço negativo à direita, alto contraste, fundo em duas cores, luz de recorte, composição limpa, sem texto.",
  },
  {
    id: "product",
    label: "Foto de produto",
    hint: "1:1 · catálogo",
    kind: "image",
    aspect: "1:1",
    template:
      "Foto de produto de {subject} em um pódio de pedra clara, fundo minimalista em tom quente, luz de estúdio suave, sombra realista, reflexo sutil, sem texto.",
  },
  {
    id: "character",
    label: "Personagem 3D",
    hint: "9:16 · corpo inteiro",
    kind: "image",
    aspect: "9:16",
    template:
      "Personagem 3D de {subject}, corpo inteiro, estilo animação de cinema, fundo de cenário coerente, iluminação cinematográfica, expressão clara, sem texto.",
  },
  {
    id: "scene",
    label: "Cenário",
    hint: "16:9 · establishing",
    kind: "image",
    aspect: "16:9",
    template:
      "Cenário de {subject}, plano geral de estabelecimento, profundidade em três camadas, luz direcional, atmosfera cinematográfica, textura de filme, sem pessoas em close e sem texto.",
  },
  {
    id: "thumb",
    label: "Thumbnail expressiva",
    hint: "16:9 · clique",
    kind: "image",
    aspect: "16:9",
    template:
      "Thumbnail de YouTube sobre {subject}: reação exagerada e legível em tamanho pequeno, objeto central brilhando, fundo saturado, contraste alto, espaço para título, sem texto.",
  },
]

export const VIDEO_PRESETS: MediaPreset[] = [
  {
    id: "cinematic",
    label: "Cena cinematográfica",
    hint: "5s · um plano",
    kind: "video",
    aspect: "9:16",
    template:
      "Plano de cinema: {subject}. Um único sujeito e uma ação clara. Câmera se aproxima devagar, luz lateral quente, atmosfera cinematográfica, grão fino, sem cortes e sem texto.",
  },
  {
    id: "product-ad",
    label: "Anúncio de produto",
    hint: "5s · looping",
    kind: "video",
    aspect: "9:16",
    template:
      "Vídeo de anúncio de {subject}: produto em pódio, câmera orbita lentamente, luz de estúdio, reflexos controlados, fundo limpo, movimento sutil, sem texto e sem pessoas.",
  },
  {
    id: "dark",
    label: "Canal dark",
    hint: "5s · atmosfera",
    kind: "video",
    aspect: "9:16",
    template:
      "Cena para canal dark: {subject}. Atmosfera de mistério, câmera lenta, neblina baixa, luz dura pontual, paleta dessaturada, grão de filme, sem pessoas reconhecíveis e sem texto.",
  },
  {
    id: "xablau",
    label: "Xablau",
    hint: "troca de personagem",
    kind: "video",
    aspect: "9:16",
    tool: "ro_estimate_xablau",
    requiresReference: true,
    template:
      "Use o Real Xablau para trocar a pessoa do vídeo anexado por {subject}, mantendo fala, gestos e áudio originais. Preserve enquadramento e continuidade; sem texto extra.",
  },
]

export function presetsFor(kind: MediaKind) {
  return kind === "image" ? IMAGE_PRESETS : VIDEO_PRESETS
}

export function buildMediaPrompt(input: {
  kind: MediaKind
  preset: MediaPreset
  subject: string
  aspect: string
  variations: number
  seconds: number
  economy: boolean
}) {
  const { kind, preset, subject, aspect, variations, seconds, economy } = input
  const brief = preset.template.replace(/\{subject\}/g, subject.trim() || "[descreva o sujeito]")
  const tool = preset.tool || (kind === "image" ? "ro_estimate_image" : "ro_estimate_video")
  const label = kind === "image" ? "imagem" : "vídeo"
  const options =
    kind === "image" ? `Variações: ${variations}.` : `Duração: ${seconds}s. Rascunho primeiro: sim.`

  return [
    `Crie ${kind === "image" ? "uma" : "um"} ${label} com a Real Oficial.`,
    "",
    `Brief: ${brief}`,
    `Formato: ${aspect}.`,
    options,
    `Modo econômico: ${economy ? "sim" : "não"}.`,
    "Sem texto na imagem, a menos que o brief peça e escreva o texto entre aspas.",
    "Evite marca d'água, logos inventados, deformações, membros extras e excesso de elementos.",
    "",
    "Fluxo obrigatório no MCP real-oficial:",
    `1. Chame ro_list_media_models e escolha um modelo adequado (econômico por padrão).`,
    `2. Chame ${tool} com este brief, o formato e as opções. Isso NÃO gasta créditos.`,
    "3. Mostre o custo em créditos e os termos; espere minha confirmação explícita.",
    `4. Só depois do meu "pode", chame ro_confirm_spend.`,
    "5. Quando ficar pronto, chame ro_list_media e me mande os links/arquivos.",
    "",
    "Não gaste créditos antes da minha confirmação. Se o custo passar do saldo ou do limite diário, pare e me avise.",
    preset.requiresReference ? "Preciso anexar o vídeo de referência antes de rodar." : "",
  ]
    .filter(Boolean)
    .join("\n")
}
