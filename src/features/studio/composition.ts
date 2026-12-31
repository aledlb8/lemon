export const BACKGROUNDS = {
  Lemon: ["#fff8b6", "#ffcf41"],
  Peach: ["#ffd497", "#f88c81"],
  Lilac: ["#efcdff", "#918de8"],
  Lagoon: ["#aff6dc", "#6db4e6"],
  Mint: ["#d9f8b5", "#81c7ac"],
  Paper: ["#fffef9"],
  Ink: ["#242424"],
  Clear: [],
} as const

export const RATIOS = {
  Auto: 0,
  "1:1": 1,
  "16:9": 16 / 9,
  "4:5": 4 / 5,
  "9:16": 9 / 16,
} as const

export const TOOLS = ["frame", "arrow", "pen", "cover", "pin", "text"] as const
export type Tool = (typeof TOOLS)[number]
export type DrawingTool = Exclude<Tool, "frame">
export const INKS = ["#f23849", "#ffd629", "#2260d5", "#121617", "#ffffff"] as const

export type Frame = {
  background: keyof typeof BACKGROUNDS
  ratio: keyof typeof RATIOS
  padding: number
  radius: number
  shadow: boolean
}

export const DEFAULT_FRAME: Frame = {
  background: "Lemon",
  ratio: "Auto",
  padding: 10,
  radius: 3,
  shadow: true,
}
export const PLAIN_FRAME: Frame = {
  background: "Clear",
  ratio: "Auto",
  padding: 0,
  radius: 0,
  shadow: false,
}

type Size = { width: number; height: number }
export type Point = { x: number; y: number }
export type Layout = Size & { image: Size & Point; radius: number }

export function fitWithin({ width, height }: Size, maxSide = 4096, maxPixels = 10_000_000): Size {
  const scale = Math.min(
    1,
    maxSide / Math.max(width, height),
    Math.sqrt(maxPixels / (width * height)),
  )
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function layout(source: Size, frame: Frame, maxSide?: number): Layout {
  const pad = Math.round((Math.max(source.width, source.height) * frame.padding) / 100)
  let width = source.width + 2 * pad
  let height = source.height + 2 * pad
  const ratio = RATIOS[frame.ratio]
  if (ratio) {
    width = Math.max(width, height * ratio)
    height = width / ratio
  }
  const output = fitWithin({ width, height }, maxSide)
  const scale = Math.min(output.width / width, output.height / height)
  const w = Math.max(1, Math.round(source.width * scale))
  const h = Math.max(1, Math.round(source.height * scale))
  return {
    ...output,
    image: {
      width: w,
      height: h,
      x: Math.round((output.width - w) / 2),
      y: Math.round((output.height - h) / 2),
    },
    radius: (Math.min(w, h) * frame.radius) / 100,
  }
}

// Store annotations in source coordinates, independent of the preview scale and framing.
export function imagePoint({ x, y }: Point, { image }: Layout, clamp = false): Point | null {
  const nx = (x - image.x) / image.width
  const ny = (y - image.y) / image.height
  if (!clamp && (nx < 0 || nx > 1 || ny < 0 || ny > 1)) return null
  return { x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny)) }
}

export type Mark = {
  tool: DrawingTool
  color: string
  start: Point
  end: Point
  path: Point[]
  text: string
}

export function beginMark(tool: DrawingTool, color: string, start: Point, text: string): Mark {
  return {
    tool,
    color: tool === "cover" ? "#121617" : color,
    start,
    end: start,
    path: [start],
    text,
  }
}

export function moveMark(mark: Mark, end: Point): Mark {
  if (mark.tool === "pen") {
    const path = mark.path.length < 4096 ? [...mark.path, end] : [...mark.path.slice(0, -1), end]
    return { ...mark, path, end }
  }
  return { ...mark, end }
}

export function isVisibleMark({ tool, start, end, text }: Mark) {
  if (tool === "text") return text.trim().length > 0
  if (tool === "cover") return start.x !== end.x && start.y !== end.y
  if (tool === "arrow") return start.x !== end.x || start.y !== end.y
  return true
}

export type Drawing = { marks: Mark[]; future: Mark[] }
export const EMPTY_DRAWING: Drawing = { marks: [], future: [] }
type Action = { type: "undo" | "redo" | "reset" } | { type: "add"; mark: Mark }

export function drawingReducer(drawing: Drawing, action: Action): Drawing {
  const { marks, future } = drawing
  switch (action.type) {
    case "add":
      return isVisibleMark(action.mark) ? { marks: [...marks, action.mark], future: [] } : drawing
    case "undo": {
      const last = marks.at(-1)
      return last ? { marks: marks.slice(0, -1), future: [...future, last] } : drawing
    }
    case "redo": {
      const next = future.at(-1)
      return next ? { marks: [...marks, next], future: future.slice(0, -1) } : drawing
    }
    case "reset":
      return EMPTY_DRAWING
  }
}
