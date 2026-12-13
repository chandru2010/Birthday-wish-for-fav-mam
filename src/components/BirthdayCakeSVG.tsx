import React, { useId } from 'react';

interface BirthdayCakeSVGProps {
  flavorIndex?: number;
  frostingIndex?: number;
  toppingIndex?: number;
  candleIndex?: number;
  size?: 'sm' | 'md' | 'lg';
  lit?: boolean;
  showToppings?: boolean;
  showCandles?: boolean;
  animateEntrance?: boolean;
  className?: string;
}

const FLAVOR_PALETTES = [
  {
    // 0: Chocolate Fudge
    spongeLight: '#7A4936',
    spongeMid: '#5A3222',
    spongeDark: '#3B1E14',
    filling: '#F0DEC4',
    crumb: '#462519'
  },
  {
    // 1: Vanilla Cream
    spongeLight: '#FAF0CA',
    spongeMid: '#EED99C',
    spongeDark: '#D0B470',
    filling: '#FFFDF7',
    crumb: '#D5B874'
  },
  {
    // 2: Red Velvet
    spongeLight: '#BA3B52',
    spongeMid: '#94263B',
    spongeDark: '#6A1727',
    filling: '#FBF4F6',
    crumb: '#781B2C'
  },
  {
    // 3: Butterscotch
    spongeLight: '#E8B670',
    spongeMid: '#CA8E44',
    spongeDark: '#9D6727',
    filling: '#FFF1D6',
    crumb: '#AD742F'
  }
];

const FROSTING_PALETTES = [
  {
    // 0: Dark Ganache
    top: '#4F2D21',
    mid: '#3D2016',
    shadow: '#27120B',
    highlight: '#704535',
    rosette: '#653D2E'
  },
  {
    // 1: Whipped Ivory
    top: '#FFFDF7',
    mid: '#F4ECDC',
    shadow: '#D9CDB8',
    highlight: '#FFFFFF',
    rosette: '#FAF4E8'
  },
  {
    // 2: Rose Berry Cream
    top: '#F7C9D4',
    mid: '#EAA5B6',
    shadow: '#C8788E',
    highlight: '#FDE5EB',
    rosette: '#F9D6DF'
  },
  {
    // 3: Caramel Glaze
    top: '#EAB974',
    mid: '#D3974A',
    shadow: '#A76E28',
    highlight: '#F7D8A8',
    rosette: '#F2CA8D'
  }
];

const CANDLE_STYLES = [
  {
    // 0: 12 Sparkler Gold Candles
    colors: ['#D6B98C', '#FBBF24', '#FDE68A', '#FBBF24', '#D6B98C', '#FDE68A'],
    stripe: '#FFFBEB',
    isSparkler: true
  },
  {
    // 1: Classic 5 Ivory Candles
    colors: ['#F7F3EA', '#EFE8D8', '#F7F3EA', '#EFE8D8', '#F7F3EA'],
    stripe: '#D6B98C',
    isSparkler: false
  },
  {
    // 2: Rainbow 7 Candles
    colors: ['#FB7185', '#FBBF24', '#34D399', '#38BDF8', '#B8A9CC', '#F472B6', '#FBBF24'],
    stripe: '#FFFFFF',
    isSparkler: false
  }
];

interface CandleSlot {
  cx: number;
  baseY: number;
  topY: number;
  width: number;
}

const getCandleSlots = (candleIdx: number): CandleSlot[] => {
  const mode = candleIdx % 3;
  if (mode === 0) {
    // 12 Sparkler Candles arranged in 2 staggered oval rows across the top tier
    const backRow = [96, 118, 140, 162, 184].map((cx, i) => ({
      cx,
      baseY: 85,
      topY: i === 2 ? 43 : i === 1 || i === 3 ? 45 : 47,
      width: 4.4
    }));
    const frontRow = [85, 103, 121, 140, 159, 177, 195].map((cx, i) => ({
      cx,
      baseY: 92,
      topY: i === 3 ? 52 : i === 2 || i === 4 ? 54 : i === 1 || i === 5 ? 56 : 58,
      width: 4.4
    }));
    return [...backRow, ...frontRow];
  }

  if (mode === 2) {
    // 7 Rainbow Candles in a gentle arc
    return [84, 102, 121, 140, 159, 178, 196].map((cx, i) => {
      const dist = Math.abs(i - 3);
      return {
        cx,
        baseY: 89.5 - dist * 0.4,
        topY: 47 + dist * 2.5,
        width: 5.8
      };
    });
  }

  // 1: Classic 5 Candles
  return [92, 116, 140, 164, 188].map((cx, idx) => ({
    cx,
    baseY: 89,
    topY: idx === 2 ? 48 : idx === 1 || idx === 3 ? 52 : 55,
    width: 7.2
  }));
};

export const BirthdayCakeSVG: React.FC<BirthdayCakeSVGProps> = ({
  flavorIndex = 0,
  frostingIndex,
  toppingIndex = 0,
  candleIndex = 0,
  size = 'md',
  lit = true,
  showToppings = true,
  showCandles = true,
  animateEntrance = true,
  className = ''
}) => {
  const uid = useId().replace(/:/g, '');
  const flavor = FLAVOR_PALETTES[flavorIndex % FLAVOR_PALETTES.length];
  // Default frosting harmonizes with flavor when frostingIndex is not explicitly passed
  const resolvedFrostingIdx =
    frostingIndex !== undefined ? frostingIndex : flavorIndex === 0 ? 0 : flavorIndex === 2 ? 1 : 1;
  const frosting = FROSTING_PALETTES[resolvedFrostingIdx % FROSTING_PALETTES.length];
  const toppingType = toppingIndex % 4;
  const candleStyle = CANDLE_STYLES[candleIndex % CANDLE_STYLES.length];

  const dimensions =
    size === 'sm'
      ? 'w-36 h-32'
      : size === 'lg'
      ? 'w-52 h-44 sm:w-64 sm:h-56'
      : 'w-44 h-36 sm:w-52 sm:h-44';

  const candleSlots = getCandleSlots(candleIndex);

  const renderToppings = () => {
    if (toppingType === 0) {
      // 0: Gold Sprinkles (angled metallic gold & ivory confetti sprinkles)
      const sprinkles = [
        { x: 95, y: 92, rot: 22, color: '#FDE68A' },
        { x: 118, y: 98, rot: -35, color: '#D6B98C' },
        { x: 146, y: 94, rot: 45, color: '#FBBF24' },
        { x: 174, y: 97, rot: -18, color: '#FDE68A' },
        { x: 84, y: 145, rot: 30, color: '#FBBF24' },
        { x: 114, y: 152, rot: -25, color: '#FDE68A' },
        { x: 156, y: 147, rot: 15, color: '#D6B98C' },
        { x: 194, y: 150, rot: -40, color: '#FBBF24' },
        { x: 132, y: 176, rot: 20, color: '#FDE68A' },
        { x: 175, y: 172, rot: -30, color: '#D6B98C' }
      ];
      return (
        <g>
          {sprinkles.map((s, idx) => (
            <rect
              key={idx}
              x={s.x}
              y={s.y}
              width="7"
              height="2.4"
              rx="1.2"
              fill={s.color}
              transform={`rotate(${s.rot} ${s.x + 3.5} ${s.y + 1.2})`}
            />
          ))}
        </g>
      );
    }

    if (toppingType === 1) {
      // 1: Choco Chips (3D chocolate drops with warm highlight specks)
      const chips = [
        { x: 96, y: 95, r: 3.4 },
        { x: 124, y: 99, r: 3.8 },
        { x: 154, y: 94, r: 3.3 },
        { x: 180, y: 98, r: 3.5 },
        { x: 86, y: 148, r: 3.8 },
        { x: 120, y: 154, r: 4.1 },
        { x: 162, y: 149, r: 3.8 },
        { x: 198, y: 153, r: 3.6 },
        { x: 102, y: 178, r: 3.5 },
        { x: 182, y: 176, r: 3.7 }
      ];
      return (
        <g>
          {chips.map((c, idx) => (
            <g key={idx}>
              <path
                d={`M${c.x - c.r} ${c.y + 1.5} Q${c.x} ${c.y - c.r * 2} ${c.x + c.r} ${c.y + 1.5} Z`}
                fill="#331911"
              />
              <circle cx={c.x - 1} cy={c.y - 1} r="0.9" fill="#8B5A44" opacity="0.85" />
            </g>
          ))}
        </g>
      );
    }

    if (toppingType === 2) {
      // 2: Sugar Stars
      const stars = [
        { x: 95, y: 95, s: 0.72, fill: '#FBBF24' },
        { x: 127, y: 98, s: 0.85, fill: '#FDE68A' },
        { x: 158, y: 94, s: 0.75, fill: '#FBBF24' },
        { x: 184, y: 98, s: 0.7, fill: '#FDE68A' },
        { x: 88, y: 150, s: 0.85, fill: '#FDE68A' },
        { x: 140, y: 154, s: 0.9, fill: '#FBBF24' },
        { x: 192, y: 149, s: 0.82, fill: '#FDE68A' }
      ];
      return (
        <g>
          {stars.map((st, idx) => (
            <polygon
              key={idx}
              points="0,-5 1.4,-1.6 5,-1.5 2.1,0.8 3.2,4.4 0,2.3 -3.2,4.4 -2.1,0.8 -5,-1.5 -1.4,-1.6"
              fill={st.fill}
              stroke="#B45309"
              strokeWidth="0.4"
              transform={`translate(${st.x}, ${st.y}) scale(${st.s})`}
            />
          ))}
        </g>
      );
    }

    // 3: Berry Glaze (glossy berries & berry glaze pearls)
    const berries = [
      { x: 96, y: 92, r: 4.5 },
      { x: 126, y: 95, r: 4.8 },
      { x: 156, y: 94, r: 4.6 },
      { x: 184, y: 92, r: 4.4 },
      { x: 88, y: 146, r: 4.3 },
      { x: 142, y: 150, r: 4.6 },
      { x: 194, y: 146, r: 4.3 }
    ];
    return (
      <g>
        {berries.map((b, idx) => (
          <g key={idx}>
            <circle cx={b.x} cy={b.y} r={b.r} fill="#BE123C" />
            <circle cx={b.x - 1.3} cy={b.y - 1.4} r={b.r * 0.32} fill="#FDA4AF" opacity="0.8" />
            <path
              d={`M${b.x - 2} ${b.y - b.r + 0.5} L${b.x} ${b.y - b.r - 2} L${b.x + 2} ${b.y - b.r + 0.5}`}
              fill="#34D399"
              opacity="0.9"
            />
          </g>
        ))}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 280 240"
      className={`${dimensions} mx-auto select-none ${
        animateEntrance ? 'animate-cakeEntrance' : ''
      } ${className}`.trim()}
      role="img"
      aria-label="Layered birthday cake with frosting, decorations, and lit candles"
    >
      <defs>
        {/* 3D Cylindrical Sponge Shading */}
        <linearGradient id={`${uid}-sponge`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={flavor.spongeDark} />
          <stop offset="22%" stopColor={flavor.spongeLight} />
          <stop offset="68%" stopColor={flavor.spongeMid} />
          <stop offset="100%" stopColor={flavor.spongeDark} />
        </linearGradient>

        {/* Smooth Dimensional Frosting */}
        <linearGradient id={`${uid}-frosting`} x1="0%" y1="0%" x2="100%" y2="15%">
          <stop offset="0%" stopColor={frosting.mid} />
          <stop offset="28%" stopColor={frosting.highlight} />
          <stop offset="72%" stopColor={frosting.top} />
          <stop offset="100%" stopColor={frosting.shadow} />
        </linearGradient>

        {/* Stand / Ceramic Plate */}
        <linearGradient id={`${uid}-plate`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E2430" />
          <stop offset="35%" stopColor="#353D4C" />
          <stop offset="70%" stopColor="#292F3B" />
          <stop offset="100%" stopColor="#191E28" />
        </linearGradient>

        {/* Warm Ambient Candle Glow */}
        <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>

        {/* Soft Cast Shadow */}
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#090D16" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#090D16" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient Surface Drop Shadow */}
      <ellipse cx="140" cy="222" rx="108" ry="11" fill={`url(#${uid}-shadow)`} />

      {/* Pedestal Foot */}
      <path d="M122 206 L158 206 L168 220 L112 220 Z" fill={`url(#${uid}-plate)`} />
      <ellipse cx="140" cy="220" rx="30" ry="4.5" fill="#323947" stroke="#D6B98C" strokeWidth="0.8" />

      {/* Ceramic Cake Plate with Rim */}
      <ellipse cx="140" cy="202" rx="106" ry="14" fill="#181D27" />
      <ellipse
        cx="140"
        cy="199"
        rx="105"
        ry="13"
        fill={`url(#${uid}-plate)`}
        stroke="#D6B98C"
        strokeWidth="1.6"
      />
      <ellipse cx="140" cy="197" rx="92" ry="9.5" fill="#1E2532" opacity="0.65" />

      {/* ================= BOTTOM TIER ================= */}
      {/* Bottom tier cylinder base */}
      <path
        d="M52 142 L52 188 C52 197 228 197 228 188 L228 142 Z"
        fill={`url(#${uid}-sponge)`}
      />
      {/* Bottom tier subtle sponge crumb texture */}
      <g fill={flavor.crumb} opacity="0.32">
        <circle cx="75" cy="158" r="1.2" />
        <circle cx="96" cy="179" r="1.1" />
        <circle cx="122" cy="154" r="1.3" />
        <circle cx="155" cy="182" r="1.1" />
        <circle cx="186" cy="157" r="1.2" />
        <circle cx="206" cy="178" r="1.1" />
      </g>
      {/* Creamy Mid-Layer Filling peeking smoothly */}
      <path
        d="M52 164 C90 171 190 171 228 164 L228 171 C190 178 90 178 52 171 Z"
        fill={flavor.filling}
        opacity="0.94"
      />
      {/* Bottom tier top surface */}
      <ellipse cx="140" cy="142" rx="88" ry="12" fill={frosting.top} />
      {/* Bottom tier smooth frosting drips */}
      <path
        d="M52 142 C52 149 228 149 228 142 L228 152 C222 163 213 162 208 150 C203 167 192 167 187 151 C181 163 170 164 164 152 C158 171 144 171 139 152 C133 164 121 164 115 151 C109 168 96 168 91 151 C85 162 74 163 69 151 C64 162 56 161 52 151 Z"
        fill={`url(#${uid}-frosting)`}
      />
      {/* Subtle rim highlight on bottom tier */}
      <path
        d="M57 141 C95 147 185 147 223 141"
        fill="none"
        stroke={frosting.highlight}
        strokeWidth="1.2"
        opacity="0.65"
      />

      {/* Base Piped Rosette Border around plate seam */}
      <g fill={frosting.rosette} stroke={frosting.shadow} strokeWidth="0.6">
        {[58, 72, 86, 101, 116, 132, 148, 164, 179, 194, 208, 222].map((rx, idx) => (
          <ellipse key={idx} cx={rx} cy={191 + (idx > 2 && idx < 9 ? 2 : 0)} rx="7.5" ry="4.5" />
        ))}
      </g>

      {/* ================= TOP TIER ================= */}
      {/* Cast shadow on bottom tier */}
      <ellipse cx="140" cy="140" rx="66" ry="8.5" fill="#0B0F19" opacity="0.24" />
      {/* Top tier cylinder sponge */}
      <path
        d="M76 92 L76 135 C76 143 204 143 204 135 L204 92 Z"
        fill={`url(#${uid}-sponge)`}
      />
      {/* Top tier subtle sponge crumb texture */}
      <g fill={flavor.crumb} opacity="0.3">
        <circle cx="94" cy="110" r="1.1" />
        <circle cx="118" cy="128" r="1.2" />
        <circle cx="149" cy="109" r="1.1" />
        <circle cx="176" cy="129" r="1.2" />
      </g>
      {/* Top tier cream filling */}
      <path
        d="M76 113 C106 119 174 119 204 113 L204 119 C174 125 106 125 76 119 Z"
        fill={flavor.filling}
        opacity="0.94"
      />

      {/* Top Tier Frosting Cap & Glossy Drips */}
      <ellipse cx="140" cy="92" rx="64" ry="10.5" fill={frosting.top} />
      <path
        d="M76 92 C76 99 204 99 204 92 L204 102 C198 113 190 112 185 101 C179 118 168 118 163 102 C157 113 147 114 142 102 C136 120 124 120 119 102 C113 114 103 114 97 101 C91 115 81 113 76 102 Z"
        fill={`url(#${uid}-frosting)`}
      />
      {/* Specular gloss arc on top icing */}
      <ellipse cx="122" cy="89.5" rx="34" ry="4" fill={frosting.highlight} opacity="0.45" />

      {/* Mid-seam piped cream rosettes */}
      <g fill={frosting.rosette} stroke={frosting.shadow} strokeWidth="0.6">
        {[82, 95, 108, 121, 134, 147, 160, 173, 186, 198].map((rx, idx) => (
          <ellipse key={idx} cx={rx} cy={137 + (idx > 1 && idx < 8 ? 1.8 : 0)} rx="6.5" ry="3.8" />
        ))}
      </g>

      {/* Customized Toppings / Decorations */}
      <g
        style={{
          opacity: showToppings ? 1 : 0,
          transform: showToppings ? 'translateY(0px) scale(1)' : 'translateY(-5px) scale(0.96)',
          transformOrigin: '140px 125px',
          transition: 'opacity 260ms ease-out, transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        {renderToppings()}
      </g>

      {/* ================= CANDLES & FLAMES ================= */}
      <g
        style={{
          opacity: showCandles ? 1 : 0,
          transform: showCandles ? 'translateY(0px)' : 'translateY(-8px)',
          transformOrigin: '140px 85px',
          transition: 'opacity 260ms ease-out, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        {candleSlots.map((slot, idx) => {
          const { cx, baseY, topY, width } = slot;
          const candleColor = candleStyle.colors[idx % candleStyle.colors.length];
          const flickerClass = idx % 2 === 0 ? 'animate-candleFlicker' : 'animate-candleFlickerAlt';
          const baseHeight = baseY - topY;
          const halfW = width / 2;
          const flameScale = width < 5.5 ? 0.78 : width < 6.5 ? 0.88 : 1;

          return (
            <g key={`${candleIndex}-${idx}`}>
              {/* Candle base shadow on icing */}
              <ellipse cx={cx} cy={baseY} rx={halfW + 1.6} ry="1.6" fill="#0B0F19" opacity="0.24" />

              {/* Candle Wax Cylinder */}
              <rect
                x={cx - halfW}
                y={topY}
                width={width}
                height={baseHeight}
                rx={Math.min(2.6, halfW * 0.75)}
                fill={candleColor}
                stroke="#182333"
                strokeWidth="0.75"
              />
              {/* Subtle diagonal stripe detail */}
              <line
                x1={cx - halfW * 0.7}
                y1={topY + 8}
                x2={cx + halfW * 0.7}
                y2={topY + 12}
                stroke={candleStyle.stripe}
                strokeWidth="1.05"
                opacity="0.72"
              />
              <line
                x1={cx - halfW * 0.7}
                y1={topY + 17}
                x2={cx + halfW * 0.7}
                y2={topY + 21}
                stroke={candleStyle.stripe}
                strokeWidth="1.05"
                opacity="0.72"
              />
              {/* Specular wax highlight */}
              <line
                x1={cx - halfW * 0.45}
                y1={topY + 3}
                x2={cx - halfW * 0.45}
                y2={baseY - 2.5}
                stroke="#FFFFFF"
                strokeWidth="0.9"
                opacity="0.35"
              />

              {/* Wick */}
              <line x1={cx} y1={topY - 4.5} x2={cx} y2={topY} stroke="#1F2937" strokeWidth="1.35" />

              {/* Animated Flame & Sparkle */}
              {lit && showCandles && (
                <g
                  className={flickerClass}
                  style={{
                    transformOrigin: `${cx}px ${topY - 4}px`,
                    animationDelay: `${(idx % 6) * 0.12}s`
                  }}
                >
                  {/* Warm radial glow */}
                  <circle cx={cx} cy={topY - 11} r={12 * flameScale} fill={`url(#${uid}-glow)`} />

                  {/* Sparkler glints for Sparkler Gold option */}
                  {candleStyle.isSparkler && (
                    <g stroke="#FDE68A" strokeWidth="0.95" strokeLinecap="round" opacity="0.88">
                      <line x1={cx - 5.5} y1={topY - 13.5} x2={cx - 3.3} y2={topY - 11.5} />
                      <line x1={cx + 5.5} y1={topY - 13.5} x2={cx + 3.3} y2={topY - 11.5} />
                      <line x1={cx} y1={topY - 20} x2={cx} y2={topY - 17.2} />
                    </g>
                  )}

                  {/* Outer amber teardrop flame */}
                  <path
                    d={`M${cx} ${topY - 4.5 - 16 * flameScale} C${cx - 5.2 * flameScale} ${
                      topY - 4.5 - 8.5 * flameScale
                    } ${cx - 4.5 * flameScale} ${topY - 4.5} ${cx} ${topY - 4.5} C${
                      cx + 4.5 * flameScale
                    } ${topY - 4.5} ${cx + 5.2 * flameScale} ${topY - 4.5 - 8.5 * flameScale} ${cx} ${
                      topY - 4.5 - 16 * flameScale
                    } Z`}
                    fill="#F59E0B"
                  />
                  {/* Inner bright cream core */}
                  <path
                    d={`M${cx} ${topY - 5 - 11 * flameScale} C${cx - 2.5 * flameScale} ${
                      topY - 5 - 6 * flameScale
                    } ${cx - 2.1 * flameScale} ${topY - 5} ${cx} ${topY - 5} C${
                      cx + 2.1 * flameScale
                    } ${topY - 5} ${cx + 2.5 * flameScale} ${topY - 5 - 6 * flameScale} ${cx} ${
                      topY - 5 - 11 * flameScale
                    } Z`}
                    fill="#FEF9C3"
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
};
