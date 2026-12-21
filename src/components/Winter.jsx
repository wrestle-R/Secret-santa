// A deterministic sky keeps the snow in place when a route or theme changes.
const flakes = Array.from({ length: 58 }, (_, i) => ({
  left: ((i * 37.73) % 100) + '%',
  animationDuration: 10 + (i % 13) + 's',
  animationDelay: (-(i * 7.31) % 21) + 's',
  width: 2 + (i % 4) + 'px',
  opacity: 0.18 + (i % 5) * 0.09,
}))
const pines = [
  [0, 1.25],
  [5, 0.72],
  [9, 0.48],
  [12, 0.66],
  [17, 0.47],
  [20, 0.29],
  [24, 0.35],
  [28, 0.18],
  [73, 0.28],
  [78, 0.39],
  [82, 0.24],
  [85, 0.58],
  [89, 0.37],
  [92, 0.94],
  [96, 0.69],
  [99, 1.35],
]
export default function Winter() {
  return (
    <div className="winter" aria-hidden>
      <div className="flakes">
        {flakes.map((style, i) => (
          <i key={i} style={style} />
        ))}
      </div>
      <div className="shore">
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
          <path fill="var(--bank)" d="M0 0Q190 24 390 79T920 80Q1200 9 1440 30V130H0Z" />
          <path fill="var(--drift)" d="M0 56Q220 15 520 79T1140 78L1440 13V130H0Z" />
        </svg>
        {pines.map(([x, size], i) => (
          <svg
            key={i}
            className="pine"
            viewBox="0 0 92 150"
            style={{
              left: x + '%',
              height: size * 100 + '%',
              bottom: (x > 50 ? x - 66 : 35 - x) + '%',
              opacity: i % 3 === 1 ? 0.62 : 1,
            }}
          >
            <path d="M46 0L22 50L33 47L13 82L27 79L6 113L20 109L0 142L42 135V150H50V135L92 142L72 109L86 113L65 79L79 82L59 47L70 50Z" />
            <path
              fill="var(--frost)"
              d="M46 0L22 50L42 36L46 40L51 34L70 50ZM13 82L34 68L46 73L57 66L79 82L59 47L46 57L33 47ZM6 113L32 97L46 103L64 98L86 113L65 79L48 90L27 79Z"
            />
          </svg>
        ))}
        <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
          <path fill="var(--front)" d="M0 54 Q200 123 409 102 T870 104 Q1200 123 1440 40V130H0Z" />
        </svg>
      </div>
    </div>
  )
}
