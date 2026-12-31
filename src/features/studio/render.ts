import { BACKGROUNDS, type Frame, type Layout, layout, type Mark, type Point } from "./composition"

type Context = CanvasRenderingContext2D

function drawMark(ctx: Context, { image }: Layout, mark: Mark) {
  const project = ({ x, y }: Point) => ({
    x: image.x + x * image.width,
    y: image.y + y * image.height,
  })
  const start = project(mark.start)
  const end = project(mark.end)
  const weight = Math.max(1, Math.min(image.width, image.height) * 0.009)
  ctx.fillStyle = mark.color
  ctx.strokeStyle = mark.color
  ctx.lineWidth = weight
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.beginPath()

  switch (mark.tool) {
    case "cover": {
      // Paint an opaque, pixel-aligned block in the flattened output.
      const x = Math.floor(Math.min(start.x, end.x))
      const y = Math.floor(Math.min(start.y, end.y))
      ctx.fillRect(
        x,
        y,
        Math.ceil(Math.max(start.x, end.x)) - x,
        Math.ceil(Math.max(start.y, end.y)) - y,
      )
      break
    }
    case "arrow": {
      const angle = Math.atan2(end.y - start.y, end.x - start.x)
      const head = Math.min(weight * 5, Math.hypot(end.x - start.x, end.y - start.y) * 0.48)
      ctx.moveTo(start.x, start.y)
      ctx.lineTo(end.x, end.y)
      for (const sign of [-1, 1]) {
        ctx.moveTo(end.x, end.y)
        ctx.lineTo(
          end.x - head * Math.cos(angle + sign * 0.6),
          end.y - head * Math.sin(angle + sign * 0.6),
        )
      }
      ctx.stroke()
      break
    }
    case "pen": {
      ctx.moveTo(start.x, start.y)
      for (const p of mark.path) {
        const { x, y } = project(p)
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      break
    }
    case "pin":
    case "text": {
      const pin = mark.tool === "pin"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.font = `700 ${weight * (pin ? 4 : 4.6)}px Arial, sans-serif`
      const half = pin
        ? weight * 3.8
        : Math.min(image.width / 2, ctx.measureText(mark.text).width / 2 + weight * 2)
      const height = weight * 3.8
      const x = Math.max(image.x + half, Math.min(image.x + image.width - half, end.x))
      const y = Math.max(image.y + height, Math.min(image.y + image.height - height, end.y))
      ctx.roundRect(x - half, y - height, 2 * half, 2 * height, pin ? height : weight * 1.4)
      ctx.fill()
      ctx.fillStyle = ["#ffffff", "#ffd629"].includes(mark.color) ? "#161813" : "#ffffff"
      ctx.fillText(mark.text, x, y + weight * 0.22, Math.max(1, 2 * half - weight * 2))
      break
    }
  }
}

export function render(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  frame: Frame,
  marks: Mark[],
  box: Layout,
) {
  const { width, height, image, radius } = box
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is unavailable in this browser.")
  ctx.clearRect(0, 0, width, height)
  const colors: readonly string[] = BACKGROUNDS[frame.background]
  if (colors[0]) {
    if (colors[1]) {
      const gradient = ctx.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, colors[0])
      gradient.addColorStop(1, colors[1])
      ctx.fillStyle = gradient
    } else ctx.fillStyle = colors[0]
    ctx.fillRect(0, 0, width, height)
  }
  ctx.save()
  const bounds = new Path2D()
  bounds.roundRect(image.x, image.y, image.width, image.height, radius)
  if (frame.shadow) {
    const unit = Math.min(image.width, image.height)
    ctx.save()
    const outside = new Path2D(bounds)
    outside.rect(0, 0, width, height)
    ctx.clip(outside, "evenodd")
    ctx.shadowColor = "rgba(0,0,0,.34)"
    ctx.shadowBlur = unit * 0.065
    ctx.shadowOffsetY = unit * 0.035
    ctx.fillStyle = "rgba(0,0,0,.85)"
    ctx.fill(bounds)
    ctx.restore()
  }
  ctx.clip(bounds)
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(source, image.x, image.y, image.width, image.height)
  for (const mark of marks) drawMark(ctx, box, mark)
  ctx.restore()
}

export async function exportPNG(source: HTMLCanvasElement, frame: Frame, marks: Mark[]) {
  const output = document.createElement("canvas")
  render(output, source, frame, marks, layout(source, frame))
  try {
    return await new Promise<Blob>((resolve, reject) =>
      output.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error("The image could not be exported. Try a smaller image."))
      }, "image/png"),
    )
  } finally {
    output.width = output.height = 0
  }
}
