import { IconCheck, IconRestore } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { BACKGROUNDS, DEFAULT_FRAME, type Frame, PLAIN_FRAME, RATIOS } from "./composition"

type Props = { frame: Frame; onChange: (value: Frame) => void }

export function FrameControls({ frame, onChange }: Props) {
  function update(patch: Partial<Frame>) {
    onChange({ ...frame, ...patch })
  }
  return (
    <section
      aria-label="Frame settings"
      className="bg-card grid content-start gap-3.5 rounded-2xl border p-4 sm:max-lg:grid-cols-2 sm:max-lg:gap-x-6"
    >
      <div className="flex items-center justify-between sm:max-lg:col-span-2">
        <h2 className="text-lg font-semibold tracking-tight">Frame</h2>
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground -mr-2"
          onClick={() => onChange(DEFAULT_FRAME)}
        >
          <IconRestore />
          Reset frame
        </Button>
      </div>
      <div className="grid min-w-0 content-start gap-3.5">
        <fieldset className="min-w-0">
          <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium">
            Background
            <span className="text-muted-foreground text-xs font-normal">{frame.background}</span>
          </legend>
          <div className="grid grid-cols-4 gap-2.5">
            {(Object.keys(BACKGROUNDS) as (keyof typeof BACKGROUNDS)[]).map((key) => {
              const colors = BACKGROUNDS[key]
              const selected = frame.background === key
              return (
                <button
                  key={key}
                  className={cn(
                    "grid h-10 place-items-center rounded-lg border border-black/10 dark:border-white/30 transition-transform hover:scale-[1.04]",
                    selected && "ring-foreground ring-offset-card ring-2 ring-offset-2",
                    key === "Clear" && "checkerboard",
                  )}
                  type="button"
                  aria-label={key}
                  title={key}
                  aria-pressed={selected}
                  style={{
                    background:
                      colors.length === 2
                        ? `linear-gradient(135deg, ${colors.join(",")})`
                        : colors[0],
                  }}
                  onClick={() => update({ background: key })}
                >
                  {selected && (
                    <IconCheck
                      className={cn("size-4.5", key === "Ink" ? "text-white" : "text-ink")}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium">Aspect ratio</legend>
          <div className="bg-muted flex gap-0.5 rounded-lg p-1">
            {(Object.keys(RATIOS) as (keyof typeof RATIOS)[]).map((key) => (
              <button
                type="button"
                key={key}
                onClick={() => update({ ratio: key })}
                aria-pressed={frame.ratio === key}
                className={cn(
                  "min-h-8 flex-1 rounded-md text-xs font-semibold transition-colors",
                  frame.ratio === key
                    ? "bg-card shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {key}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="grid min-w-0 content-between gap-3.5">
        {(["padding", "radius"] as const).map((key) => (
          <label className="grid gap-2" key={key}>
            <span className="flex items-center justify-between text-sm font-medium">
              {key === "padding" ? "Padding" : "Corner radius"}
              <span aria-hidden="true" className="text-muted-foreground font-mono text-xs">
                {frame[key]}%
              </span>
            </span>
            <input
              type="range"
              min="0"
              max={key === "padding" ? 30 : 25}
              value={frame[key]}
              aria-valuetext={`${frame[key]}%`}
              onChange={(e) => update({ [key]: e.currentTarget.valueAsNumber })}
              className="accent-foreground w-full cursor-pointer"
            />
          </label>
        ))}
        <label className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium">
          Drop shadow
          <input
            type="checkbox"
            checked={frame.shadow}
            onChange={(e) => update({ shadow: e.target.checked })}
            className="accent-foreground size-4.5 cursor-pointer"
          />
        </label>
        <Button variant="outline" className="w-full" onClick={() => onChange(PLAIN_FRAME)}>
          Remove frame
        </Button>
      </div>
    </section>
  )
}
