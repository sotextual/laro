'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, LoaderCircle, Mic, Upload } from 'lucide-react';
import { CATALOG } from '@/lib/catalog';
import type { Category, Phrase } from '@/lib/types';
import { errorMessage } from './question';
import { Modal } from './ui';

export const CATEGORIES: Category[] = ['Lambing', 'Barkada', 'Family', 'Pop culture', 'Matchday'];
const MAX_RECORDING_MS = 30_000;

/** Records one short clip from the microphone and hands it over as a file. */
function useRecorder(onRecorded: (file: File) => void, onError: (message: string) => void) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null), microphone = useRef<MediaStream | null>(null);
  const limit = useRef<ReturnType<typeof setTimeout>>(undefined);

  function release() {
    clearTimeout(limit.current);
    microphone.current?.getTracks().forEach((track) => track.stop());
  }
  useEffect(() => () => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
    release();
  }, []);

  async function start() {
    onError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('Recording isn’t supported here. Upload an audio file instead.');
      microphone.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const active = new MediaRecorder(microphone.current), chunks: Blob[] = [];
      active.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      active.onstop = () => {
        const type = active.mimeType || 'audio/webm';
        onRecorded(new File(chunks, `voice-recording.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type }));
        setRecording(false);
        release();
      };
      active.start();
      recorder.current = active;
      setRecording(true);
      limit.current = setTimeout(() => active.stop(), MAX_RECORDING_MS);
    } catch (error) {
      const denied = error instanceof Error && error.name === 'NotAllowedError';
      onError(denied ? 'Microphone permission wasn’t granted. You can upload a recording instead.' : errorMessage(error));
    }
  }
  return { recording, toggle: () => (recording ? recorder.current?.stop() : void start()) };
}

/** Adds a phrase, or a voice recording to an existing one. Built-in phrases keep their wording and category. */
export function PhraseEditor({ phrase, onClose, onSave }: { phrase: Phrase | null; onClose: () => void; onSave: () => Promise<void> }) {
  const [audio, setAudio] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { recording, toggle } = useRecorder(setAudio, setError);
  const builtIn = !!phrase && CATALOG.some((entry) => entry.id === phrase.id);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recording) return;
    setSaving(true);
    setError('');
    const form = new FormData(event.currentTarget);
    if (audio) form.set('audio', audio);
    if (phrase && builtIn) {
      form.set('source', phrase.id);
      form.set('category', phrase.category); // a disabled select is left out of the form data
    } else if (phrase) form.set('id', phrase.id);
    try {
      const response = await fetch('/api/phrases', { method: 'POST', body: form }), body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error);
      await onSave();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={phrase ? 'Add your voice' : 'A new phrase for Hyung'} onClose={onClose}>
      <form className="phrase-form" onSubmit={save}>
        <label>Tagalog phrase<input name="phrase" required maxLength={180} defaultValue={phrase?.phrase} readOnly={builtIn} placeholder="Lambingin mo ako." /></label>
        <label>What it means<input name="meaning" required maxLength={240} defaultValue={phrase?.meaning} readOnly={builtIn} placeholder="Give me some affection." /></label>
        <label>When would you say it?<textarea name="context" required maxLength={1400} rows={3} defaultValue={phrase?.context} placeholder="The context Hyung needs to understand the moment." /></label>
        <label>Category<select name="category" disabled={builtIn} defaultValue={phrase?.category || 'Lambing'}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
        <div className="record-box">
          <div><b>Your voice, optional.</b><span>A short recording · up to 30 seconds</span></div>
          <div className="record-actions">
            <button type="button" className={`secondary-button ${recording ? 'recording' : ''}`} onClick={toggle}>
              {recording ? <><span className="record-dot" />Stop recording</> : <><Mic size={15} />Record</>}
            </button>
            <label className="upload-label"><Upload size={15} />Upload<input type="file" accept="audio/*" onChange={(event) => setAudio(event.target.files?.[0] || null)} /></label>
          </div>
          {audio && <small><Check size={13} />{audio.name} · {Math.round(audio.size / 1024)} KB</small>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={saving || recording}>
          {saving ? <LoaderCircle size={16} className="loading" /> : <Check size={16} />} {saving ? 'Saving…' : 'Save phrase'}
        </button>
      </form>
    </Modal>
  );
}
