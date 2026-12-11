#!/usr/bin/env node
/**
 * Generates the natural-sounding voice files for the AI Calling demo page.
 *
 * Reads the sentences from
 *   frontend/src/modules/marketing/ai-calling/voiceDemoLines.json
 * and writes one MP3 per sentence to
 *   frontend/public/voice-demo/<lang>-<n>.mp3   (e.g. te-IN-1.mp3)
 *
 * Uses OpenAI's gpt-4o-mini-tts, which takes a speaking-style instruction so the
 * voice sounds warm and human rather than flat.
 *
 * Usage (from the repo root):
 *   OPENAI_API_KEY=sk-... node backend/scripts/generate-voice-demo.mjs
 *   OPENAI_API_KEY=sk-... VOICE=shimmer node backend/scripts/generate-voice-demo.mjs te-IN
 *
 * Optional env:
 *   VOICE  - OpenAI voice name (default "coral"; try "shimmer", "sage", "nova")
 *   MODEL  - TTS model (default "gpt-4o-mini-tts")
 * Optional argument: one language code to regenerate only that language.
 *
 * Run it once, listen to the files, then commit frontend/public/voice-demo/.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const linesFile = path.join(root, 'frontend/src/modules/marketing/ai-calling/voiceDemoLines.json');
const outDir = path.join(root, 'frontend/public/voice-demo');

const apiKey = process.env.OPENAI_API_KEY;
const voice = process.env.VOICE || 'coral';
const model = process.env.MODEL || 'gpt-4o-mini-tts';
const onlyLang = process.argv[2];

const LANGUAGE_NAMES = {
  'en-IN': 'Indian English',
  'hi-IN': 'Hindi',
  'te-IN': 'Telugu',
  'ta-IN': 'Tamil',
  'kn-IN': 'Kannada',
  'ml-IN': 'Malayalam',
};

const styleFor = (code) => `
You are Priya, a friendly young female education counsellor from Andhra Pradesh,
calling a student who enquired about a course. Speak natural, fluent
${LANGUAGE_NAMES[code] || code} with a native Indian accent.
Tone: warm, cheerful and genuinely interested, as if smiling while talking.
Pace: relaxed and conversational, with natural pauses; never robotic or rushed.
Let your voice rise slightly on questions and sound inviting.
`.trim();

if (!apiKey) {
  console.error('Set OPENAI_API_KEY first.');
  process.exit(1);
}

const languages = JSON.parse(await fs.readFile(linesFile, 'utf8'));
await fs.mkdir(outDir, { recursive: true });

for (const lang of languages) {
  if (onlyLang && lang.code !== onlyLang) continue;
  for (const [i, text] of lang.lines.entries()) {
    const file = path.join(outDir, `${lang.code}-${i + 1}.mp3`);
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        voice,
        input: text,
        instructions: styleFor(lang.code),
        response_format: 'mp3',
      }),
    });
    if (!res.ok) {
      console.error(`Failed ${lang.code} line ${i + 1}: ${res.status} ${await res.text()}`);
      process.exit(1);
    }
    await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
    console.log(`Wrote ${path.relative(root, file)}`);
  }
}
console.log('Done. Listen to the files, then commit frontend/public/voice-demo/.');
