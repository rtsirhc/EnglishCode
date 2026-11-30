export const condition = (text) => '<span class="condition">' + text + '</span>';
export const result = (text) => '<span class="result">' + text + '</span>';

const sentence = (left, right) => '<p class="sentence">' + condition(left) + ' ' + result(right) + '</p>';

const scanner = (state) => `
  <div class="scan-art ${state}" aria-label="Concert ticket scanner">
    <div class="ticket">ADMIT<br><b>01</b><span class="barcode"></span><span class="used-stamp">USED</span></div>
    <div class="reader"><span></span></div>
    <div class="arm"></div>
  </div>`;

export const slides = [
  ['Goal · 30 minutes', 'Explain how things work.', `<p class="intro">Use the zero conditional to write two rules of your own.</p><p>Explore the pattern → play and review → write two rules</p>
    <div class="rubric"><div><b>4</b>Verb forms</div><div><b>3</b>Condition and result</div><div><b>3</b>Repeatable results</div></div>`],
  ['Predict', 'What color do you get?', '<div class="mix"><span class="red">Red</span><b>+</b><span class="yellow">Yellow</span><b>→</b><span class="unknown">?</span></div><p>Imagine mixing red and yellow paint. Type the color in the chat, or say it.</p>'],
  ['See the pattern', 'Same mix. Same result.', '<div class="mix reveal"><span class="red">Red</span><b>+</b><span class="yellow">Yellow</span><b>→</b><span class="orange">Orange</span></div>' + sentence('If you mix red and yellow paint,', 'you get orange.')],
  ['Build the sentence', 'Both sides use the present simple.', `<div class="grammar"><div class="condition"><b>Condition</b><p>If + present simple</p><p>If you <u>mix</u> red and yellow paint,</p></div>
     <div class="result"><b>Result</b><p>Present simple</p><p>you <u>get</u> orange.</p></div></div>`],
  ['Use it', 'What happens every time?', `<div class="examples"><div><b>Facts</b> ${sentence('If you heat ice enough,','it melts.')}</div><div><b>Habits</b> ${sentence('If I skip lunch,','I get hungry.')}</div><div><b>Rules</b> ${sentence('If you press mute,','the sound stops.')}</div></div><p>A result can be usual or predictable under the same condition.</p>`],
  ['Try another word', 'If or when?', '<p>Use <strong>when</strong> for a situation that happens regularly.</p>' + sentence('If I skip lunch,', 'I get hungry.') + sentence('When I skip lunch,', 'I get hungry.')],
  ['Move the pieces', 'Where does the comma go?', `<div class="examples"><div><b>Condition first · comma</b>${sentence('If the scanner reads the ticket<span class="comma">,</span>','the gate opens.')}</div><div><b>Result first · no comma</b><p class="sentence">${result('The gate opens')} ${condition('if the scanner reads the ticket.')}</p></div></div>`],
  ['Apply · first scan', 'Does the gate open?', '<p>New ticket. Scanner on. Type <b>1</b> for opens or <b>2</b> for stays closed.</p>' + scanner('ready')],
  ['Apply · first scan', 'Ticket accepted.', scanner('accepted') + sentence('If the scanner accepts the ticket,', 'the gate opens.')],
  ['Apply · second scan', 'Same ticket. What changed?', '<p>The scanner is still on. Vote again.</p>' + scanner('ready')],
  ['Apply · second scan', 'Ticket already used.', scanner('denied') + sentence('If you scan a used ticket,', 'the gate stays closed.')],
  ['Apply · one more change', 'New ticket. Scanner off.', '<p>Does the gate open? What is your evidence?</p>' + scanner('off')],
  ['Apply · one more change', 'The gate stays closed.', scanner('off') + sentence('If the scanner is off,', 'the gate stays closed.')],
  ['Compare', 'A rule, a prediction, an imagined situation', `<div class="examples"><div><b>Zero · every time</b>${sentence('If my ticket works,','I get in.')}</div><div><b>First · a real future possibility</b>${sentence('If my ticket works tonight,','I’ll get in.')}</div><div><b>Second · an imagined situation</b>${sentence('If I had a ticket,','I would go.')}</div></div>`],
  ['Remember', 'Zero time travel.', '<div class="memory"><b>0</b><p>Present on both sides.<br><strong>Ask “What happens every time?”</strong></p></div>'],
];
