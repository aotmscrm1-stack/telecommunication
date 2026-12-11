import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FaMicrophoneLines, FaPlay, FaStop } from 'react-icons/fa6';
import voiceDemoLines from './voiceDemoLines.json';

/**
 * Demo of the upcoming AI voice agent, speaking a sample counselling call in
 * several languages with a live caption.
 *
 * Audio: each line plays a pre-recorded natural voice file from
 *   public/voice-demo/<lang>-<n>.mp3   (e.g. te-IN-1.mp3, te-IN-2.mp3)
 * generated once with a neural TTS service (see
 * backend/scripts/generate-voice-demo.js). If a file is missing, the line falls
 * back to the browser's built-in speech voice so the demo still works.
 */

const LANGUAGES = voiceDemoLines;

const BARS = Array.from({ length: 32 }, (_, i) => i);

const hasSpeech = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(voices, code) {
  const lang = code.toLowerCase();
  const base = lang.split('-')[0];
  const exact = voices.filter((v) => v.lang?.toLowerCase().replace('_', '-') === lang);
  const loose = voices.filter((v) => v.lang?.toLowerCase().startsWith(base));
  const pool = exact.length ? exact : loose;
  // Prefer natural/online voices when the browser offers them.
  return pool.find((v) => /google|natural|neural|online/i.test(v.name)) || pool[0] || null;
}

export default function VoiceAgentDemo() {
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [langIdx, setLangIdx] = useState(0);
  const [caption, setCaption] = useState('Tap play to hear the AI agent speak');
  const [missing, setMissing] = useState(false);
  const runId = useRef(0);

  useEffect(() => {
    if (!hasSpeech()) return undefined;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    runId.current += 1;
    if (audioRef.current) { try { audioRef.current.pause(); } catch (_) {} audioRef.current = null; }
    if (hasSpeech()) window.speechSynthesis.cancel();
    setSpeaking(false);
    setMissing(false);
  }, []);

  const audioRef = useRef(null);

  const playFile = (src, id) => new Promise((resolve) => {
    const audio = new Audio(src);
    audioRef.current = audio;
    let started = false;
    audio.onplaying = () => { started = true; };
    audio.onended = () => resolve(id === runId.current ? 'ok' : 'stopped');
    audio.onerror = () => resolve(started ? (id === runId.current ? 'ok' : 'stopped') : 'missing');
    audio.play().catch(() => resolve('missing'));
  });

  const speakLine = async (text, code, id, lineNo) => {
    if (id !== runId.current) return false;
    setCaption(text);
    setMissing(false);
    const result = await playFile(`/voice-demo/${code}-${lineNo}.mp3`, id);
    if (result === 'ok') return true;
    if (result === 'stopped') return false;
    return speakWithBrowser(text, code, id);
  };

  const speakWithBrowser = (text, code, id) => new Promise((resolve) => {
    if (id !== runId.current || !hasSpeech()) return resolve(false);
    const voice = pickVoice(voices, code);
    setCaption(text);
    setMissing(!voice);
    if (!voice) {
      // No voice installed for this language: show the caption for a moment.
      setTimeout(() => resolve(id === runId.current), 2600);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang || code;
    u.rate = 0.98;
    u.pitch = 1.05;
    u.onend = () => resolve(id === runId.current);
    u.onerror = () => resolve(id === runId.current);
    window.speechSynthesis.speak(u);
  });

  const play = async (startIdx = 0, onlyOne = false) => {
    stop();
    const id = runId.current;
    setSpeaking(true);
    const order = onlyOne ? [startIdx] : LANGUAGES.map((_, i) => (startIdx + i) % LANGUAGES.length);
    for (const i of order) {
      if (id !== runId.current) return;
      setLangIdx(i);
      for (const [n, line] of LANGUAGES[i].lines.entries()) {
        const ok = await speakLine(line, LANGUAGES[i].code, id, n + 1);
        if (!ok) return;
      }
    }
    if (id === runId.current) {
      setSpeaking(false);
      setMissing(false);
      setCaption('Tap play to hear it again, or pick a language');
    }
  };

  const active = LANGUAGES[langIdx];

  return (
    <div className="mt-8 mx-auto max-w-xl rounded-2xl bg-white/85 backdrop-blur border border-slate-200 shadow-lg shadow-slate-200/60 p-4 text-left">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (speaking ? stop() : play(langIdx))}
          className="relative w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          aria-label={speaking ? 'Stop voice demo' : 'Play voice demo'}
        >
          {speaking && (
            <motion.span
              className="absolute inset-0 rounded-xl border-2 border-indigo-400"
              animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            />
          )}
          {speaking ? <FaStop className="w-4 h-4" /> : <FaPlay className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 flex items-center justify-center gap-[3px] h-10" aria-hidden="true">
          {BARS.map((i) => (
            <motion.span
              key={i}
              className="w-[3px] rounded-full bg-gradient-to-t from-sky-500 to-orange-400"
              animate={
                speaking && !missing
                  ? { height: ['18%', `${40 + ((i * 37) % 58)}%`, '18%'] }
                  : { height: `${14 + ((i * 13) % 14)}%` }
              }
              transition={
                speaking && !missing
                  ? { duration: 0.45 + (i % 5) * 0.09, repeat: Infinity, ease: 'easeInOut', delay: (i % 7) * 0.04 }
                  : { duration: 0.4 }
              }
            />
          ))}
        </div>

        <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
          <FaMicrophoneLines className={speaking ? 'text-indigo-500' : 'text-slate-400'} />
          {speaking ? `Speaking ${active.label}` : 'AI agent'}
        </div>
      </div>

      <div className="mt-3 min-h-[44px] rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-sm text-slate-700" aria-live="polite">
        {caption}
        {missing && speaking && (
          <span className="block text-[11px] text-amber-600 mt-0.5">
            No {active.label} voice installed on this device, showing text only
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {LANGUAGES.map((l, i) => {
          const isActive = speaking && i === langIdx;
          return (
            <button
              key={l.code}
              type="button"
              onClick={() => play(i, true)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-transparent shadow'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              {l.label}
            </button>
          );
        })}
        <span className="ml-auto text-[10px] text-slate-400">Sample voice demo</span>
      </div>
    </div>
  );
}
