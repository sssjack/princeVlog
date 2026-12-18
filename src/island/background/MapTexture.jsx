import React from 'react';

/**
 * Layer 4: Hand-drawn SVG nautical & exhibition-themed map textures.
 * Each page theme renders distinct margin-weighted vector art so the central
 * reading/content column stays clean, airy, and legible.
 */
export const MapTexture = React.memo(function MapTexture({ pageTheme = 'home', code = '', yearWatermark = '' }) {
  if (pageTheme === 'article-detail') {
    return (
      <div className="atlas-layer atlas-map is-article-detail" aria-hidden="true">
        <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {/* Ultra-restrained vertical margin rules & archival folio tag */}
          <line x1="68" y1="84" x2="68" y2="836" stroke="currentColor" strokeWidth="0.7" opacity="0.16" />
          <line x1="1372" y1="84" x2="1372" y2="836" stroke="currentColor" strokeWidth="0.7" opacity="0.16" />
          <path d="M56 120 H80 M56 780 H80 M1360 120 H1384 M1360 780 H1384" stroke="currentColor" strokeWidth="0.75" opacity="0.2" />
          <text x="82" y="108" fill="currentColor" fontSize="9.5" letterSpacing="2.4" opacity="0.24" fontFamily="monospace">
            {code || 'FOLIO · QUIET READING'}
          </text>
          <text x="1358" y="814" textAnchor="end" fill="currentColor" fontSize="9" letterSpacing="2" opacity="0.2" fontFamily="monospace">
            MUSEUM OF MY LIFE
          </text>
        </svg>
      </div>
    );
  }

  if (pageTheme === 'articles') {
    return (
      <div className="atlas-layer atlas-map is-articles" aria-hidden="true">
        <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {/* Left margin archival index lines & subtle contour ridge */}
          <g stroke="currentColor" fill="none" opacity="0.24">
            <line x1="52" y1="92" x2="52" y2="820" strokeWidth="0.8" />
            <line x1="58" y1="92" x2="58" y2="820" strokeWidth="0.45" strokeDasharray="3 7" />
            <path d="M-20 190 C65 170, 128 232, 165 292 C192 336, 134 398, 62 414 C24 422, -10 402, -30 390" strokeWidth="1" />
            <path d="M-16 218 C48 202, 102 248, 128 294 C148 328, 106 372, 54 384" strokeWidth="0.8" />
            <path d="M-12 246 C34 236, 74 268, 92 298 C106 322, 78 348, 44 356" strokeWidth="0.65" strokeDasharray="4 4" />
          </g>
          {/* Right margin abstract open-book & stacked catalog sheets */}
          <g stroke="currentColor" fill="none" opacity="0.24">
            <path d="M1292 176 Q1336 154 1378 176 L1378 246 Q1336 226 1292 246 Z" strokeWidth="1" />
            <path d="M1378 176 Q1420 154 1462 176 L1462 246 Q1420 226 1378 246 Z" strokeWidth="1" />
            <line x1="1310" y1="196" x2="1360" y2="196" strokeWidth="0.7" />
            <line x1="1310" y1="210" x2="1354" y2="210" strokeWidth="0.7" />
            <line x1="1310" y1="224" x2="1364" y2="224" strokeWidth="0.7" />
            {/* Bottom-right stacked index cards */}
            <rect x="1296" y="694" width="112" height="72" rx="4" strokeWidth="0.9" transform="rotate(-6 1352 730)" />
            <rect x="1312" y="706" width="112" height="72" rx="4" strokeWidth="0.8" transform="rotate(3 1368 742)" />
            <line x1="1326" y1="726" x2="1392" y2="726" strokeWidth="0.7" />
            <line x1="1326" y1="742" x2="1378" y2="742" strokeWidth="0.7" />
          </g>
          {/* Sparse archival catalog codes */}
          <g fill="currentColor" opacity="0.28" fontFamily="monospace" fontSize="9.5" letterSpacing="2">
            <text x="70" y="124">CAT.EX-02 · THOUGHT FOREST</text>
            <text x="70" y="794">INDEX 2018—2026 · FOLIO ARCHIVE</text>
            <text x="1398" y="138" textAnchor="end">SHELF B · 04</text>
            <text x="1398" y="668" textAnchor="end">37°30&apos;N 122°07&apos;E</text>
          </g>
        </svg>
      </div>
    );
  }

  if (pageTheme === 'years') {
    return (
      <div className="atlas-layer atlas-map is-years" aria-hidden="true">
        <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {/* Top-right astrolabe concentric rings & clock ticks */}
          <g transform="translate(1310, 170)" stroke="currentColor" fill="none" opacity="0.24">
            <circle r="195" strokeWidth="0.8" strokeDasharray="4 6" />
            <circle r="148" strokeWidth="0.9" />
            <circle r="96" strokeWidth="0.7" strokeDasharray="2 5" />
            <circle r="44" strokeWidth="0.7" />
            <line x1="-215" y1="0" x2="215" y2="0" strokeWidth="0.6" opacity="0.6" />
            <line x1="0" y1="-215" x2="0" y2="215" strokeWidth="0.6" opacity="0.6" />
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-148"
                x2="0"
                y2="-136"
                strokeWidth="1.2"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          {/* Bottom-left orbital arc & sparse star crosses */}
          <g stroke="currentColor" fill="none" opacity="0.22">
            <path d="M-40 690 Q120 620 210 740 T360 920" strokeWidth="1" strokeDasharray="5 7" />
            <path d="M-20 740 Q105 685 180 785" strokeWidth="0.7" />
            {[
              [82, 210],
              [126, 286],
              [58, 520],
              [1362, 540],
              [1296, 760],
              [114, 712],
            ].map(([sx, sy], i) => (
              <g key={i} transform={`translate(${sx}, ${sy})`}>
                <line x1="-5" y1="0" x2="5" y2="0" strokeWidth="0.9" />
                <line x1="0" y1="-5" x2="0" y2="5" strokeWidth="0.9" />
                <circle r="1.4" fill="currentColor" />
              </g>
            ))}
          </g>
          {/* Large low-opacity serif year watermark in far right margin */}
          {yearWatermark ? (
            <text
              x="1406"
              y="842"
              textAnchor="end"
              fill="currentColor"
              fontFamily="Georgia, 'Noto Serif SC', serif"
              fontWeight="800"
              fontSize="168"
              letterSpacing="-6"
              opacity="0.065"
            >
              {yearWatermark}
            </text>
          ) : null}
          <g fill="currentColor" opacity="0.28" fontFamily="monospace" fontSize="9.5" letterSpacing="2">
            <text x="58" y="122">{code || 'TIME LIGHTHOUSE · ORBIT'}</text>
            <text x="58" y="838">EPOCH 2018.01 — 2026.12</text>
          </g>
        </svg>
      </div>
    );
  }

  if (pageTheme === 'gallery') {
    return (
      <div className="atlas-layer atlas-map is-gallery" aria-hidden="true">
        <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {/* Far-left subtle 35mm film sprocket strip */}
          <g stroke="currentColor" fill="none" opacity="0.2">
            <line x1="34" y1="74" x2="34" y2="854" strokeWidth="0.8" />
            <line x1="62" y1="74" x2="62" y2="854" strokeWidth="0.8" />
            {[110, 170, 230, 290, 350, 410, 470, 530, 590, 650, 710, 770].map((fy) => (
              <rect key={fy} x="41" y={fy} width="14" height="18" rx="3" strokeWidth="0.85" />
            ))}
          </g>
          {/* Faint tilted polaroid frame outlines in outer right margin */}
          <g stroke="currentColor" fill="none" opacity="0.22">
            <g transform="translate(1345, 220) rotate(9)">
              <rect x="-56" y="-68" width="112" height="132" rx="4" strokeWidth="1" />
              <rect x="-46" y="-56" width="92" height="84" rx="2" strokeWidth="0.7" strokeDasharray="3 4" />
            </g>
            <g transform="translate(1332, 680) rotate(-7)">
              <rect x="-52" y="-62" width="104" height="122" rx="4" strokeWidth="0.95" />
              <rect x="-42" y="-52" width="84" height="76" rx="2" strokeWidth="0.65" />
              <text x="0" y="45" textAnchor="middle" fill="currentColor" fontSize="8.5" fontFamily="monospace" stroke="none">
                MEMORY BAY
              </text>
            </g>
            {/* Gentle shoreline wave marks */}
            <path d="M1260 440 q14 -8 28 0 t28 0 t28 0 t28 0" strokeWidth="1" />
            <path d="M1276 456 q14 -8 28 0 t28 0 t28 0" strokeWidth="0.8" opacity="0.75" />
          </g>
          <g fill="currentColor" opacity="0.28" fontFamily="monospace" fontSize="9.5" letterSpacing="2">
            <text x="82" y="114">KODAK · MEMORY BAY · ROLL 03</text>
            <text x="1396" y="114" textAnchor="end">DATE STAMP · 2026</text>
          </g>
        </svg>
      </div>
    );
  }

  if (pageTheme === 'bazaar') {
    return (
      <div className="atlas-layer atlas-map is-bazaar" aria-hidden="true">
        <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          {/* Playful sketchbook margin doodles (left & right outer edges only) */}
          <g stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.3">
            {/* Left top hand-drawn star + spiral */}
            <path d="M84 150 L90 166 L106 168 L93 178 L97 194 L84 185 L71 194 L75 178 L62 168 L78 166 Z" strokeWidth="1.2" />
            <path d="M52 248 C78 232, 92 264, 72 280 C54 294, 88 318, 110 304" strokeWidth="1.1" strokeDasharray="4 5" />
            <path d="M104 298 L112 304 L103 310" strokeWidth="1.2" />
            {/* Left bottom little floating balloon */}
            <ellipse cx="86" cy="686" rx="22" ry="27" strokeWidth="1.2" />
            <path d="M86 713 Q78 738 92 758 T82 792" strokeWidth="1" />
            <path d="M74 676 Q82 666 92 672" strokeWidth="0.9" />
            {/* Right top mini stamp + wavy ribbon */}
            <rect x="1308" y="138" width="94" height="58" rx="6" strokeWidth="1.1" strokeDasharray="4 3" transform="rotate(6 1355 167)" />
            <text x="1355" y="164" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9" fontFamily="monospace" transform="rotate(6 1355 167)">
              BAZAAR PASS
            </text>
            <text x="1355" y="179" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontFamily="monospace" transform="rotate(6 1355 167)">
              100% REAL
            </text>
            {/* Right middle quirky geometric triangles & squiggle */}
            <polygon points="1358,412 1380,448 1336,448" strokeWidth="1.1" />
            <circle cx="1376" cy="404" r="7" strokeWidth="1" />
            <path d="M1316 492 q10 -12 20 0 t20 0 t20 0" strokeWidth="1.1" />
            {/* Right bottom tiny hand-drawn arrow + doodle */}
            <path d="M1336 742 C1312 726, 1318 696, 1348 690" strokeWidth="1.1" />
            <path d="M1340 684 L1350 690 L1342 698" strokeWidth="1.1" />
            <circle cx="1374" cy="738" r="16" strokeWidth="1" strokeDasharray="3 4" />
          </g>
          <g fill="currentColor" opacity="0.32" fontFamily="monospace" fontSize="10">
            <text x="52" y="458">✦ 别太严肃</text>
            <text x="1394" y="644" textAnchor="end">← 奇怪但真实</text>
          </g>
        </svg>
      </div>
    );
  }

  // Default: 'home' (Nautical Atlas) & 'about' (Curator Study)
  return (
    <div className={`atlas-layer atlas-map is-${pageTheme}`} aria-hidden="true">
      <svg className="atlas-map-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {/* Sparse latitude / longitude hairlines & intersection crosshairs */}
        <g stroke="currentColor" fill="none" opacity="0.16">
          <line x1="112" y1="0" x2="112" y2="900" strokeWidth="0.65" strokeDasharray="3 9" />
          <line x1="1328" y1="0" x2="1328" y2="900" strokeWidth="0.65" strokeDasharray="3 9" />
          <line x1="0" y1="168" x2="1440" y2="168" strokeWidth="0.55" strokeDasharray="4 12" />
          <line x1="0" y1="736" x2="1440" y2="736" strokeWidth="0.55" strokeDasharray="4 12" />
          <path d="M104 168 H120 M112 160 V176 M1320 168 H1336 M1328 160 V176" strokeWidth="1" opacity="1.5" />
          <path d="M104 736 H120 M112 728 V744 M1320 736 H1336 M1328 728 V744" strokeWidth="1" opacity="1.5" />
        </g>

        {/* Organic clustered topographic contours in upper-left margin */}
        <g stroke="currentColor" fill="none" opacity="0.26">
          <path d="M-36 186 C42 164, 134 214, 162 288 C184 348, 122 412, 46 426 C12 432, -18 418, -40 404" strokeWidth="1.05" />
          <path d="M-24 222 C36 206, 106 244, 126 296 C142 338, 96 382, 42 392 C14 396, -8 386, -28 374" strokeWidth="0.85" />
          <path d="M-12 256 C28 246, 76 272, 90 306 C100 332, 68 356, 36 362" strokeWidth="0.7" strokeDasharray="4 4" />
        </g>

        {/* Clustered coastline + archipelago contours in bottom-right margin */}
        <g stroke="currentColor" fill="none" opacity="0.26">
          <path d="M1480 518 C1392 508, 1316 568, 1296 648 C1278 722, 1336 804, 1418 824 C1448 832, 1472 824, 1490 812" strokeWidth="1.05" />
          <path d="M1474 556 C1408 552, 1352 596, 1336 658 C1322 712, 1364 770, 1424 784" strokeWidth="0.85" />
          <path d="M1466 596 C1422 596, 1386 626, 1376 668 C1368 702, 1396 738, 1434 748" strokeWidth="0.7" strokeDasharray="4 4" />
          {/* Tiny outlying islet silhouette */}
          <ellipse cx="1264" cy="542" rx="22" ry="11" strokeWidth="0.8" transform="rotate(-16 1264 542)" />
          <ellipse cx="1264" cy="542" rx="12" ry="5.5" strokeWidth="0.6" transform="rotate(-16 1264 542)" />
        </g>

        {/* Delicate nautical compass rose in lower-left margin */}
        <g transform="translate(88, 692)" stroke="currentColor" fill="none" opacity="0.28">
          <circle r="34" strokeWidth="0.85" />
          <circle r="27" strokeWidth="0.55" strokeDasharray="2 4" />
          <polygon points="0,-30 5,-6 0,-11 -5,-6" fill="currentColor" opacity="0.55" />
          <polygon points="0,30 4,6 0,11 -4,6" strokeWidth="0.7" />
          <line x1="-30" y1="0" x2="30" y2="0" strokeWidth="0.75" />
          <text x="0" y="-39" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9" fontFamily="monospace" fontWeight="700">
            N
          </text>
        </g>

        {/* Dashed voyage arc in upper-right margin */}
        <g stroke="currentColor" fill="none" opacity="0.24">
          <path d="M1268 124 Q1338 192 1384 294" strokeWidth="1" strokeDasharray="5 6" />
          <circle cx="1268" cy="124" r="3" fill="currentColor" />
          <circle cx="1384" cy="294" r="3.5" strokeWidth="1" />
        </g>

        {/* Coordinate annotations */}
        <g fill="currentColor" opacity="0.28" fontFamily="monospace" fontSize="9.5" letterSpacing="1.8">
          <text x="124" y="158">37°30&apos;N · WEIHAI</text>
          <text x="1316" y="158" textAnchor="end">22°32&apos;N · SHENZHEN</text>
          <text x="124" y="756">LIVING ATLAS · {code || 'EX-00'}</text>
          <text x="1316" y="756" textAnchor="end">36°40&apos;N · JINAN</text>
        </g>
      </svg>
    </div>
  );
});
