import { createHash } from 'node:crypto';
import { questions } from '../zero-conditional/bank.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const hostStages = new Set(['lobby', 'question', 'review', 'podium', 'write', 'results']);

// One atomic Redis operation per poll. Only the authenticated host sees the roster.
// Phones can update their own row once per answer and once per exit ticket.
const sync = `
local key, action, now = KEYS[1], ARGV[1], tonumber(ARGV[2])
if action == 'host' then
  redis.call('HSET', key, 'stage', ARGV[3], 'seen', now)
  redis.call('EXPIRE', key, 7200)
  return redis.call('HGETALL', key)
end
local seen = tonumber(redis.call('HGET', key, 'seen') or '0')
if now - seen > 90000 then return false end
local stageString = redis.call('HGET', key, 'stage')
local stage, field, name = cjson.decode(stageString), ARGV[3], ARGV[4]
local raw = redis.call('HGET', key, field)
if not raw and redis.call('HLEN', key) >= 100 then return 'full' end
local player = raw and cjson.decode(raw) or {name=name, answers={}}
local choice, round = tonumber(ARGV[5]), ARGV[6]
if choice and stage.stage == 'question' and not stage.paused and now < stage.deadline and tonumber(round) == stage.round and player.answers[round] == nil then
  player.answers[round] = choice
end
if ARGV[7] ~= '' and (stage.stage == 'write' or stage.stage == 'results') and not player.rules then
  player.rules = cjson.decode(ARGV[7])
end
player.seen = now
local updated = cjson.encode(player)
redis.call('HSET', key, field, updated)
return {stageString, updated}
`;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const restUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!restUrl || !token) return res.status(503).json({ error: 'unconfigured' });
  const data = req.body;
  if (!data || typeof data !== 'object') return res.status(400).end();
  const host = data.action === 'host';
  const secret = host ? data.hostKey : data.studentKey;
  if (typeof secret !== 'string' || !/^[\da-f]{36}$/.test(secret)) return res.status(400).end();
  const room = host ? digest(secret).slice(0, 32) : data.room;
  if (typeof room !== 'string' || !/^[\da-f]{32}$/.test(room)) return res.status(400).end();
  const args = ['EVAL', sync, 1, 'zero:room:' + room, host ? 'host' : 'student', Date.now()];
  if (host) {
    const stage = data.state;
    if (!stage || !hostStages.has(stage.stage) || !Number.isInteger(stage.round) || stage.round < -1 || stage.round >= questions.length ||
        !Number.isFinite(stage.deadline) || typeof stage.paused !== 'boolean') return res.status(400).end();
    args.push(JSON.stringify({ stage: stage.stage, round: stage.round, paused: stage.paused, deadline: stage.deadline }));
  } else {
    if (data.action !== 'student' || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 60) return res.status(400).end();
    const answer = data.answer;
    if (answer && (!Number.isInteger(answer.choice) || answer.choice < 0 || answer.choice > 3 || !Number.isInteger(answer.round))) return res.status(400).end();
    if (data.rules && (!Array.isArray(data.rules) || data.rules.length !== 2 || !data.rules.every(r => typeof r === 'string' && r.trim() && r.length <= 280))) return res.status(400).end();
    args.push('p:' + digest(secret), data.name.trim(), answer?.choice ?? '', answer?.round ?? '', data.rules ? JSON.stringify(data.rules) : '');
  }
  try {
    const response = await fetch(restUrl, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(6500) });
    if (!response.ok) throw new Error('Storage unavailable');
    const { result, error } = await response.json();
    if (error) throw new Error('Storage unavailable');
    if (!result) return res.status(404).json({ error: 'room_offline' });
    if (result === 'full') return res.status(409).json({ error: 'room_full' });
    if (host) {
      const players = {};
      for (let i = 0; i < result.length; i += 2) {
        if (result[i].startsWith('p:')) players[result[i].slice(2)] = JSON.parse(result[i+1]);
      }
      return res.json({ room, players });
    }
    const state = JSON.parse(result[0]);
    const player = JSON.parse(result[1]);
    const q = questions[state.round];
    const choice = player.answers[state.round] ?? null;
    const message = { ...state, stage: state.stage === 'results' ? 'write' : state.stage, choice, total: state.round + 1,
      submitted: !!player.rules, correctCount: Object.entries(player.answers).filter(([i,v]) => questions[i]?.[2] === v).length };
    if (['question','review'].includes(state.stage) && q) {
      [message.prompt, message.options] = q;
      if (state.stage === 'review' || choice !== null) [message.correct, message.feedback] = q.slice(2);
    }
    return res.json(message);
  } catch { return res.status(503).json({ error: 'temporary' }); }
}
