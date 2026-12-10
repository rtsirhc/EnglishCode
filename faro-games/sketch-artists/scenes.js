import { emojiImage } from '../ingles-shared/emoji.js';

const INK = '#1d2433';

/* ---------- Backgrounds (400 × 300 panels) ---------- */
const sky = (top = '#bfe6ff', bottom = '#e6f6ff') => `<defs><linearGradient id="g${top.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g${top.slice(1)})"/>`;
const BG = {
  park:      sky() + `<path d="M0 205 Q 100 185 200 200 T 400 195 V300 H0Z" fill="#8fd16a"/><path d="M0 235 Q 120 222 260 236 T 400 232 V300 H0Z" fill="#7cc45a"/>`,
  garden:    sky('#cdebff') + `<path d="M0 210 H400 V300 H0Z" fill="#92d36e"/><path d="M0 250 H400" stroke="#7cbf5b" stroke-width="6" stroke-dasharray="14 10"/>`,
  field:     sky() + `<rect y="205" width="400" height="95" fill="#7fcb5d"/><path d="M0 255 H400" stroke="#fff" stroke-width="5" opacity=".8"/>`,
  beach:     sky('#9fdcff') + `<rect y="135" width="400" height="70" fill="#4fb3e8"/><path d="M0 150 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M0 200 Q 200 185 400 200 V300 H0Z" fill="#f4da92"/>`,
  sea:       sky('#9fdcff') + `<rect y="150" width="400" height="150" fill="#3c9fd8"/><path d="M0 170 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 M0 215 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>`,
  underwater:`<rect width="400" height="300" fill="#2f93cf"/><rect y="250" width="400" height="50" fill="#f0d48d"/><circle cx="60" cy="60" r="8" fill="#fff" opacity=".5"/><circle cx="80" cy="30" r="5" fill="#fff" opacity=".5"/><circle cx="350" cy="90" r="7" fill="#fff" opacity=".5"/>`,
  street:    sky() + `<rect x="20" y="95" width="70" height="115" fill="#d9dde6"/><rect x="100" y="60" width="60" height="150" fill="#cfd5e0"/><rect x="250" y="80" width="80" height="130" fill="#d9dde6"/><rect x="340" y="110" width="50" height="100" fill="#cfd5e0"/><rect y="210" width="400" height="90" fill="#b7bdc8"/><path d="M0 255 H400" stroke="#fff" stroke-width="5" stroke-dasharray="26 18"/>`,
  city:      sky() + `<rect x="10" y="120" width="60" height="100" fill="#d9dde6"/><rect x="230" y="100" width="55" height="120" fill="#cfd5e0"/><rect x="290" y="135" width="70" height="85" fill="#d9dde6"/><rect y="220" width="400" height="80" fill="#b7bdc8"/>`,
  kitchen:   `<rect width="400" height="300" fill="#fff3da"/><path d="M0 40 H400 M0 80 H400 M0 120 H400 M0 160 H400 M40 0 V200 M80 0 V200 M120 0 V200 M160 0 V200 M200 0 V200 M240 0 V200 M280 0 V200 M320 0 V200 M360 0 V200" stroke="#f1dfb8" stroke-width="2"/><rect y="200" width="400" height="100" fill="#c98b55"/><rect y="200" width="400" height="14" fill="#a86c3c"/>`,
  bedroom:   `<rect width="400" height="300" fill="#34406e"/><rect x="250" y="25" width="120" height="95" rx="6" fill="#1a2247" stroke="#e8d9a8" stroke-width="6"/><path d="M310 25 V120 M250 72 H370" stroke="#e8d9a8" stroke-width="4"/><rect y="245" width="400" height="55" fill="#5b4a6e"/>`,
  classroom: `<rect width="400" height="300" fill="#f3ead2"/><rect x="25" y="25" width="200" height="110" rx="6" fill="#2f5d46" stroke="#8a6a44" stroke-width="8"/><text x="125" y="95" text-anchor="middle" font-family="Comic Sans MS, Chalkboard, system-ui" font-size="46" font-weight="700" fill="#fff">ABC</text><rect y="240" width="400" height="60" fill="#c9a66b"/>`,
  snow:      sky('#d6e6f7', '#eef5fc') + `<path d="M0 200 Q 200 180 400 200 V300 H0Z" fill="#ffffff"/><path d="M0 240 Q 200 225 400 240" fill="none" stroke="#dbe7f4" stroke-width="5"/><circle cx="50" cy="40" r="4" fill="#fff"/><circle cx="140" cy="70" r="4" fill="#fff"/><circle cx="230" cy="30" r="4" fill="#fff"/><circle cx="320" cy="60" r="4" fill="#fff"/>`,
  pool:      `<rect width="400" height="300" fill="#e7f4fb"/><path d="M0 30 H400 M0 60 H400 M0 90 H400 M50 0 V120 M100 0 V120 M150 0 V120 M200 0 V120 M250 0 V120 M300 0 V120 M350 0 V120" stroke="#cbe5f2" stroke-width="2"/><rect y="120" width="400" height="180" fill="#49b2ea"/><path d="M0 140 q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M0 215 H400" stroke="#fff" stroke-width="4" stroke-dasharray="10 10" opacity=".6"/>`,
  living:    `<rect width="400" height="300" fill="#f7dfc9"/><rect x="40" y="40" width="80" height="60" rx="4" fill="#fff6e8" stroke="#c99a74" stroke-width="5"/><rect y="235" width="400" height="65" fill="#b98455"/><path d="M0 260 H400 M0 282 H400" stroke="#a5703f" stroke-width="3"/>`,
  party:     `<rect width="400" height="300" fill="#ffe3ef"/><path d="M0 18 Q 200 70 400 18" fill="none" stroke="#c06a8c" stroke-width="3"/>${[30,80,130,180,230,280,330,370].map((x,i) => `<path d="M${x-14} ${24 + Math.sin(x/127)*28} l14 30 l14 -30z" fill="${['#ff6b6b','#ffd23f','#4cc9f0','#6bd47a'][i%4]}"/>`).join('')}<rect y="235" width="400" height="65" fill="#d6a7bd"/>`,
  room:      `<rect width="400" height="300" fill="#efe6da"/><rect y="235" width="400" height="65" fill="#b9946d"/>`,
  museum:    `<rect width="400" height="300" fill="#f2ede4"/><rect y="245" width="400" height="55" fill="#a48a6c"/><path d="M0 245 H400" stroke="#8a7255" stroke-width="6"/>`,
  savanna:   sky('#ffe2a8', '#fff3d6') + `<circle cx="70" cy="70" r="0"/><path d="M0 200 Q 200 185 400 200 V300 H0Z" fill="#e8c36a"/><path d="M0 240 Q 200 228 400 240 V300 H0Z" fill="#d9b057"/>`,
  forest:    sky() + `<path d="M0 205 H400 V300 H0Z" fill="#79b85a"/>`,
  lake:      sky() + `<path d="M0 185 H400 V300 H0Z" fill="#78bc5c"/><ellipse cx="230" cy="240" rx="170" ry="48" fill="#4fa8df"/>`,
  river:     sky() + `<rect y="170" width="400" height="130" fill="#6bbf59"/><path d="M0 200 Q 200 180 400 205 V270 Q 200 250 0 275Z" fill="#3f9fd9"/>`,
  jungle:    sky('#c8f0d0', '#e8fbe9') + `<path d="M0 0 Q 40 60 0 110Z M400 0 Q 350 70 400 130Z" fill="#3e9a4e"/><path d="M0 215 H400 V300 H0Z" fill="#4f9e45"/>`,
  space:     `<rect width="400" height="300" fill="#141a3a"/>${[[30,40],[90,120],[150,30],[230,80],[300,30],[360,140],[60,220],[200,200],[340,240],[120,260]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}`,
  moon:      `<rect width="400" height="300" fill="#141a3a"/>${[[40,40],[150,30],[300,60],[360,120]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#fff"/>`).join('')}<path d="M0 215 Q 200 190 400 215 V300 H0Z" fill="#c9ccd6"/><ellipse cx="90" cy="250" rx="30" ry="9" fill="#aeb2bf"/><ellipse cx="300" cy="265" rx="40" ry="11" fill="#aeb2bf"/>`,
  fair:      sky() + `<rect y="220" width="400" height="80" fill="#e3c9a3"/>`,
  farm:      sky() + `<path d="M0 205 H400 V300 H0Z" fill="#9fd36d"/><path d="M0 225 H400" stroke="#8c6a46" stroke-width="5"/><path d="M20 205 V245 M80 205 V245 M140 205 V245 M200 205 V245 M260 205 V245 M320 205 V245 M380 205 V245" stroke="#8c6a46" stroke-width="5"/>`,
  desert:    sky('#ffd89a', '#fff0d0') + `<path d="M0 210 Q 120 180 240 205 T 400 200 V300 H0Z" fill="#f0c977"/>`,
  mountain:  sky() + `<path d="M0 215 L110 80 L190 170 L270 60 L400 215Z" fill="#9aa9bd"/><path d="M85 112 L110 80 L135 110 L120 104 L110 115 L98 105Z M245 92 L270 60 L296 94 L280 88 L270 100 L258 90Z" fill="#fff"/><rect y="215" width="400" height="85" fill="#f6fbff"/>`
};

/* ---------- Items ---------- */
function bang(x, y, s = 70) {
  const pts = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? s*.32 : s*.5, a = i * Math.PI / 8; pts.push(`${x + r*Math.cos(a)},${y + r*Math.sin(a)}`); }
  return `<polygon points="${pts.join(' ')}" fill="#ffd23f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><text x="${x}" y="${y + s*.2}" text-anchor="middle" font-family="system-ui,Arial" font-weight="900" font-size="${s*.55}" fill="${INK}">!</text>`;
}
const shake = (x, y, r = 60) => `<path d="M${x-r} ${y-r*.5} q-12 ${r*.5} 0 ${r} M${x-r-16} ${y-r*.7} q-16 ${r*.7} 0 ${r*1.4} M${x+r} ${y-r*.5} q12 ${r*.5} 0 ${r} M${x+r+16} ${y-r*.7} q16 ${r*.7} 0 ${r*1.4}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const drops = (x, y) => [[0,0],[30,20],[-25,30],[55,-10],[10,45]].map(([a,b]) => `<path d="M${x+a} ${y+b} q-6 12 0 16 q6 -4 0 -16z" fill="#3c8fe0"/>`).join('');

export function renderPanel(panel, w = 400, h = 300) {
  let s = BG[panel.bg] || BG.room;
  for (const it of panel.items) {
    const [what, x, y, size, opt] = it;
    if (what === '!') s += bang(x, y, size || 70);
    else if (what === 'shake') s += shake(x, y, size || 60);
    else if (what === 'drops') s += drops(x, y);
    else s += emojiImage(what, x, y, size, typeof opt === 'number' ? { rot: opt } : opt || {});
  }
  return `<svg class="panel" viewBox="0 0 400 300" width="${w}" height="${h}" role="img" aria-label="${panel.alt || ''}">${s}</svg>`;
}

/* ---------- A2 comics: “was …ing when …” ---------- */
export const COMICS = [
  { id:'ice-cream', title:'The ice cream',
    panels:[{bg:'park', items:[['☀️',345,55,70],['🧒',160,175,130],['🍦',232,160,62,{rot:12}]]},
            {bg:'park', items:[['☀️',345,55,70],['🧒',105,175,130],['!',105,70,64],['🐕',275,190,125],['🍦',212,168,56,{rot:-40}]]}],
    model:['A boy was eating an ice cream in the park.','Then a dog jumped and took his ice cream!','The boy was eating an ice cream when a dog took it.'],
    check:['a boy','an ice cream','the sun','picture 2: a dog','the dog has got the ice cream'] },
  { id:'sandcastle', title:'The sandcastle',
    panels:[{bg:'beach', items:[['☀️',350,50,64],['👧',115,205,120],['🏰',275,215,110]]},
            {bg:'beach', items:[['☀️',350,50,64],['👧',95,205,120],['!',95,110,60],['🏰',275,225,100,{opacity:.55}],['🌊',275,175,175]]}],
    model:['A girl was building a sandcastle on the beach.','Suddenly a big wave came!','She was building a sandcastle when a big wave came.'],
    check:['a girl','a sandcastle','the beach (sea and sand)','the sun','picture 2: a big wave on the sandcastle'] },
  { id:'rain', title:'The rain',
    panels:[{bg:'street', items:[['☀️',345,50,70],['🚶‍♂️',200,180,140]]},
            {bg:'street', items:[['🌧️',150,55,100],['🌧️',290,60,95],['🚶‍♂️',200,180,140],['drops',150,120],['drops',250,130],['!',300,150,56]]}],
    model:['A man was walking in the street.','It was sunny. Then it started to rain!','He was walking in the street when it started to rain.'],
    check:['a man walking','a street','the sun','picture 2: rain clouds','he hasn’t got an umbrella'] },
  { id:'fire', title:'The kitchen',
    panels:[{bg:'kitchen', items:[['👨‍🍳',130,165,140],['🍳',285,195,95]]},
            {bg:'kitchen', items:[['👨‍🍳',110,165,140],['!',110,60,60],['🍳',285,205,90],['🔥',290,140,100]]}],
    model:['A chef was cooking eggs in the kitchen.','Then the pan caught fire!','He was cooking eggs when the pan caught fire.'],
    check:['a chef (cook)','a frying pan with an egg','a kitchen','picture 2: fire on the pan'] },
  { id:'alarm', title:'The alarm clock',
    panels:[{bg:'bedroom', items:[['🌙',310,72,62],['🛌',180,215,175],['💤',265,125,64]]},
            {bg:'bedroom', items:[['🌙',310,72,62],['🛌',180,215,175],['⏰',85,135,80],['shake',85,135,46],['!',230,130,58]]}],
    model:['A girl was sleeping in her bed. It was night.','Then her alarm clock rang!','She was sleeping when her alarm clock rang.'],
    check:['a person sleeping in bed','the moon in the window','Zzz','picture 2: an alarm clock ringing'] },
  { id:'mouse', title:'The mouse',
    panels:[{bg:'classroom', items:[['👩‍🏫',305,180,150]]},
            {bg:'classroom', items:[['👩‍🏫',305,155,150],['!',350,50,56],['🐁',110,262,70]]}],
    model:['A teacher was writing on the board. The board says ABC.','Then a mouse appeared!','She was writing on the board when a mouse appeared.'],
    check:['a teacher','a board with ABC','picture 2: a mouse','the teacher jumped'] },
  { id:'snowman', title:'The snowman',
    panels:[{bg:'snow', items:[['👧',110,195,120],['⛄',275,180,150]]},
            {bg:'snow', items:[['👧',90,195,120],['!',90,95,58],['⛄',245,180,150],['🐇',340,238,80],['🥕',305,212,48,{rot:-30}]]}],
    model:['A girl was making a snowman.','Then a rabbit came and ate the carrot!','She was making a snowman when a rabbit ate its nose.'],
    check:['a girl','a snowman','snow','picture 2: a rabbit','the rabbit has got the carrot'] },
  { id:'shark', title:'The swimming pool',
    panels:[{bg:'pool', items:[['🏊',200,170,140]]},
            {bg:'pool', items:[['🏊',120,170,130],['!',120,75,58],['🦈',300,170,130,{flip:true}]]}],
    model:['A boy was swimming in the pool.','Then he saw a shark!','He was swimming in the pool when he saw a shark.'],
    check:['a person swimming','a swimming pool','picture 2: a shark'] },
  { id:'tv', title:'The TV',
    panels:[{bg:'living', items:[['👨',110,180,130],['🍿',185,220,56],['📺',300,180,125]]},
            {bg:'living', items:[['👨',100,180,130],['!',100,75,58],['🍿',170,240,52,{rot:-60}],['📺',300,180,125],['💥',300,170,120]]}],
    model:['A man was watching TV and eating popcorn.','Then the TV exploded!','He was watching TV when it exploded.'],
    check:['a man','popcorn','a TV','picture 2: the TV exploded'] },
  { id:'apple', title:'The apple tree',
    panels:[{bg:'garden', items:[['🌳',290,120,230],['👵',190,200,110],['📖',240,222,52],['🍎',300,70,40]]},
            {bg:'garden', items:[['🌳',290,120,230],['👵',190,200,110],['🍎',190,132,44],['💫',150,120,56],['!',100,100,52]]}],
    model:['A grandmother was reading a book under a tree.','Then an apple fell on her head!','She was reading under a tree when an apple fell on her head.'],
    check:['a grandmother','a book','a tree','an apple','picture 2: the apple is on her head'] },
  { id:'bike', title:'The bike',
    panels:[{bg:'street', items:[['🚴',200,195,145]]},
            {bg:'street', items:[['🐈',275,232,82],['🚴',150,205,140,{rot:-55}],['💥',215,175,70]]}],
    model:['A boy was riding his bike in the street.','Then a cat ran in front of him and he fell!','He was riding his bike when a cat ran in front of him.'],
    check:['a person on a bike','a street','picture 2: a cat','he fell'] },
  { id:'cake', title:'The birthday cake',
    panels:[{bg:'party', items:[['👧',125,180,130],['🎂',275,205,110],['🎈',350,95,70]]},
            {bg:'party', items:[['👧',105,180,130],['!',105,75,58],['🎂',275,215,105],['🐕',280,160,100],['🎈',350,95,70]]}],
    model:['A girl was blowing out the candles on her birthday cake.','Then the dog jumped on the cake!','She was blowing out the candles when the dog jumped on the cake.'],
    check:['a girl','a birthday cake','a balloon','picture 2: a dog on the cake'] },
  { id:'window', title:'The football',
    panels:[{bg:'field', items:[['🏠',320,160,130],['🏃',130,180,140],['⚽',210,230,50]]},
            {bg:'field', items:[['🏠',320,160,130],['💥',325,165,80],['⚽',325,165,40],['🏃',130,180,140],['!',130,70,58]]}],
    model:['A boy was playing football near a house.','Then he kicked the ball and broke a window!','He was playing football when he broke a window.'],
    check:['a boy running','a football','a house','picture 2: the ball broke the window'] },
  { id:'picnic', title:'The picnic',
    panels:[{bg:'park', items:[['☀️',345,50,64],['👫',110,180,135],['🧺',245,225,80],['🍉',325,232,62]]},
            {bg:'park', items:[['☀️',345,50,64],['👫',95,180,135],['!',95,72,58],['🧺',245,225,80],['🐝',230,130,56],['🐝',290,100,52],['🐝',330,150,52]]}],
    model:['Two friends were having a picnic in the park.','Then some bees came!','They were having a picnic when some bees came.'],
    check:['two friends','a basket','a watermelon','the sun','picture 2: three bees'] },
];

/* ---------- B1 postcards: “going to / will” ---------- */
const P = (who, pronoun, place, days, check) => ({ who, pronoun, place, days, check });
export const POSTCARDS = [
  { id:'paris', ...P('Emma','she','Paris', [
    {day:'Friday',   weather:'☀️', bg:'city',   items:[['✈️',90,95,90,{rot:-10}],['🗼',215,155,170]], say:"On Friday, Emma is going to fly to Paris. It's going to be sunny."},
    {day:'Saturday', weather:'⛅', bg:'city',   items:[['🚴',150,185,140],['🥐',300,230,62]], say:"On Saturday, she's going to ride a bike and eat a croissant."},
    {day:'Sunday',   weather:'🌧️', bg:'museum', items:[['🖼️',160,140,140],['☂️',300,215,70]], say:"On Sunday, it's going to rain, so she'll visit a museum."}],
    ['a plane','the Eiffel Tower','sun','a bike','a croissant','sun and clouds','rain','a painting','an umbrella']) },
  { id:'mountains', ...P('Leo','he','the mountains', [
    {day:'Friday',   weather:'❄️', bg:'mountain', items:[['🚌',170,225,120]], say:"On Friday, Leo is going to take a bus to the mountains. It's going to snow."},
    {day:'Saturday', weather:'☀️', bg:'snow',     items:[['⛷️',170,175,160]], say:"On Saturday, he's going to ski. It'll be sunny."},
    {day:'Sunday',   weather:'🌨️', bg:'room',     items:[['☕',120,200,95],['🔥',260,195,110]], say:"On Sunday, it's going to snow again, so he'll drink hot chocolate next to the fire."}],
    ['a bus','mountains','snow','skiing','sun','a cup','a fire','snow cloud']) },
  { id:'beach', ...P('Sofia','she','the beach', [
    {day:'Friday',   weather:'☀️', bg:'beach',      items:[['✈️',100,85,85,{rot:-10}],['🏖️',220,200,140]], say:"On Friday, Sofia is going to fly to the beach. It'll be hot and sunny."},
    {day:'Saturday', weather:'☀️', bg:'underwater', items:[['🐢',135,175,120],['🐠',275,120,80],['🐠',290,215,62]], say:"On Saturday, she's going to swim with a turtle and some fish."},
    {day:'Sunday',   weather:'⛈️', bg:'room',       items:[['🎮',190,185,130]], say:"On Sunday, there's going to be a storm, so she'll play video games in the hotel."}],
    ['a plane','a beach umbrella','sun','a turtle','two fish','a storm','video games']) },
  { id:'safari', ...P('Max','he','Africa', [
    {day:'Friday',   weather:'☀️', bg:'savanna', items:[['🚙',115,205,115],['🦁',265,195,120]], say:"On Friday, Max is going to drive a jeep and see a lion."},
    {day:'Saturday', weather:'⛅', bg:'savanna', items:[['🦒',120,150,170],['🐘',275,195,120]], say:"On Saturday, he's going to see a giraffe and an elephant."},
    {day:'Sunday',   weather:'☀️', bg:'savanna', items:[['📸',110,200,95],['🦓',265,185,135]], say:"On Sunday, he's going to take photos of zebras. It'll be sunny."}],
    ['a car (jeep)','a lion','a giraffe','an elephant','a camera','a zebra']) },
  { id:'japan', ...P('Hana','she','Japan', [
    {day:'Friday',   weather:'⛅', bg:'mountain', items:[['🚄',200,235,150]], say:"On Friday, Hana is going to take a fast train to a big mountain."},
    {day:'Saturday', weather:'☀️', bg:'room',     items:[['🍣',120,190,110],['🍜',275,190,110]], say:"On Saturday, she's going to eat sushi and noodles."},
    {day:'Sunday',   weather:'🌧️', bg:'park',     items:[['🌸',170,150,150],['☂️',300,215,70]], say:"On Sunday, she's going to see the flowers in the park. It's going to rain."}],
    ['a train','a mountain','sushi','noodles','flowers','an umbrella','rain']) },
  { id:'camping', ...P('Tom','he','the forest', [
    {day:'Friday',   weather:'☀️', bg:'forest', items:[['⛺',150,190,140],['🌲',300,160,140]], say:"On Friday, Tom is going to put up a tent in the forest."},
    {day:'Saturday', weather:'⛅', bg:'lake',   items:[['🎣',120,160,115],['🐟',260,240,75]], say:"On Saturday, he's going to go fishing in the lake."},
    {day:'Sunday',   weather:'🌧️', bg:'forest', items:[['🏃',100,185,110],['🐻',260,175,140]], say:"On Sunday, he's going to see a bear… and run!"}],
    ['a tent','a tree','a fishing rod','a fish','a bear','a person running','rain']) },
  { id:'newyork', ...P('Mia','she','New York', [
    {day:'Friday',   weather:'❄️', bg:'city',  items:[['🗽',190,150,180]], say:"On Friday, Mia is going to visit the Statue of Liberty. It'll be cold."},
    {day:'Saturday', weather:'☀️', bg:'room',  items:[['🏀',140,175,120],['🏟️',280,190,110]], say:"On Saturday, she's going to watch a basketball game."},
    {day:'Sunday',   weather:'🌨️', bg:'snow',  items:[['⛸️',190,190,140]], say:"On Sunday, she's going to go ice skating. It's going to snow."}],
    ['the Statue of Liberty','cold (snowflake)','a basketball','a stadium','ice skates','snow']) },
  { id:'space', ...P('Alex','he','the Moon', [
    {day:'Friday',   weather:'⭐', bg:'space', items:[['🚀',190,160,170,{rot:20}]], say:"On Friday, Alex is going to fly to the Moon in a rocket."},
    {day:'Saturday', weather:'🌍', bg:'moon',  items:[['🧑‍🚀',180,175,160]], say:"On Saturday, he's going to walk on the Moon and look at the Earth."},
    {day:'Sunday',   weather:'⭐', bg:'moon',  items:[['👽',125,185,120],['🛸',280,100,110]], say:"On Sunday, he'll meet an alien and see a UFO!"}],
    ['a rocket','stars','an astronaut','the Earth','an alien','a UFO']) },
  { id:'jungle', ...P('Lucy','she','the jungle', [
    {day:'Friday',   weather:'🌧️', bg:'river',  items:[['🛶',190,225,160]], say:"On Friday, Lucy is going to travel by canoe on the river. It's going to rain."},
    {day:'Saturday', weather:'☀️', bg:'jungle', items:[['🐒',140,165,130],['🍌',280,200,80]], say:"On Saturday, she's going to give bananas to a monkey."},
    {day:'Sunday',   weather:'🌈', bg:'jungle', items:[['🦜',190,160,150]], say:"On Sunday, she's going to see a parrot and a rainbow."}],
    ['a canoe','a river','rain','a monkey','bananas','a parrot','a rainbow']) },
  { id:'cruise', ...P('Dan','he','the sea', [
    {day:'Friday',   weather:'☀️', bg:'sea',   items:[['🛳️',190,170,170]], say:"On Friday, Dan is going to travel on a big ship."},
    {day:'Saturday', weather:'⛅', bg:'sea',   items:[['🐋',190,200,175]], say:"On Saturday, he's going to see a whale."},
    {day:'Sunday',   weather:'☀️', bg:'sea',   items:[['🏝️',170,165,170],['🥥',310,235,60]], say:"On Sunday, he's going to relax on an island and drink from a coconut."}],
    ['a ship','the sea','a whale','an island','a coconut']) },
  { id:'themepark', ...P('Ana','she','a theme park', [
    {day:'Friday',   weather:'☀️', bg:'fair', items:[['🎢',200,160,190]], say:"On Friday, Ana is going to ride a roller coaster."},
    {day:'Saturday', weather:'⛅', bg:'fair', items:[['🎡',150,150,170],['🍭',300,220,70]], say:"On Saturday, she's going to ride the big wheel and eat a lollipop."},
    {day:'Sunday',   weather:'🌧️', bg:'room', items:[['🎬',130,170,110],['🍿',270,195,100]], say:"On Sunday, it's going to rain, so she'll go to the cinema and eat popcorn."}],
    ['a roller coaster','a big wheel','a lollipop','a cinema (film)','popcorn','rain']) },
  { id:'farm', ...P('Sam','he','a farm', [
    {day:'Friday',   weather:'☀️', bg:'farm', items:[['🚜',190,195,160]], say:"On Friday, Sam is going to drive a tractor on a farm."},
    {day:'Saturday', weather:'⛅', bg:'farm', items:[['🐄',150,180,150],['🥛',300,215,70]], say:"On Saturday, he's going to milk a cow."},
    {day:'Sunday',   weather:'🌧️', bg:'farm', items:[['🐴',190,175,160]], say:"On Sunday, he's going to ride a horse in the rain."}],
    ['a tractor','a cow','milk','a horse','rain','sun']) },
];
