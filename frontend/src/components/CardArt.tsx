/*
 * Loyalty cards, redrawn as vectors from photos of the real plastic cards:
 *   AB Plus (sky-blue, tumbling P·L·U·S letters), Μασούτης mascard (navy, red mascot), Γαλαξίας Bonus
 *   (blue/yellow), ΣΥΝ.ΚΑ Bonus Card (red ribbon S), Χαλκιαδάκης Xtra card (graphite, rainbow X),
 *   Θανόπουλος Bonus member card (periwinkle S swoosh), Κρητικός club card (navy split with %).
 * Real store logos (public/logos) are embedded where the card carries the logo.
 * Sklavenitis and My Market run no loyalty-card programme, so theirs are store cards built from the
 * official logo and brand colours (handy for gift or coupon cards). Card ratio is ID-1: 340 × 214.
 */
import { useId, type ReactNode } from 'react';

const W = 340;
const H = 214;
const SANS = '"Allo", -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const HEAVY = '"Arial Black", "Segoe UI Black", "Helvetica Neue", Arial, sans-serif';

function Frame({ children, label, number, ink = '#fff', id }: { children: ReactNode; label?: string | null; number?: string; ink?: string; id: string }) {
  const last = number ? number.replace(/\s/g, '').slice(-4) : '';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block size-full" role="img" aria-hidden="true">
      <defs>
        <clipPath id={`${id}clip`}><rect width={W} height={H} rx={14} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}clip)`}>
        {children}
        {/* subtle plastic sheen */}
        <rect width={W} height={H} fill={`url(#${id}sheen)`} />
        <defs>
          <linearGradient id={`${id}sheen`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.08" />
          </linearGradient>
        </defs>
      </g>
      {(label || last) && (
        <g fontFamily={SANS} fill={ink} opacity={0.92}>
          {label && <text x={18} y={H - 14} fontSize={12} fontWeight={600} letterSpacing={0.3}>{label}</text>}
          {last && <text x={W - 18} y={H - 14} fontSize={12} fontWeight={600} textAnchor="end" letterSpacing={1.6}>•••• {last}</text>}
        </g>
      )}
    </svg>
  );
}

type P = ArtProps & { id: string };

// Traced from AB's own card artwork (ab.gr): sky-blue #009fe3, tumbling P·L·U·S (navy, mid-blue, red, white)
// and the AB tile, kept as filled paths so it renders crisply at any size.
const AB_PATHS: [string, string][] = [
  ['#263487', 'M169.3 21.7L160.3 24.3L149.3 29.4L143.6 31.2L137.0 34.6L118.9 41.5L113.6 44.3L116.5 52.9L119.1 57.6L119.1 58.9L121.8 63.6L121.8 64.9L124.4 69.6L124.4 70.9L127.1 75.6L127.1 76.9L129.7 81.6L131.5 87.2L135.0 93.7L138.7 103.1L140.1 103.8L142.3 102.3L144.0 102.3L149.3 111.7L151.9 114.9L158.5 112.6L159.2 111.3L151.9 99.7L151.5 97.1L170.2 86.2L170.2 84.2L167.6 79.5L166.0 74.6L170.4 74.1L171.8 75.0L178.4 75.0L179.7 74.1L182.8 74.1L186.1 71.8L185.2 47.3L184.3 46.0L184.5 37.6L196.0 37.2L198.6 36.1L198.2 33.9L195.3 30.1L189.4 25.4L183.7 22.6L181.5 22.6L180.1 21.7ZM157.7 44.0L163.8 44.3L167.4 47.7L169.3 52.4L169.3 55.4L168.2 57.6L164.7 61.0L162.5 62.1L159.9 61.7L153.7 47.3L154.1 45.8Z'],
  ['#3f6db3', 'M212.5 35.5L211.0 36.3L185.2 37.2L184.3 38.0L184.3 46.0L185.2 47.3L185.2 60.6L186.1 61.9L185.6 73.3L187.0 76.5L186.7 86.4L188.5 88.1L199.5 107.4L200.8 108.5L209.6 105.9L221.5 105.9L222.8 106.8L226.8 106.8L228.1 107.6L234.7 108.5L242.7 111.1L250.2 114.5L257.0 113.4L257.4 106.6L256.5 105.3L256.1 94.1L244.9 93.9L243.5 94.8L229.9 94.8L228.6 95.6L224.2 95.2L224.0 83.4L223.1 82.1L223.1 68.8L222.2 67.5L222.2 54.1L221.3 52.9L221.3 39.5L219.5 35.5Z'],
  ['#e30613', 'M182.1 80.4L155.5 95.0L151.9 97.5L151.9 98.8L156.3 106.6L162.1 114.7L164.3 119.5L172.0 131.5L173.7 137.1L171.8 140.1L168.7 140.9L165.2 138.4L151.9 116.9L148.9 110.4L143.6 102.7L140.5 103.6L136.5 106.6L131.7 108.7L112.7 119.9L113.2 122.0L115.4 124.0L132.6 124.0L136.5 125.9L139.0 128.1L142.0 133.2L142.0 165.4L144.5 168.2L148.4 171.0L154.1 173.8L160.3 175.5L168.2 176.2L169.1 175.5L174.2 175.3L172.4 172.3L187.2 149.5L188.5 150.0L190.7 155.6L193.3 159.0L197.7 162.9L199.3 163.1L200.8 161.6L204.6 156.0L204.6 154.7L203.5 153.4L197.3 149.3L191.6 143.5L187.8 136.2L187.0 129.8L187.8 128.5L188.7 122.0L191.6 116.5L196.4 111.5L199.9 109.1L199.9 107.9L183.4 80.8Z'],
  ['#ffffff', 'M212.5 105.9L211.0 106.8L206.1 106.8L203.5 107.6L195.5 112.4L192.5 115.6L188.7 122.9L188.7 125.0L187.8 126.3L187.8 135.4L190.7 141.8L194.7 146.7L197.3 148.3L201.3 152.1L205.2 154.3L210.3 159.0L211.6 160.7L211.4 164.2L207.4 166.9L200.4 165.0L193.6 159.4L190.7 155.6L188.5 150.8L187.2 150.2L175.7 167.2L172.9 173.0L178.4 177.0L187.6 181.6L205.2 187.6L207.4 187.6L212.3 189.3L216.2 189.3L217.6 190.2L232.1 190.2L240.5 187.4L244.4 184.6L249.3 179.6L251.3 175.8L253.0 169.7L253.0 161.6L251.3 156.4L248.2 152.1L238.7 144.0L226.8 135.8L224.8 132.8L224.8 129.8L228.1 127.4L231.2 127.4L237.8 130.2L243.1 134.5L248.0 142.7L249.3 143.1L263.4 122.9L263.4 121.6L259.8 119.0L247.1 112.8L243.1 111.9L240.0 110.2L237.8 110.2L233.9 108.5L227.3 107.6L225.9 106.8ZM87.4 124.0L85.9 125.0L83.9 124.8L81.5 125.9L78.8 128.5L76.9 132.6L77.3 134.3L78.4 133.2L78.8 130.8L81.3 128.1L85.4 125.5L131.5 125.3L129.9 124.0ZM133.4 124.8L132.3 125.5L136.7 127.6L140.7 133.4L141.2 131.7L140.1 129.3L136.5 125.9ZM102.6 130.0L101.5 130.6L92.5 147.0L91.2 148.3L89.0 153.8L92.3 153.8L94.7 149.1L96.0 148.0L113.0 148.0L117.4 154.1L130.4 153.6L130.4 152.6L117.2 130.2ZM103.5 133.6L105.0 134.1L107.5 137.9L110.1 143.1L109.9 144.4L97.8 144.4L98.2 142.2ZM81.7 155.6L81.3 183.5L84.1 187.4L86.3 188.4L131.7 188.4L135.6 185.6L136.7 183.5L136.7 161.6L135.2 159.2L131.7 157.5L86.3 157.5ZM89.2 160.9L123.8 160.9L126.4 161.8L128.6 163.7L129.7 165.9L129.7 168.9L128.2 172.5L130.6 174.5L131.5 179.2L129.7 182.6L125.5 185.0L89.2 185.0L88.3 184.1L88.3 161.8ZM101.7 164.4L100.6 165.2L100.6 169.5L101.5 170.4L111.4 170.4L113.8 168.0L113.6 166.3L111.4 164.4ZM140.9 164.4L140.3 165.2L140.3 184.6L138.1 188.6L133.7 191.9L85.4 191.9L79.9 188.6L77.5 183.3L76.9 186.1L78.0 188.2L81.5 191.7L85.4 193.6L132.6 193.6L136.7 191.4L140.1 188.2L142.0 183.5L142.0 165.9ZM100.9 173.8L99.8 174.7L99.8 180.1L101.3 181.6L111.4 181.6L113.2 180.7L114.7 178.3L113.8 175.3L111.4 173.8Z'],
];

function AB(p: P) {
  return (
    <Frame {...p}>
      <rect width={W} height={H} fill="#009fe3" />
      {AB_PATHS.map(([fill, d]) => <path key={fill} d={d} fill={fill} fillRule="evenodd" />)}
    </Frame>
  );
}

function MasMascot() {
  // The red mascard mascot: a cheerful red "M" holding a card over its head.
  return (
    <g transform="translate(258 44)">
      <rect x={10} y={-8} width={40} height={28} rx={3} fill="#e9f1fb" stroke="#9db5d6" strokeWidth={1.5} transform="rotate(-14 30 6)" />
      <rect x={16} y={-2} width={28} height={6} fill="#3d6fb5" transform="rotate(-14 30 6)" />
      <path d="M8 26 L18 18 L30 30 L42 18 L52 26 L50 70 L38 70 L38 44 L30 54 L22 44 L22 70 L10 70 Z" fill="#e3242b" stroke="#a5121a" strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={24} cy={36} r={4.5} fill="#fff" /><circle cx={36} cy={36} r={4.5} fill="#fff" />
      <circle cx={25} cy={37} r={2} fill="#111" /><circle cx={37} cy={37} r={2} fill="#111" />
      <path d="M22 46 Q30 54 38 46" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M8 30 Q-4 20 2 8" stroke="#e3242b" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M52 30 Q62 18 56 6" stroke="#e3242b" strokeWidth={6} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Masoutis(p: P) {
  return (
    <Frame {...p}>
      <defs>
        <linearGradient id={`${p.id}bg`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25407a" /><stop offset="1" stopColor="#1d3264" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${p.id}bg)`} />
      <text x={22} y={40} fill="#fff" fontFamily={HEAVY} fontWeight={900} fontStyle="italic" fontSize={17} letterSpacing={-0.3}>μασούτης</text>
      <text x={18} y={94} fontFamily={SANS} fontWeight={800} fontSize={52} letterSpacing={-2}>
        <tspan fill="#e4232f">mas</tspan><tspan fill="#94b8ea">card</tspan>
      </text>
      <line x1={20} y1={103} x2={262} y2={103} stroke="#fff" strokeOpacity={0.85} strokeWidth={1.2} />
      <text x={22} y={120} fill="#fff" fontFamily={SANS} fontStyle="italic" fontWeight={500} fontSize={13.5}>Η κάρτα μας, τα προνόμιά σας!</text>
      <MasMascot />
    </Frame>
  );
}

function Galaxias(p: P) {
  return (
    <Frame {...p} ink="#0d3f8f">
      <rect width={W} height={H} fill="#ffe100" />
      <path d={`M0 0 H${W} V${H * 0.18} L0 ${H * 0.52} Z`} fill="#0e55aa" />
      <path d={`M0 ${H * 0.52} L${W} ${H * 0.18} V${H * 0.22} L0 ${H * 0.56} Z`} fill="#0b4796" opacity={0.35} />
      <text x={18} y={44} fill="#ffe100" fontFamily={HEAVY} fontWeight={900} fontSize={30} letterSpacing={-0.8} stroke="#0a3f86" strokeWidth={1}>Γαλαξίας</text>
      <g transform="translate(20 56)">
        <rect width={18} height={12} fill="#fff" />
        {[0, 2, 4, 6, 8].map((i) => <rect key={i} y={(i * 12) / 9} width={18} height={12 / 9} fill="#0d5eaf" />)}
        <rect width={7.2} height={(12 / 9) * 5} fill="#0d5eaf" />
        <rect x={2.9} width={1.4} height={(12 / 9) * 5} fill="#fff" />
        <rect y={(12 / 9) * 2} width={7.2} height={12 / 9} fill="#fff" />
      </g>
      <text x={44} y={66} fill="#fff" fontFamily={SANS} fontWeight={600} fontSize={10.5}>Το Ελληνικό Σούπερ Μάρκετ</text>
      <text x={W - 18} y={122} fill="#0e55aa" fontFamily={SANS} fontWeight={400} fontSize={21} textAnchor="end">Η δική μου κάρτα</text>
      <text x={W - 16} y={168} fill="#0e55aa" fontFamily={HEAVY} fontWeight={900} fontSize={50} textAnchor="end" letterSpacing={-0.5}>BONUS</text>
      <text x={W - 18} y={186} fill="#0e55aa" fontFamily={SANS} fontWeight={600} fontSize={11} textAnchor="end">Προσφορές · Δώρα · Προνόμια</text>
    </Frame>
  );
}

function Synka(p: P) {
  return (
    <Frame {...p}>
      <defs>
        <linearGradient id={`${p.id}r`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8f0f15" /><stop offset="0.55" stopColor="#d3222a" /><stop offset="1" stopColor="#ea3a3f" /></linearGradient>
        <linearGradient id={`${p.id}r2`} x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#9a1118" /><stop offset="1" stopColor="#e2343a" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="#e3242b" />
      {/* the ribbon "S" */}
      <path d="M150 -10 C70 0 20 40 40 90 C52 120 110 118 112 150 C114 182 70 205 20 224 L-10 224 L-10 200 C40 185 72 170 70 150 C68 128 10 128 2 90 C-8 35 60 -8 130 -10 Z" fill={`url(#${p.id}r)`} />
      <path d="M112 150 C114 182 70 205 20 224 L60 224 C100 205 128 182 124 150 C120 118 70 112 58 92 C70 116 110 122 112 150 Z" fill={`url(#${p.id}r2)`} opacity={0.9} />
      <g transform="translate(206 30)">
        <rect width={116} height={56} rx={5} fill="#fff" />
        <rect x={3} y={3} width={110} height={30} rx={3} fill="#1e63b6" />
        <text x={58} y={27} fill="#fff" fontFamily={HEAVY} fontWeight={900} fontSize={21} textAnchor="middle" letterSpacing={-0.5}>SYN.KA</text>
        <text x={58} y={50} fill="#d3222a" fontFamily={SANS} fontWeight={500} fontSize={14} textAnchor="middle">super markets</text>
      </g>
      <text x={W - 18} y={146} fill="#fff" fontFamily={SANS} fontWeight={800} fontSize={26} textAnchor="end" letterSpacing={1.5}>BONUS CARD</text>
      <text x={W - 18} y={166} fill="#fff" fontFamily={SANS} fontWeight={700} fontSize={11.5} textAnchor="end" opacity={0.95}>www.synka-sm.gr</text>
    </Frame>
  );
}

function Xalkiadakis(p: P) {
  return (
    <Frame {...p}>
      <defs>
        <linearGradient id={`${p.id}bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b3b3e" /><stop offset="1" stopColor="#19191b" /></linearGradient>
        <linearGradient id={`${p.id}x`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff3b6b" /><stop offset="0.3" stopColor="#ffb300" /><stop offset="0.55" stopColor="#3ecf5c" /><stop offset="0.8" stopColor="#21a9ff" /><stop offset="1" stopColor="#8e5cff" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${p.id}bg)`} />
      {/* big embossed X */}
      <path d="M-30 -20 H70 L140 80 L210 -20 H300 L190 120 L300 250 H205 L140 165 L75 250 H-20 L90 120 Z" fill="#000" opacity={0.22} />
      <g transform="translate(150 40)">
        <text x={0} y={52} fontFamily={HEAVY} fontWeight={900} fontSize={66} fill={`url(#${p.id}x)`}>X</text>
        <text x={46} y={52} fill="#fff" fontFamily={SANS} fontWeight={700} fontSize={42} letterSpacing={-1}>tra</text>
        <text x={48} y={84} fill="#fff" fontFamily={SANS} fontWeight={500} fontSize={30} letterSpacing={-0.5}>card</text>
        <text x={50} y={100} fill="#fff" fontFamily={SANS} fontWeight={600} fontSize={8.5} letterSpacing={4.2} opacity={0.9}>EXCLUSIVE</text>
        <text x={50} y={116} fill="#cfd6ff" fontFamily={SANS} fontStyle="italic" fontWeight={500} fontSize={9.5}>και τα Xtras όλα!</text>
      </g>
      <g transform="translate(18 166)">
        <rect width={128} height={28} rx={6} fill="#fff" />
        <image href="/logos/xalkiadakis.png" x={6} y={4} width={116} height={20} preserveAspectRatio="xMidYMid meet" />
      </g>
    </Frame>
  );
}

function BonusLogo({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const tiles = ['#e2231a', '#1f6fd1', '#f39200', '#2fa84f', '#ffc20e'];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {tiles.map((c, i) => <rect key={c} x={i * 22} y={i % 2 ? 2 : 0} width={26} height={24} rx={4} fill={c} transform={`rotate(${[-8, -3, 5, -2, 7][i]} ${i * 22 + 13} 12)`} />)}
      <text x={60} y={21} textAnchor="middle" fontFamily={HEAVY} fontWeight={900} fontStyle="italic" fontSize={24} fill="#fff" stroke="#1b2a7a" strokeWidth={3.5} paintOrder="stroke">Bonus</text>
    </g>
  );
}

function Thanopoulos(p: P) {
  return (
    <Frame {...p}>
      <defs>
        <linearGradient id={`${p.id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5d86d8" /><stop offset="0.45" stopColor="#2a46a8" /><stop offset="1" stopColor="#233a9a" /></linearGradient>
      </defs>
      <rect width={W} height={H} fill="#7698d6" />
      {/* the big S swoosh on the left */}
      <path d="M150 -6 C80 -4 46 30 52 70 C58 106 112 118 112 150 C112 184 72 206 0 214 L0 160 C40 150 58 140 56 128 C52 108 0 98 0 60 L0 -6 Z" fill={`url(#${p.id}s)`} />
      <path d="M150 -6 C108 -2 84 26 88 56 C92 86 130 100 128 130 C126 168 96 196 40 214 L70 214 C126 192 146 162 144 130 C142 96 104 84 102 56 C100 30 122 6 170 -6 Z" fill="#3b5fbf" opacity={0.55} />
      {/* Super logo */}
      <g transform="translate(258 20)">
        <text x={0} y={18} fill="#fff" fontFamily={SANS} fontStyle="italic" fontWeight={800} fontSize={20} stroke="#1f3f9e" strokeWidth={0.8}>Super</text>
        <rect x={20} y={22} width={42} height={20} rx={4} fill="#e2231a" />
        <path d="M27 27 H55 M27 32 H55 M27 37 H55" stroke="#fff" strokeWidth={2.4} />
        <text x={62} y={52} fill="#fff" fontFamily={SANS} fontSize={5.5} fontWeight={700} textAnchor="end" letterSpacing={0.4}>ΕΤΟΣ ΙΔΡΥΣΗΣ 1877</text>
      </g>
      <BonusLogo x={196} y={118} />
      <text x={W - 18} y={168} fill="#fff" fontFamily={SANS} fontWeight={700} fontSize={10.5} textAnchor="end" letterSpacing={0.3}>ΚΑΡΤΑ ΜΕΛΟΥΣ | MEMBER CARD</text>
    </Frame>
  );
}

function Kritikos(p: P) {
  return (
    <Frame {...p}>
      <rect width={W} height={H} fill="#102b5e" />
      <path d={`M0 0 H120 L190 ${H} H0 Z`} fill="#2c5e96" />
      <g fill="#122e63" opacity={0.95}>
        <circle cx={46} cy={70} r={15} />
        <circle cx={104} cy={140} r={15} />
        <rect x={64} y={40} width={16} height={136} rx={4} transform="rotate(32 72 108)" />
      </g>
      <g transform="translate(184 56)">
        <rect width={140} height={34} rx={8} fill="#fff" />
        <image href="/logos/kritikos.png" x={8} y={5} width={124} height={24} preserveAspectRatio="xMidYMid meet" />
      </g>
      <text x={W - 20} y={170} fill="#fff" fontFamily={SANS} fontWeight={500} fontSize={30} textAnchor="end" letterSpacing={-0.5}>club card</text>
    </Frame>
  );
}

/** Store card for chains without a loyalty programme: official logo on a plate, brand colour band. */
function StoreCard({ p, bg, band, logo, logoW = 220, logoH = 52, title, ink = '#fff', plate = true }: {
  p: P; bg: string; band?: string; logo: string; logoW?: number; logoH?: number; title?: string; ink?: string; plate?: boolean;
}) {
  return (
    <Frame {...p} ink={ink}>
      <rect width={W} height={H} fill={bg} />
      {band && <path d={`M0 ${H * 0.62} C${W * 0.35} ${H * 0.5} ${W * 0.7} ${H * 0.72} ${W} ${H * 0.58} V${H} H0 Z`} fill={band} />}
      {plate && <rect x={(W - logoW) / 2 - 14} y={34} width={logoW + 28} height={logoH + 20} rx={12} fill="#fff" />}
      <image href={logo} x={(W - logoW) / 2} y={44} width={logoW} height={logoH} preserveAspectRatio="xMidYMid meet" />
      {title && <text x={W / 2} y={150} fill={ink} fontFamily={SANS} fontWeight={700} fontSize={15} textAnchor="middle" letterSpacing={0.4}>{title}</text>}
    </Frame>
  );
}

function Lidl(p: P) {
  return (
    <Frame {...p}>
      <rect width={W} height={H} fill="#0050aa" />
      <circle cx={W - 30} cy={30} r={110} fill="#fff000" opacity={0.08} />
      <image href="/logos/lidl-mark.svg" x={20} y={20} width={64} height={64} />
      <text x={98} y={66} fill="#fff" fontFamily={SANS} fontWeight={800} fontSize={34} letterSpacing={-0.8}>Lidl <tspan fill="#fff000">Plus</tspan></text>
    </Frame>
  );
}

function Generic({ p, from, to, title, subtitle, mark }: { p: P; from: string; to: string; title: string; subtitle: string; mark?: string }) {
  return (
    <Frame {...p}>
      <defs><linearGradient id={`${p.id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient></defs>
      <rect width={W} height={H} fill={`url(#${p.id}g)`} />
      <circle cx={W - 30} cy={-20} r={120} fill="#fff" opacity={0.07} />
      {mark && <><rect x={18} y={18} width={56} height={56} rx={14} fill="#fff" /><image href={mark} x={24} y={24} width={44} height={44} /></>}
      <text x={mark ? 90 : 22} y={52} fill="#fff" fontFamily={SANS} fontWeight={800} fontSize={28} letterSpacing={-0.5}>{title}</text>
      <text x={mark ? 92 : 24} y={72} fill="#fff" fontFamily={SANS} fontWeight={600} fontSize={13} opacity={0.85}>{subtitle}</text>
    </Frame>
  );
}

export type ArtProps = { label?: string | null; number?: string };

export function CardArt({ chain, ...rest }: ArtProps & { chain: string }) {
  const id = useId().replace(/:/g, '');
  const p = { ...rest, id };
  switch (chain) {
    case 'ab': return <AB {...p} />;
    case 'masoutis': return <Masoutis {...p} />;
    case 'galaxias': return <Galaxias {...p} />;
    case 'synka': return <Synka {...p} />;
    case 'xalkiadakis': return <Xalkiadakis {...p} />;
    case 'thanopoulos': return <Thanopoulos {...p} />;
    case 'kritikos': return <Kritikos {...p} />;
    case 'sklavenitis': return <StoreCard p={p} bg="#f47920" band="#d9661a" logo="/logos/sklavenitis.svg" logoW={236} logoH={40} title="ΚΑΡΤΑ ΠΕΛΑΤΗ" />;
    case 'mymarket': return <StoreCard p={p} bg="#ffffff" band="#007ac2" logo="/logos/mymarket.svg" logoW={240} logoH={60} plate={false} ink="#fff" />;
    case 'bazaar': return <Generic p={p} from="#0f8a55" to="#05613a" title="Bazaar" subtitle="Κάρτα πελάτη" mark="/logos/bazaar-mark.png" />;
    case 'lidl': return <Lidl {...p} />;
    case 'marketin': return <Generic p={p} from="#d81818" to="#9b0f14" title="Market In" subtitle="Κάρτα πελάτη" mark="/logos/marketin-mark.png" />;
    case 'efresh': return <Generic p={p} from="#84c030" to="#4d8a14" title="e-Fresh" subtitle="Κάρτα πελάτη" mark="/logos/efresh-mark.png" />;
    default: return <Generic p={p} from="#4b5563" to="#1f2937" title={rest.label || 'Κάρτα'} subtitle="Loyalty card" />;
  }
}
