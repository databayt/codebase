/*
 * Drawn stand-ins for photographs, on a 1600 x 1200 canvas. What matters sits near the middle,
 * so the same picture survives a tall card and a wide stage.
 */

const hsl = (h: number, s: number, l: number) => `hsl(${h} ${s}% ${l}%)`

/** A ridge line made of two waves, filled down to the bottom edge. Rounded, so every engine draws the same. */
const ridge = (y: number, height: number, seed: number, fill: string, jag = 0) => {
  let d = `M0 1200 L0 ${y}`
  for (let x = 0; x <= 1600; x += 40) {
    const wave = Math.sin(x / 230 + seed) * 0.65 + Math.sin(x / 90 + seed * 3) * 0.25
    const tooth = jag * ((x / 40) % 2 ? 1 : -1) * Math.abs(Math.sin(x + seed))
    d += ` L${x} ${Math.round(y - wave * height + tooth)}`
  }
  return `<path d='${d} L1600 1200 Z' fill='${fill}'/>`
}

const sky = (top: string, bottom: string, body: string) =>
  `<defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${top}'/><stop offset='.7' stop-color='${bottom}'/></linearGradient></defs><rect width='1600' height='1200' fill='url(#sky)'/>${body}`

const disc = (x: number, y: number, r: number, fill: string) =>
  `<circle cx='${x}' cy='${y}' r='${r * 1.9}' fill='${fill}' opacity='.18'/><circle cx='${x}' cy='${y}' r='${r}' fill='${fill}'/>`

const many = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("")

const pines = (y: number, size: number, step: number, fill: string) =>
  many(Math.ceil(1600 / step) + 1, (i) => {
    const x = i * step + ((i * 37) % 29)
    const h = size + ((i * 53) % 7) * (size / 14)
    return `<path d='M${x} ${y - h} L${x + h / 4} ${y} L${x - h / 4} ${y} Z' fill='${fill}'/>`
  }) + `<rect y='${y - 2}' width='1600' height='${1200 - y}' fill='${fill}'/>`

const scenes = {
  dunes: () =>
    sky(hsl(214, 48, 62), hsl(32, 82, 80), disc(930, 390, 74, hsl(46, 100, 90))) +
    ridge(660, 60, 1, hsl(24, 46, 66)) +
    ridge(760, 110, 4, hsl(20, 54, 54)) +
    `<path d='M0 900 C340 780 620 720 840 760 C780 860 960 960 1180 1200 L0 1200 Z' fill='${hsl(30, 68, 62)}'/><path d='M840 760 C1110 800 1330 880 1600 860 L1600 1200 L1180 1200 C960 960 780 860 840 760 Z' fill='${hsl(16, 48, 34)}'/>` +
    ridge(1110, 50, 2, hsl(14, 44, 24)),
  lake: () => {
    const peaks = `M0 720 L250 500 L390 600 L690 260 L880 500 L1010 420 L1330 660 L1600 540 L1600 720 Z`
    return (
      sky(hsl(206, 55, 48), hsl(196, 55, 84), disc(1100, 250, 44, hsl(50, 60, 95))) +
      `<path d='${peaks}' fill='${hsl(214, 30, 40)}'/><path d='M690 260 L780 375 L728 352 L694 408 L652 350 L598 366 Z' fill='${hsl(200, 40, 96)}'/>` +
      ridge(700, 24, 6, hsl(170, 28, 24)) +
      `<rect y='720' width='1600' height='480' fill='${hsl(204, 42, 52)}'/><path d='${peaks}' fill='${hsl(214, 34, 34)}' opacity='.55' transform='matrix(1 0 0 -.8 0 1296)'/>` +
      many(22, (i) => `<rect x='${(i * 331) % 1400}' y='${750 + i * 19}' width='${120 + ((i * 71) % 260)}' height='4' rx='2' fill='${hsl(196, 60, 88)}' opacity='.5'/>`)
    )
  },
  forest: () =>
    sky(hsl(150, 16, 74), hsl(70, 24, 90), disc(760, 330, 60, hsl(56, 70, 96))) +
    pines(640, 150, 46, hsl(158, 14, 62)) +
    `<rect y='600' width='1600' height='150' fill='${hsl(90, 22, 90)}' opacity='.55'/>` +
    pines(820, 230, 70, hsl(162, 20, 42)) +
    `<rect y='780' width='1600' height='160' fill='${hsl(100, 18, 86)}' opacity='.4'/>` +
    pines(1060, 370, 118, hsl(166, 28, 22)) +
    pines(1220, 250, 90, hsl(170, 32, 12)),
  stacks: () =>
    sky(hsl(256, 34, 30), hsl(18, 80, 68), disc(800, 600, 110, hsl(38, 100, 74))) +
    `<rect y='660' width='1600' height='540' fill='${hsl(262, 28, 26)}'/>` +
    many(18, (i) => `<rect x='${800 - 260 + ((i * 97) % 130) + i * 4}' y='${678 + i * 26}' width='${360 - i * 13}' height='7' rx='3' fill='${hsl(30, 95, 70)}' opacity='${(0.85 - i * 0.035).toFixed(2)}'/>`) +
    `<path d='M410 800 L450 470 L486 420 L530 440 L548 560 L590 800 Z M1010 760 L1046 560 L1092 540 L1124 760 Z M1170 740 L1186 660 L1220 650 L1236 740 Z' fill='${hsl(266, 34, 14)}'/>` +
    ridge(1100, 56, 3, hsl(268, 34, 10), 10),
  salt: () =>
    sky(hsl(222, 58, 74), hsl(346, 70, 88), disc(640, 380, 46, hsl(20, 100, 95))) +
    ridge(645, 30, 5, hsl(252, 26, 62)) +
    `<rect y='660' width='1600' height='540' fill='${hsl(20, 40, 90)}'/>` +
    many(9, (i) => {
      const y = 668 + i * i * 7 + i * 14
      return `<path d='M0 ${y} H1600' stroke='${hsl(260, 22, 70)}' stroke-width='${1 + i / 2}' fill='none'/>`
    }) +
    many(21, (i) => `<path d='M800 650 L${(i - 10) * 300 + 800} 1200' stroke='${hsl(260, 22, 70)}' stroke-width='3' fill='none'/>`),
  peak: () =>
    sky(hsl(232, 52, 12), hsl(214, 46, 38), disc(980, 300, 62, hsl(48, 46, 92))) +
    many(90, (i) => `<circle cx='${(i * 419) % 1600}' cy='${(i * 173) % 620}' r='${1 + (i % 3)}' fill='${hsl(210, 40, 92)}' opacity='.8'/>`) +
    `<path d='M180 900 L760 350 L1010 590 L1140 500 L1600 900 Z' fill='${hsl(218, 34, 30)}'/><path d='M760 350 L930 513 L860 500 L820 570 L750 480 L690 540 L640 464 Z' fill='${hsl(208, 50, 88)}'/>` +
    ridge(880, 80, 2, hsl(224, 40, 18)) +
    ridge(1010, 60, 7, hsl(230, 46, 10), 14),
}

export const art = (scene: keyof typeof scenes) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1200' preserveAspectRatio='xMidYMid slice'>${scenes[scene]()}</svg>`
  )}`
