"use client";

import { useEffect, useMemo, useRef, useState } from 'react';

type LanguageOption = { code: string; name: string };

const COMMON_LANGS: LanguageOption[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh-CN', name: 'Chinese (Simplified)' },
  { code: 'zh-TW', name: 'Chinese (Traditional)' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'bn', name: 'Bengali' },
  { code: 'ta', name: 'Tamil' },
  { code: 'tr', name: 'Turkish' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'pl', name: 'Polish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
];

export default function HomePage() {
  const [text, setText] = useState<string>('Hello! Type any text and choose a language.');
  const [lang, setLang] = useState<string>('en');
  const [slow, setSlow] = useState<boolean>(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('speech.mp3');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const linkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    return () => { if (audioUrl) URL.revokeObjectURL(audioUrl); };
  }, [audioUrl]);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      if (!text.trim()) throw new Error('Please enter some text');
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, slow }),
      });
      if (!resp.ok) throw new Error(`TTS failed (${resp.status})`);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      const safeBase = text.slice(0, 32).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'speech';
      setFileName(`${safeBase}-${lang}.mp3`);
    } catch (e: any) {
      setError(e?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const onDownload = () => {
    if (!audioUrl) return;
    const a = linkRef.current ?? document.createElement('a');
    a.href = audioUrl;
    a.download = fileName;
    a.click();
  };

  const langOptions = useMemo(() => COMMON_LANGS, []);

  return (
    <div className="container">
      <div className="header">
        <div>
          <div className="title">Universal Text-to-Speech</div>
          <div className="muted">Supports many languages via Google TTS</div>
        </div>
        <span className="badge">MP3</span>
      </div>

      <div className="card grid">
        <textarea
          className="textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to synthesize..."
        />

        <div className="row">
          <select
            className="select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Language"
          >
            {langOptions.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.code})</option>
            ))}
          </select>

          <label className="row" style={{ alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={slow}
              onChange={(e) => setSlow(e.target.checked)}
              style={{ marginRight: 8 }}
            />
            Slow
          </label>

          <button className="button" onClick={onGenerate} disabled={loading}>
            {loading ? 'Generating…' : 'Generate & Play'}
          </button>

          <button className="button secondary" onClick={onDownload} disabled={!audioUrl}>
            Download MP3
          </button>
        </div>

        {error && (
          <div style={{ color: 'var(--danger)' }}>{error}</div>
        )}

        {audioUrl && (
          <div className="footer">
            <audio className="audio" controls src={audioUrl} />
          </div>
        )}

        {/* hidden link for programmatic download */}
        <a ref={linkRef} style={{ display: 'none' }} href={audioUrl || '#'} download={fileName}>
          download
        </a>
      </div>
    </div>
  );
}
