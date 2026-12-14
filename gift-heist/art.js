// Gift Heist — Bespoke Holiday Editorial SVG Illustrations (zero external images)

var WRAP_STYLES = [
  { box: '#c92a2a', lid: '#de3b3b', ribbon: '#f4c14b', pattern: 'dots', patColor: '#9e1c1c' },
  { box: '#1b6e4e', lid: '#258761', ribbon: '#e23d3d', pattern: 'stripes', patColor: '#13533a' },
  { box: '#246394', lid: '#3079b0', ribbon: '#f4c14b', pattern: 'stars', patColor: '#19496e' },
  { box: '#d98a1c', lid: '#eba034', ribbon: '#c92a2a', pattern: 'diagonal', patColor: '#b56e0c' },
  { box: '#7b327d', lid: '#944296', ribbon: '#f6d26b', pattern: 'dots', patColor: '#5c215e' },
  { box: '#17757a', lid: '#219196', ribbon: '#f25444', pattern: 'stripes', patColor: '#10575b' }
];

function wrapPatternMarkup(style, uid) {
  if (style.pattern === 'dots') {
    return (
      '<circle cx="44" cy="90" r="6" fill="' + style.patColor + '" opacity="0.45"/>' +
      '<circle cx="156" cy="92" r="6" fill="' + style.patColor + '" opacity="0.45"/>' +
      '<circle cx="56" cy="142" r="6" fill="' + style.patColor + '" opacity="0.45"/>' +
      '<circle cx="144" cy="142" r="6" fill="' + style.patColor + '" opacity="0.45"/>' +
      '<circle cx="40" cy="122" r="4" fill="#ffffff" opacity="0.28"/>' +
      '<circle cx="160" cy="122" r="4" fill="#ffffff" opacity="0.28"/>'
    );
  }
  if (style.pattern === 'stripes') {
    return (
      '<rect x="34" y="68" width="12" height="94" fill="' + style.patColor + '" opacity="0.38"/>' +
      '<rect x="60" y="68" width="12" height="94" fill="' + style.patColor + '" opacity="0.38"/>' +
      '<rect x="128" y="68" width="12" height="94" fill="' + style.patColor + '" opacity="0.38"/>' +
      '<rect x="154" y="68" width="12" height="94" fill="' + style.patColor + '" opacity="0.38"/>'
    );
  }
  if (style.pattern === 'stars') {
    return (
      '<path d="M46 92l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffffff" opacity="0.26"/>' +
      '<path d="M154 92l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffffff" opacity="0.26"/>' +
      '<path d="M52 138l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#f4c14b" opacity="0.42"/>' +
      '<path d="M148 138l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#f4c14b" opacity="0.42"/>'
    );
  }
  return (
    '<path d="M35 98 L65 76 M35 134 L80 100 M122 154 L165 122 M134 98 L165 76" stroke="' + style.patColor + '" stroke-width="7" stroke-linecap="round" opacity="0.38"/>'
  );
}

export function giftBoxSvg(number, wrapVariant, sizeClass) {
  var style = WRAP_STYLES[(wrapVariant || 0) % WRAP_STYLES.length];
  var ink = '#16211c';
  return (
    '<svg class="gift-svg ' + (sizeClass || '') + '" viewBox="0 0 200 185" role="img" aria-label="Gift box ' + number + '">' +
      // Ground shadow
      '<ellipse cx="100" cy="172" rx="74" ry="8" fill="#091a13" opacity="0.28"/>' +
      // Bow loops
      '<path d="M98 44 C78 12, 42 18, 56 44 C64 54, 86 48, 98 44 Z" fill="' + style.ribbon + '" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M102 44 C122 12, 158 18, 144 44 C136 54, 114 48, 102 44 Z" fill="' + style.ribbon + '" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
      // Box body
      '<rect x="26" y="68" width="148" height="96" rx="12" fill="' + style.box + '" stroke="' + ink + '" stroke-width="5"/>' +
      wrapPatternMarkup(style, number) +
      // Vertical ribbon on body
      '<rect x="86" y="68" width="28" height="96" fill="' + style.ribbon + '" stroke="' + ink + '" stroke-width="4.5"/>' +
      // Lid
      '<rect x="18" y="42" width="164" height="32" rx="10" fill="' + style.lid + '" stroke="' + ink + '" stroke-width="5"/>' +
      // Ribbon on lid
      '<rect x="86" y="42" width="28" height="32" fill="' + style.ribbon + '" stroke="' + ink + '" stroke-width="4.5"/>' +
      // Bow center knot
      '<circle cx="100" cy="44" r="11" fill="' + style.ribbon + '" stroke="' + ink + '" stroke-width="4.5"/>' +
      // Gloss highlight on lid
      '<line x1="30" y1="51" x2="72" y2="51" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.35"/>' +
      // Wax-seal / brass medallion number badge
      '<circle cx="100" cy="117" r="28" fill="#fbf6ea" stroke="' + ink + '" stroke-width="5"/>' +
      '<circle cx="100" cy="117" r="22" fill="none" stroke="' + style.ribbon + '" stroke-width="2.5" stroke-dasharray="4 3"/>' +
      '<text x="100" y="128" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-size="34" font-weight="900" fill="' + ink + '">' + number + '</text>' +
    '</svg>'
  );
}

export function outcomeSvg(kind) {
  var ink = '#16211c';
  if (kind === 'jackpot') {
    return (
      '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="New Year Jackpot Star">' +
        '<circle cx="90" cy="90" r="78" fill="#fff3c4" stroke="' + ink + '" stroke-width="5"/>' +
        '<path d="M90 22 L107 64 L152 67 L117 97 L128 142 L90 117 L52 142 L63 97 L28 67 L73 64 Z" fill="#f4b933" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M90 42 L99 68 L126 70 L105 88 L112 114 L90 99 L68 114 L75 88 L54 70 L81 68 Z" fill="#ffe07d"/>' +
        '<circle cx="34" cy="36" r="7" fill="#c92a2a" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="146" cy="36" r="7" fill="#1b6e4e" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="148" cy="144" r="6" fill="#246394" stroke="' + ink + '" stroke-width="3"/>' +
      '</svg>'
    );
  }
  if (kind === 'coal') {
    return (
      '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="Grinch Coal">' +
        '<circle cx="90" cy="90" r="78" fill="#e6e9ec" stroke="' + ink + '" stroke-width="5"/>' +
        '<path d="M44 114 L38 78 L66 48 L114 44 L144 74 L138 118 L108 140 L62 136 Z" fill="#3a4247" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M66 48 L88 76 L114 44 M88 76 L108 140 M88 76 L44 114" stroke="#16211c" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
        '<polygon points="68,52 86,74 44,78" fill="#576268" opacity="0.55"/>' +
        '<circle cx="72" cy="98" r="7" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="108" cy="96" r="7" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="74" cy="98" r="3" fill="' + ink + '"/>' +
        '<circle cx="106" cy="96" r="3" fill="' + ink + '"/>' +
        '<path d="M60 84 L82 90 M120 82 L98 88" stroke="' + ink + '" stroke-width="4.5" stroke-linecap="round"/>' +
        '<path d="M74 118 Q90 110 106 118" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>' +
      '</svg>'
    );
  }
  if (kind === 'steal') {
    return (
      '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="Grinch Heist Steal">' +
        '<circle cx="90" cy="90" r="78" fill="#e1f5e8" stroke="' + ink + '" stroke-width="5"/>' +
        // Sack of gifts
        '<path d="M52 146 C36 122, 44 74, 70 64 L62 42 L90 52 L118 42 L110 64 C136 74, 144 122, 128 146 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<rect x="66" y="58" width="48" height="12" rx="5" fill="#f4b933" stroke="' + ink + '" stroke-width="4"/>' +
        // Bandit mask
        '<path d="M46 98 Q90 80 134 98 Q128 122 90 112 Q52 122 46 98 Z" fill="#16211c"/>' +
        '<ellipse cx="72" cy="100" rx="10" ry="6" fill="#f4e842"/>' +
        '<ellipse cx="108" cy="100" rx="10" ry="6" fill="#f4e842"/>' +
        '<circle cx="74" cy="100" r="3" fill="#16211c"/>' +
        '<circle cx="106" cy="100" r="3" fill="#16211c"/>' +
      '</svg>'
    );
  }
  if (kind === 'swap') {
    return (
      '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="White Elephant Score Swap">' +
        '<circle cx="90" cy="90" r="78" fill="#e4f1fb" stroke="' + ink + '" stroke-width="5"/>' +
        '<path d="M42 74 C52 44, 118 36, 134 66" fill="none" stroke="#246394" stroke-width="14" stroke-linecap="round"/>' +
        '<polygon points="148,76 116,74 134,46" fill="#246394" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M138 106 C128 136, 62 144, 46 114" fill="none" stroke="#c92a2a" stroke-width="14" stroke-linecap="round"/>' +
        '<polygon points="32,104 64,106 46,134" fill="#c92a2a" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="90" cy="90" r="18" fill="#f4b933" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<text x="90" y="98" text-anchor="middle" font-family="Georgia, serif" font-size="24" font-weight="900" fill="' + ink + '">⇄</text>' +
      '</svg>'
    );
  }
  if (kind === 'share') {
    return (
      '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="Secret Santa Share">' +
        '<circle cx="90" cy="90" r="78" fill="#fdebe8" stroke="' + ink + '" stroke-width="5"/>' +
        '<rect x="36" y="64" width="108" height="72" rx="10" fill="#fbf6ea" stroke="' + ink + '" stroke-width="5"/>' +
        '<path d="M38 68 L90 108 L142 68" fill="none" stroke="' + ink + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<circle cx="90" cy="102" r="16" fill="#c92a2a" stroke="' + ink + '" stroke-width="4"/>' +
        '<path d="M90 93 L93 99 L100 100 L95 104 L96 111 L90 107 L84 111 L85 104 L80 100 L87 99 Z" fill="#f4c14b"/>' +
      '</svg>'
    );
  }
  // Classic points gift
  return (
    '<svg class="outcome-svg" viewBox="0 0 180 180" role="img" aria-label="Holiday Points Gift">' +
      '<circle cx="90" cy="90" r="78" fill="#e7f6ee" stroke="' + ink + '" stroke-width="5"/>' +
      '<circle cx="90" cy="98" r="46" fill="#c92a2a" stroke="' + ink + '" stroke-width="5"/>' +
      '<path d="M52 84 Q90 104 128 84 M52 112 Q90 132 128 112" fill="none" stroke="#f4c14b" stroke-width="6"/>' +
      '<rect x="78" y="38" width="24" height="16" rx="4" fill="#f4c14b" stroke="' + ink + '" stroke-width="4"/>' +
      '<circle cx="90" cy="30" r="10" fill="none" stroke="' + ink + '" stroke-width="4.5"/>' +
      '<circle cx="70" cy="76" r="6" fill="#ffffff" opacity="0.45"/>' +
    '</svg>'
  );
}

export function sceneSvg(sceneName) {
  var ink = '#16211c';
  var bg = '#e7f2ed';
  var inner = '';

  switch (sceneName) {
    case 'snowman':
      bg = '#dff1fa';
      inner =
        '<rect x="0" y="138" width="240" height="42" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="120" cy="126" r="34" fill="#ffffff" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<circle cx="120" cy="76" r="24" fill="#ffffff" stroke="' + ink + '" stroke-width="4.5"/>' +
        // Red scarf
        '<rect x="96" y="92" width="48" height="13" rx="6" fill="#c92a2a" stroke="' + ink + '" stroke-width="4"/>' +
        '<path d="M128 102 L144 128 L130 132 L118 104 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        // Top hat
        '<rect x="96" y="48" width="48" height="8" rx="3" fill="#1e2a25" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<rect x="104" y="24" width="32" height="26" rx="4" fill="#1e2a25" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<rect x="104" y="40" width="32" height="7" fill="#c92a2a"/>' +
        // Face & carrot
        '<circle cx="112" cy="72" r="3.5" fill="' + ink + '"/>' +
        '<circle cx="128" cy="72" r="3.5" fill="' + ink + '"/>' +
        '<polygon points="120,76 146,81 120,84" fill="#f07c26" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
        // Stick arms
        '<path d="M88 118 L54 96 M152 118 L186 96" stroke="#6b4423" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="42" cy="40" r="4" fill="#ffffff"/><circle cx="198" cy="54" r="5" fill="#ffffff"/><circle cx="176" cy="28" r="3.5" fill="#ffffff"/>';
      break;

    case 'santa':
      bg = '#fdebe8';
      inner =
        '<circle cx="120" cy="100" r="46" fill="#ffd9b3" stroke="' + ink + '" stroke-width="4.5"/>' +
        // Hat
        '<path d="M72 86 C76 34, 152 24, 174 62 L166 78 C142 68, 92 78, 72 86 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<circle cx="176" cy="68" r="12" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/>' +
        '<rect x="68" y="74" width="104" height="18" rx="9" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/>' +
        // Beard
        '<path d="M74 106 C70 156, 170 156, 166 106 C152 116, 138 110, 120 112 C102 110, 88 116, 74 106 Z" fill="#ffffff" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        // Eyes & cheeks
        '<circle cx="104" cy="100" r="4" fill="' + ink + '"/><circle cx="136" cy="100" r="4" fill="' + ink + '"/>' +
        '<circle cx="92" cy="109" r="7" fill="#f28b82" opacity="0.65"/><circle cx="148" cy="109" r="7" fill="#f28b82" opacity="0.65"/>' +
        '<circle cx="120" cy="109" r="6" fill="#e05252" stroke="' + ink + '" stroke-width="3"/>';
      break;

    case 'tree':
      bg = '#e5f2ea';
      inner =
        '<rect x="108" y="136" width="24" height="28" rx="4" fill="#7c4d2b" stroke="' + ink + '" stroke-width="4"/>' +
        '<polygon points="120,30 62,142 178,142" fill="#1b6e4e" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<polygon points="120,26 76,104 164,104" fill="#258761" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<polygon points="120,22 92,70 148,70" fill="#2fa174" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        // Star
        '<path d="M120 8 L125 20 L138 21 L128 29 L131 41 L120 34 L109 41 L112 29 L102 21 L115 20 Z" fill="#f4c14b" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        // Ornaments
        '<circle cx="104" cy="84" r="7" fill="#c92a2a" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="138" cy="92" r="7" fill="#f4c14b" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="94" cy="124" r="7" fill="#246394" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="124" cy="118" r="7" fill="#c92a2a" stroke="' + ink + '" stroke-width="3"/>' +
        '<circle cx="148" cy="128" r="7" fill="#f4c14b" stroke="' + ink + '" stroke-width="3"/>';
      break;

    case 'gifts':
      bg = '#fdf3dc';
      inner =
        '<rect x="34" y="88" width="76" height="66" rx="8" fill="#c92a2a" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<rect x="64" y="88" width="16" height="66" fill="#f4c14b" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<rect x="28" y="72" width="88" height="20" rx="6" fill="#de3b3b" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<rect x="118" y="66" width="88" height="88" rx="8" fill="#1b6e4e" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<rect x="154" y="66" width="16" height="88" fill="#e23d3d" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<rect x="112" y="50" width="100" height="22" rx="6" fill="#258761" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<circle cx="72" cy="64" r="10" fill="#f4c14b" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<circle cx="162" cy="42" r="11" fill="#e23d3d" stroke="' + ink + '" stroke-width="3.5"/>';
      break;

    case 'reindeer':
      bg = '#e3f1fc';
      inner =
        // Antlers
        '<path d="M98 60 L78 24 M86 38 L70 36 M90 46 L104 34" stroke="#6b4423" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M142 60 L162 24 M154 38 L170 36 M150 46 L136 34" stroke="#6b4423" stroke-width="6" stroke-linecap="round"/>' +
        // Ears
        '<ellipse cx="78" cy="78" rx="18" ry="10" transform="rotate(-24 78 78)" fill="#a86d3b" stroke="' + ink + '" stroke-width="4"/>' +
        '<ellipse cx="162" cy="78" rx="18" ry="10" transform="rotate(24 162 78)" fill="#a86d3b" stroke="' + ink + '" stroke-width="4"/>' +
        // Head
        '<ellipse cx="120" cy="102" rx="44" ry="48" fill="#a86d3b" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<ellipse cx="120" cy="120" rx="30" ry="22" fill="#e3bc94" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<circle cx="104" cy="92" r="5" fill="' + ink + '"/><circle cx="136" cy="92" r="5" fill="' + ink + '"/>' +
        // Shiny red nose
        '<circle cx="120" cy="114" r="12" fill="#d62828" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="116" cy="110" r="3.5" fill="#ffffff" opacity="0.7"/>';
      break;

    case 'cocoa':
      bg = '#f9eee2';
      inner =
        // Steam
        '<path d="M92 52 Q84 36 96 24 M118 48 Q110 32 122 18 M142 52 Q134 36 146 24" fill="none" stroke="#96a39c" stroke-width="4.5" stroke-linecap="round"/>' +
        // Handle
        '<path d="M164 84 C192 84, 192 134, 164 134" fill="none" stroke="#c92a2a" stroke-width="12" stroke-linecap="round"/>' +
        '<path d="M164 84 C192 84, 192 134, 164 134" fill="none" stroke="' + ink + '" stroke-width="4.5"/>' +
        // Mug
        '<rect x="66" y="66" width="100" height="86" rx="14" fill="#c92a2a" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<ellipse cx="116" cy="70" rx="48" ry="12" fill="#5c3317" stroke="' + ink + '" stroke-width="4"/>' +
        // Marshmallows
        '<rect x="86" y="60" width="18" height="14" rx="4" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        '<rect x="108" y="62" width="18" height="14" rx="4" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        '<rect x="130" y="60" width="16" height="14" rx="4" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        // Snowflake on mug
        '<path d="M116 98 V130 M102 106 L130 122 M130 106 L102 122" stroke="#f4c14b" stroke-width="4" stroke-linecap="round"/>';
      break;

    case 'fireplace':
      bg = '#f8e9d8';
      inner =
        '<rect x="38" y="42" width="164" height="122" rx="8" fill="#b34a39" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<rect x="28" y="32" width="184" height="20" rx="6" fill="#6b4423" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<path d="M74 164 V104 C74 78, 166 78, 166 104 V164 Z" fill="#1e2422" stroke="' + ink + '" stroke-width="4.5"/>' +
        // Fire
        '<path d="M120 98 C138 118, 144 146, 120 156 C96 146, 102 118, 120 98 Z" fill="#f07c26" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<path d="M120 118 C130 130, 132 146, 120 152 C108 146, 110 130, 120 118 Z" fill="#f7d154"/>' +
        // Stockings
        '<path d="M50 52 H66 V80 L76 88 C80 94, 72 104, 64 100 L50 88 Z" fill="#1b6e4e" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M174 52 H190 V80 L200 88 C204 94, 196 104, 188 100 L174 88 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>';
      break;

    case 'cabin':
      bg = '#d9ecf7';
      inner =
        '<rect x="0" y="138" width="240" height="42" fill="#ffffff" stroke="' + ink + '" stroke-width="4"/>' +
        // Chimney + smoke
        '<rect x="150" y="34" width="22" height="42" fill="#b34a39" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="164" cy="22" r="8" fill="#ffffff" stroke="' + ink + '" stroke-width="3"/>' +
        // Cabin walls
        '<rect x="54" y="84" width="132" height="62" fill="#9c6236" stroke="' + ink + '" stroke-width="4.5"/>' +
        // Snow roof
        '<polygon points="36,88 120,34 204,88" fill="#ffffff" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        // Warm window & door
        '<rect x="74" y="102" width="32" height="28" rx="4" fill="#ffd966" stroke="' + ink + '" stroke-width="4"/>' +
        '<line x1="90" y1="102" x2="90" y2="130" stroke="' + ink + '" stroke-width="3"/><line x1="74" y1="116" x2="106" y2="116" stroke="' + ink + '" stroke-width="3"/>' +
        '<rect x="128" y="100" width="34" height="46" rx="4" fill="#c92a2a" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="154" cy="124" r="3.5" fill="#f4c14b"/>';
      break;

    case 'fireworks':
      bg = '#15283d';
      inner =
        '<g stroke-width="4.5" stroke-linecap="round">' +
          '<path d="M84 74 L84 36 M84 74 L112 46 M84 74 L122 74 M84 74 L112 102 M84 74 L84 112 M84 74 L56 102 M84 74 L46 74 M84 74 L56 46" stroke="#f4c14b"/>' +
          '<path d="M162 96 L162 68 M162 96 L184 74 M162 96 L190 96 M162 96 L184 118 M162 96 L162 124 M162 96 L140 118 M162 96 L134 96 M162 96 L140 74" stroke="#ff6b6b"/>' +
        '</g>' +
        '<circle cx="84" cy="74" r="9" fill="#ffffff"/>' +
        '<circle cx="162" cy="96" r="7" fill="#fff3c4"/>' +
        '<circle cx="144" cy="36" r="4" fill="#70d6ff"/><circle cx="42" cy="124" r="4" fill="#f4c14b"/>' +
        '<path d="M18 158 H222" stroke="#f4c14b" stroke-width="4" stroke-dasharray="10 8"/>';
      break;

    case 'clock':
      bg = '#fdf2d6';
      inner =
        '<circle cx="120" cy="94" r="56" fill="#fbf6ea" stroke="' + ink + '" stroke-width="5"/>' +
        '<circle cx="120" cy="94" r="46" fill="none" stroke="#c98816" stroke-width="3" stroke-dasharray="4 6"/>' +
        '<text x="120" y="64" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="900" fill="' + ink + '">12</text>' +
        '<text x="156" y="100" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="900" fill="' + ink + '">3</text>' +
        '<text x="120" y="136" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="900" fill="' + ink + '">6</text>' +
        '<text x="84" y="100" text-anchor="middle" font-family="Georgia, serif" font-size="16" font-weight="900" fill="' + ink + '">9</text>' +
        // Hands pointing to midnight
        '<line x1="120" y1="94" x2="120" y2="54" stroke="#c92a2a" stroke-width="6" stroke-linecap="round"/>' +
        '<line x1="120" y1="94" x2="128" y2="62" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="120" cy="94" r="7" fill="#f4c14b" stroke="' + ink + '" stroke-width="3.5"/>' +
        // Bells on top
        '<path d="M62 46 A22 22 0 0 1 94 34" fill="#f4c14b" stroke="' + ink + '" stroke-width="4"/>' +
        '<path d="M178 46 A22 22 0 0 0 146 34" fill="#f4c14b" stroke="' + ink + '" stroke-width="4"/>';
      break;

    case 'bells':
      bg = '#fdece8';
      inner =
        '<g transform="rotate(-18 96 96)">' +
          '<path d="M70 116 C70 64, 118 64, 118 116 L128 130 H60 Z" fill="#f4c14b" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<circle cx="94" cy="136" r="9" fill="#c98816" stroke="' + ink + '" stroke-width="4"/>' +
        '</g>' +
        '<g transform="rotate(18 144 96)">' +
          '<path d="M122 116 C122 64, 170 64, 170 116 L180 130 H112 Z" fill="#f4c14b" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
          '<circle cx="146" cy="136" r="9" fill="#c98816" stroke="' + ink + '" stroke-width="4"/>' +
        '</g>' +
        '<circle cx="120" cy="60" r="14" fill="#c92a2a" stroke="' + ink + '" stroke-width="4"/>' +
        '<path d="M90 54 C76 34, 108 32, 114 54 Z M150 54 C164 34, 132 32, 126 54 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="4"/>';
      break;

    case 'gingerbread':
      bg = '#f8eadc';
      inner =
        '<circle cx="120" cy="54" r="24" fill="#b86b35" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<path d="M74 86 H166 C174 86, 174 104, 162 104 H142 L152 152 C154 162, 134 166, 130 154 L120 128 L110 154 C106 166, 86 162, 88 152 L98 104 H78 C66 104, 66 86, 74 86 Z" fill="#b86b35" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<circle cx="111" cy="50" r="3.5" fill="#ffffff"/><circle cx="129" cy="50" r="3.5" fill="#ffffff"/>' +
        '<path d="M108 62 Q120 72 132 62" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="120" cy="98" r="6" fill="#c92a2a" stroke="' + ink + '" stroke-width="2.5"/>' +
        '<circle cx="120" cy="116" r="6" fill="#1b6e4e" stroke="' + ink + '" stroke-width="2.5"/>';
      break;

    case 'skaters':
      bg = '#dceff9';
      inner =
        '<ellipse cx="120" cy="146" rx="88" ry="18" fill="#a8d8f0" stroke="' + ink + '" stroke-width="4"/>' +
        // Ice skate boot
        '<path d="M84 48 H122 V98 L164 114 C174 118, 174 134, 160 134 H84 Z" fill="#fbf6ea" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M84 48 H122 V62 H84 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="3.5"/>' +
        // Blade
        '<path d="M76 148 H172 C182 148, 186 140, 180 134" fill="none" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="98" y1="134" x2="98" y2="148" stroke="' + ink + '" stroke-width="5"/>' +
        '<line x1="150" y1="134" x2="150" y2="148" stroke="' + ink + '" stroke-width="5"/>' +
        // Laces
        '<path d="M122 72 L134 76 M122 84 L136 88" stroke="#c92a2a" stroke-width="4" stroke-linecap="round"/>';
      break;

    case 'snowglobe':
      bg = '#e4f0fa';
      inner =
        '<circle cx="120" cy="84" r="56" fill="#cbe7f7" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<path d="M72 114 Q120 100 168 114 A56 56 0 0 1 72 114 Z" fill="#ffffff"/>' +
        '<polygon points="120,46 94,108 146,108" fill="#1b6e4e" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="90" cy="64" r="4" fill="#ffffff"/><circle cx="148" cy="58" r="4.5" fill="#ffffff"/><circle cx="152" cy="86" r="3.5" fill="#ffffff"/>' +
        // Base
        '<path d="M78 134 H162 L172 160 H68 Z" fill="#8b2626" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<rect x="96" y="142" width="48" height="10" rx="4" fill="#f4c14b" stroke="' + ink + '" stroke-width="3"/>';
      break;

    case 'travel':
      bg = '#e2eff8';
      inner =
        // Suitcase
        '<rect x="92" y="42" width="56" height="22" rx="8" fill="none" stroke="' + ink + '" stroke-width="5"/>' +
        '<rect x="52" y="60" width="136" height="94" rx="14" fill="#246394" stroke="' + ink + '" stroke-width="4.5"/>' +
        '<rect x="78" y="60" width="16" height="94" fill="#d98a1c" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<rect x="146" y="60" width="16" height="94" fill="#d98a1c" stroke="' + ink + '" stroke-width="3.5"/>' +
        // Travel stickers
        '<circle cx="120" cy="108" r="18" fill="#f4c14b" stroke="' + ink + '" stroke-width="3.5"/>' +
        '<path d="M110 108 L132 102 L122 118 L119 111 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="2.5"/>';
      break;

    case 'mountains':
      bg = '#d7ebf7';
      inner =
        '<circle cx="182" cy="44" r="16" fill="#f4c14b" stroke="' + ink + '" stroke-width="4"/>' +
        '<polygon points="24,154 92,48 160,154" fill="#3a6b8a" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<polygon points="92,48 70,84 86,78 96,90 112,78" fill="#ffffff" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<polygon points="100,154 156,68 216,154" fill="#24506b" stroke="' + ink + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<polygon points="156,68 138,96 154,90 164,102 176,94" fill="#ffffff" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>';
      break;

    case 'grapes':
      bg = '#efe6f7';
      inner =
        '<path d="M120 34 C132 20, 152 24, 156 38 C142 42, 130 42, 120 34 Z" fill="#2c8c67" stroke="' + ink + '" stroke-width="4"/>' +
        '<line x1="120" y1="26" x2="120" y2="52" stroke="#5c3317" stroke-width="5" stroke-linecap="round"/>' +
        // 12 grapes cluster!
        '<circle cx="94" cy="64" r="15" fill="#76b852" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="120" cy="64" r="15" fill="#88c963" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="146" cy="64" r="15" fill="#76b852" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="102" cy="90" r="15" fill="#88c963" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="128" cy="90" r="15" fill="#76b852" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="110" cy="116" r="15" fill="#76b852" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="134" cy="116" r="15" fill="#88c963" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="120" cy="142" r="15" fill="#88c963" stroke="' + ink + '" stroke-width="4"/>' +
        '<rect x="158" y="114" width="58" height="36" rx="10" fill="#f4c14b" stroke="' + ink + '" stroke-width="4"/>' +
        '<text x="187" y="139" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="900" fill="' + ink + '">12</text>';
      break;

    case 'family':
    default:
      bg = '#fdeee6';
      inner =
        // Warm cozy holiday wreath + stars
        '<circle cx="120" cy="92" r="52" fill="none" stroke="#1b6e4e" stroke-width="26"/>' +
        '<circle cx="120" cy="92" r="65" fill="none" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="120" cy="92" r="39" fill="none" stroke="' + ink + '" stroke-width="4"/>' +
        '<circle cx="84" cy="68" r="6" fill="#c92a2a"/><circle cx="156" cy="68" r="6" fill="#c92a2a"/>' +
        '<circle cx="76" cy="108" r="6" fill="#f4c14b"/><circle cx="164" cy="108" r="6" fill="#f4c14b"/>' +
        '<circle cx="120" cy="144" r="6" fill="#c92a2a"/>' +
        '<path d="M120 34 L100 18 L106 42 Z M120 34 L140 18 L134 42 Z" fill="#c92a2a" stroke="' + ink + '" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="36" r="9" fill="#c92a2a" stroke="' + ink + '" stroke-width="3.5"/>';
      break;
  }

  return (
    '<svg class="scene-svg" viewBox="0 0 240 180" role="img" aria-label="Holiday illustration">' +
      '<rect x="3" y="3" width="234" height="174" rx="16" fill="' + bg + '" stroke="' + ink + '" stroke-width="5"/>' +
      inner +
    '</svg>'
  );
}
