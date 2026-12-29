import Image from "next/image"

const STACKS = ["few", "half", "whole"] as const

export function HeroStack({
  boxes = 4,
  code = "2U",
}: {
  boxes?: number
  code?: string
}) {
  const now = boxes <= 3 ? "few" : boxes <= 8 ? "half" : "whole"
  const size = Math.min(330, 1080 / (code.length * 0.64))

  return (
    <div className="hero-art stack">
      {STACKS.map((name) => (
        <Image
          key={name}
          className={`photo${name === now ? " is-on" : ""}`}
          src={`/design/img/stack-${name}.webp`}
          alt={name === now ? "Storage2U moving boxes, taped and labelled" : ""}
          width={1000}
          height={720}
          sizes="(max-width: 900px) 92vw, 760px"
          priority={name === "half"}
        />
      ))}
      <svg viewBox="0 0 1000 720" aria-hidden="true" focusable="false">
        <g transform="matrix(.0718 -.01358 .0008 .0836 417.4 458.8)">
          <text
            x="62"
            y={345 + size * 0.36}
            fontSize={size}
            fontFamily="var(--font-sans)"
            fontWeight={800}
            letterSpacing="-0.03em"
            fill="var(--indigo-900)"
          >
            {code}
          </text>
        </g>
      </svg>
    </div>
  )
}
