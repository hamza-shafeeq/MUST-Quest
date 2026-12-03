// Optional AI wording. Off unless ANTHROPIC_API_KEY is set.
// The model sees only the flag sentences with [NAME] in place of the person.
// A rewrite is used only if it keeps every date and figure and adds no new number.
import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
const PROMPT = `You rewrite attendance-flag sentences for an HR reviewer.
For each item, rewrite "draft" as one plain, neutral sentence of at most 30 words.
Keep every date, time and number exactly as written. Keep the placeholder [NAME] exactly once.
Add no facts and do not judge the person.
Reply with only a JSON array of {"i": number, "sentence": string}.

`;

const numbers = (s) => s.match(/\d+(?:[.:-]\d+){0,}/g) ?? [];

function isSafe(sentence, flag) {
  if (typeof sentence !== 'string') return false;
  const s = sentence.trim();
  const oneSentence = s.endsWith('.') && !/[.!?]\s/.test(s.slice(0, -1));
  const allowed = numbers(flag.template);
  return oneSentence
    && s.split('[NAME]').length === 2
    && flag.tokens.every((t) => s.includes(t))
    && numbers(s).every((n) => allowed.includes(n));
}

export async function addAiWording(flags) {
  if (!process.env.ANTHROPIC_API_KEY || flags.length === 0) {
    return { flags, note: 'AI wording is off; fixed template sentences are shown.' };
  }
  try {
    const client = new Anthropic();
    const items = flags.map((f, i) => ({ i, type: f.type, draft: f.template }));
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      messages: [{ role: 'user', content: PROMPT + JSON.stringify(items) }],
    });
    const text = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    const list = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1));
    let used = 0;
    const out = flags.map((f, i) => {
      const sentence = list.find((x) => x.i === i)?.sentence;
      if (!isSafe(sentence, f)) return f;
      used += 1;
      return { ...f, explanation: sentence.trim().replace('[NAME]', () => f.name) };
    });
    return { flags: out, note: `AI wording used on ${used} of ${flags.length} flags; the rest kept the template.` };
  } catch (err) {
    return { flags, note: `AI wording failed (${err.message}); template sentences are shown.` };
  }
}
