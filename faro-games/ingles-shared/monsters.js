// Simple, drawable monsters. Every visible feature produces exactly one sentence in describe().
const INK = '#1d2433';
const COLORS = { green:'#74c965', blue:'#5b9ee8', pink:'#f59bc2', purple:'#a07ad6', yellow:'#f7d13d', orange:'#f39234', red:'#ec5a4f', grey:'#a9b1bb' };
const EYE = { brown:'#6b4423', green:'#2f9a46', blue:'#2b67c9', red:'#d23b2e', yellow:'#e5b300' };

export const MONSTERS = [
  { id:'zib',     name:'Zib',     color:'green',  shape:'round',  eyes:3, horns:2, arms:2, legs:2, mouth:'smile', tail:true },
  { id:'blu',     name:'Blu',     color:'blue',   shape:'tall',   eyes:1, arms:4, legs:2, hair:'orange', mouth:'teeth' },
  { id:'pinky',   name:'Pinky',   color:'pink',   shape:'square', eyes:2, eyeColor:'green', ears:true, wings:true, legs:3, spots:true, nose:true, mouth:'smile' },
  { id:'vlad',    name:'Vlad',    color:'purple', shape:'round',  eyes:5, hat:'christmas', mouth:'fangs', tail:true, legs:4, arms:2 },
  { id:'sunny',   name:'Sunny',   color:'yellow', shape:'tall',   eyes:2, eyeColor:'blue', glasses:true, horns:3, wings:true, legs:1, arms:2, mouth:'smile' },
  { id:'rocko',   name:'Rocko',   color:'orange', shape:'square', eyes:2, moustache:true, hat:'crown', arms:2, legs:2, mouth:'teeth' },
  { id:'bubbles', name:'Bubbles', color:'blue',   shape:'round',  eyes:4, antennae:true, mouth:'tongue', legs:2, spots:true },
  { id:'fang',    name:'Fang',    color:'red',    shape:'tall',   eyes:2, eyeColor:'yellow', horns:2, mouth:'fangs', tail:true, arms:2, legs:2 },
  { id:'mint',    name:'Mint',    color:'green',  shape:'square', eyes:1, eyeColor:'blue', antennae:true, wings:true, legs:4, mouth:'smile' },
  { id:'bob',     name:'Bob',     color:'grey',   shape:'round',  eyes:2, ears:true, nose:true, arms:2, legs:2, mouth:'teeth', hat:'christmas' },
  { id:'daisy',   name:'Daisy',   color:'pink',   shape:'tall',   eyes:2, glasses:true, hat:'crown', mouth:'tongue', arms:2, legs:2, tail:true },
  { id:'zap',     name:'Zap',     color:'yellow', shape:'round',  eyes:4, eyeColor:'red', horns:1, wings:true, legs:3, spots:true, mouth:'fangs' },
];

const NUM = ['zero','one','two','three','four','five','six'];
const count = (n, one, many) => `${NUM[n]} ${n === 1 ? one : many}`;

export function describe(p) {
  const out = [`It's ${p.color}.`, `It's ${p.shape}.`];
  const eyeColor = p.eyeColor ? ` ${p.eyeColor}` : '';
  out.push(p.eyes === 1 ? `It's got one big${eyeColor} eye.` : `It's got ${NUM[p.eyes]}${eyeColor} eyes.`);
  if (p.glasses) out.push("It's got glasses.");
  if (p.horns) out.push(`It's got ${count(p.horns, 'horn', 'horns')}.`);
  if (p.antennae) out.push("It's got two antennae.");
  if (p.hair) out.push(`It's got ${p.hair}, spiky hair.`);
  if (p.ears) out.push("It's got big ears.");
  if (p.hat === 'christmas') out.push("It's got a Christmas hat.");
  if (p.hat === 'crown') out.push("It's got a crown.");
  if (p.nose) out.push("It's got a big red nose.");
  if (p.moustache) out.push("It's got a moustache.");
  if (p.mouth === 'teeth') out.push("It's got a big mouth with lots of teeth.");
  if (p.mouth === 'fangs') out.push("It's got two fangs.");
  if (p.mouth === 'tongue') out.push("Its tongue is out.");
  if (p.arms) out.push(`It's got ${count(p.arms, 'arm', 'arms')}.`);
  else out.push("It hasn't got any arms.");
  out.push(`It's got ${count(p.legs, 'leg', 'legs')}.`);
  if (p.wings) out.push("It's got wings.");
  if (p.tail) out.push("It's got a tail.");
  if (p.spots) out.push("It's got spots.");
  return out;
}

export function monsterSVG(p, { label = p.name, viewBox = '-50 -60 500 480' } = {}) {
  const S = { round:{w:110,top:110,bot:330}, tall:{w:78,top:80,bot:350}, square:{w:105,top:115,bot:325} }[p.shape];
  const cx = 200, cy = (S.top + S.bot) / 2, h = S.bot - S.top, c = COLORS[p.color] || p.color;
  const st = (w = 6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const mirror = s => `<g>${s}</g><g transform="matrix(-1 0 0 1 400 0)">${s}</g>`;
  let back = '', front = '';

  if (p.wings) {
    const wy = p.ears ? cy - 5 : cy - 75;
    back += mirror(`<path d="M${cx-S.w+20} ${wy} C ${cx-S.w-70} ${wy-110}, ${cx-S.w-130} ${wy+10}, ${cx-S.w+20} ${wy+50} Z" fill="#dbeeff" ${st()}/><path d="M${cx-S.w} ${wy+5} L ${cx-S.w-45} ${wy-30} M${cx-S.w} ${wy+25} L ${cx-S.w-60} ${wy+5}" fill="none" ${st(3.5)}/>`);
  }
  if (p.tail) {
    const x = cx + S.w - 20, y = S.bot - 40;
    const d = `M${x} ${y} C ${x+60} ${y+25}, ${x+95} ${y-10}, ${x+75} ${y-55}`;
    back += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="28" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/><path d="M${x+58} ${y-58} L ${x+90} ${y-84} L ${x+92} ${y-48} Z" fill="${c}" ${st()}/>`;
  }
  if (p.ears) back += mirror(`<ellipse cx="${cx-S.w+5}" cy="${S.top+h*.22}" rx="34" ry="52" fill="${c}" ${st()}/><ellipse cx="${cx-S.w+2}" cy="${S.top+h*.22}" rx="16" ry="30" fill="#f6b6c8"/>`);
  if (p.horns) for (let i = 0; i < p.horns; i++) {
    const x = p.horns === 1 ? cx : cx - S.w*.5 + i * (S.w / (p.horns - 1));
    back += `<path d="M${x-17} ${S.top+30} L ${x} ${S.top-48} L ${x+17} ${S.top+30} Z" fill="#f4e4b4" ${st()}/>`;
  }
  if (p.antennae) back += mirror(`<path d="M${cx-30} ${S.top+20} L ${cx-55} ${S.top-55}" fill="none" ${st()}/><circle cx="${cx-57}" cy="${S.top-62}" r="14" fill="#ffd23f" ${st()}/>`);
  for (let i = 0; i < (p.legs || 0); i++) {
    const x = p.legs === 1 ? cx : cx - S.w*.6 + i * (S.w*1.2 / (p.legs - 1));
    back += `<rect x="${x-13}" y="${S.bot-60}" width="26" height="110" rx="10" fill="${c}" ${st()}/><ellipse cx="${x+6}" cy="${S.bot+50}" rx="26" ry="12" fill="${c}" ${st()}/>`;
  }
  for (let i = 0; i < (p.arms || 0); i++) {
    const left = i % 2 === 0, k = Math.floor(i / 2), y = cy - 15 + k * 60 + (p.wings ? 55 : 0);
    const sx = cx - S.w*.75, ex = cx - S.w - 65, ey = y - 45 + k*10;
    const a = `<path d="M${sx} ${y} Q ${cx-S.w-30} ${y+10} ${ex} ${ey}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M${sx} ${y} Q ${cx-S.w-30} ${y+10} ${ex} ${ey}" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="15" fill="${c}" ${st()}/>`;
    back += left ? a : `<g transform="matrix(-1 0 0 1 400 0)">${a}</g>`;
  }
  const body = p.shape === 'square'
    ? `<rect x="${cx-S.w}" y="${S.top}" width="${S.w*2}" height="${h}" rx="44" fill="${c}" ${st()}/>`
    : `<ellipse cx="${cx}" cy="${cy}" rx="${S.w}" ry="${h/2}" fill="${c}" ${st()}/>`;
  if (p.spots) [[-.5,.3],[.45,.22],[-.1,.62],[.5,.58],[-.6,-.05]].forEach(([dx,dy]) => {
    front += `<circle cx="${cx+dx*S.w}" cy="${cy+dy*h/2}" r="${S.w*.13}" fill="rgba(0,0,0,.17)"/>`;
  });
  if (p.hair) {
    const pts = []; const x0 = cx - 55, n = 7;
    for (let i = 0; i <= n*2; i++) pts.push(`${x0 + i*110/(n*2)},${i%2 ? S.top-38 : S.top+22}`);
    front += `<polygon points="${pts.join(' ')}" fill="${COLORS[p.hair] || p.hair}" ${st()}/>`;
  }
  const hatShift = p.hat ? 34 : 0;
  const eyeY = S.top + h*.3 + hatShift, n = p.eyes, r = n === 1 ? 42 : n <= 3 ? 26 : 21;
  let pos = [];
  if (n <= 3) for (let i = 0; i < n; i++) pos.push([cx + (i - (n-1)/2) * r*2.35, eyeY]);
  else if (n === 4) pos = [[cx-r*1.2,eyeY-r*1.1],[cx+r*1.2,eyeY-r*1.1],[cx-r*1.2,eyeY+r*1.2],[cx+r*1.2,eyeY+r*1.2]];
  else pos = [[cx-r*1.2,eyeY-r*1.2],[cx+r*1.2,eyeY-r*1.2],[cx-r*2.3,eyeY+r*1.1],[cx,eyeY+r*1.1],[cx+r*2.3,eyeY+r*1.1]];
  pos.forEach(([x,y]) => {
    front += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${st()}/><circle cx="${x}" cy="${y+r*.12}" r="${r*.52}" fill="${EYE[p.eyeColor] || EYE.brown}"/><circle cx="${x}" cy="${y+r*.12}" r="${r*.24}" fill="#111"/><circle cx="${x-r*.18}" cy="${y-r*.08}" r="${r*.11}" fill="#fff"/>`;
  });
  if (p.glasses && n === 2) {
    const [a,b] = pos;
    front += `<circle cx="${a[0]}" cy="${a[1]}" r="${r+9}" fill="none" stroke="${INK}" stroke-width="7"/><circle cx="${b[0]}" cy="${b[1]}" r="${r+9}" fill="none" stroke="${INK}" stroke-width="7"/><path d="M${a[0]+r+9} ${a[1]} L ${b[0]-r-9} ${b[1]}" stroke="${INK}" stroke-width="7"/>`;
  }
  let lowest = Math.max(...pos.map(q => q[1])) + r;
  if (p.nose) { front += `<circle cx="${cx}" cy="${lowest+22}" r="20" fill="#e0412f" ${st()}/>`; lowest += 42; }
  if (p.moustache) { front += `<path d="M${cx} ${lowest+14} C ${cx-20} ${lowest-4}, ${cx-55} ${lowest+4}, ${cx-62} ${lowest+26} C ${cx-40} ${lowest+20}, ${cx-15} ${lowest+30}, ${cx} ${lowest+20} C ${cx+15} ${lowest+30}, ${cx+40} ${lowest+20}, ${cx+62} ${lowest+26} C ${cx+55} ${lowest+4}, ${cx+20} ${lowest-4}, ${cx} ${lowest+14} Z" fill="#5a3a22" ${st(4)}/>`; lowest += 26; }
  const m = Math.min(S.bot - 60, Math.max(S.top + h*.66, lowest + 35));
  if (p.mouth === 'smile') front += `<path d="M${cx-48} ${m} Q ${cx} ${m+40} ${cx+48} ${m}" fill="none" ${st(7)}/>`;
  if (p.mouth === 'teeth') {
    front += `<path d="M${cx-55} ${m} Q ${cx} ${m+70} ${cx+55} ${m} Z" fill="#5a1e22" ${st()}/>`;
    for (let i = 0; i < 5; i++) { const x = cx - 47 + i*18.8; front += `<path d="M${x} ${m+1} L ${x+9.4} ${m+16} L ${x+18.8} ${m+1} Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`; }
  }
  if (p.mouth === 'fangs') {
    front += `<path d="M${cx-50} ${m} Q ${cx} ${m+30} ${cx+50} ${m}" fill="none" ${st(7)}/>`;
    [-24, 24].forEach(dx => front += `<path d="M${cx+dx-9} ${m+13} L ${cx+dx} ${m+42} L ${cx+dx+9} ${m+12} Z" fill="#fff" ${st(3.5)}/>`);
  }
  if (p.mouth === 'tongue') front += `<path d="M${cx-46} ${m} Q ${cx} ${m+50} ${cx+46} ${m} Z" fill="#5a1e22" ${st()}/><path d="M${cx-18} ${m+16} Q ${cx} ${m+62} ${cx+22} ${m+14} Z" fill="#ff7aa2" ${st(4)}/>`;
  if (p.hat === 'christmas') front += `<path d="M${cx-62} ${S.top+18} L ${cx+20} ${S.top-95} L ${cx+62} ${S.top+18} Z" fill="#d23b2e" ${st()}/><rect x="${cx-72}" y="${S.top+2}" width="144" height="30" rx="15" fill="#fff" ${st()}/><circle cx="${cx+22}" cy="${S.top-98}" r="18" fill="#fff" ${st()}/>`;
  if (p.hat === 'crown') front += `<path d="M${cx-55} ${S.top+25} L ${cx-62} ${S.top-40} L ${cx-30} ${S.top-8} L ${cx} ${S.top-55} L ${cx+30} ${S.top-8} L ${cx+62} ${S.top-40} L ${cx+55} ${S.top+25} Z" fill="#ffd23f" ${st()}/><circle cx="${cx}" cy="${S.top+8}" r="8" fill="#e0412f"/>`;
  const safe = String(label).replace(/[<>&"]/g, '');
  return `<svg class="monster" viewBox="${viewBox}" role="img" aria-label="${safe}">${back}${body}${front}</svg>`;
}
