import { RefObject, useEffect, useRef, useState } from 'react';

/** Rasterize our own inline SVG only; no remote images or user data enter the recording. */
export function ExerciseVideoExport({
  container,
  exerciseName,
  onRecording,
}: {
  container: RefObject<HTMLDivElement | null>;
  exerciseName: string;
  onRecording: (value: boolean) => void;
}) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  const cancelled = useRef(false);
  useEffect(
    () => () => {
      cancelled.current = true;
    },
    []
  );
  async function record() {
    cancelled.current = false;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      setNotice(
        'Video recording is not supported in this browser. Try desktop Chrome or Firefox.'
      );
      return;
    }
    const mimeType = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ].find((t) => MediaRecorder.isTypeSupported(t));
    if (!mimeType) {
      setNotice('This browser cannot export WebM.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const stream = canvas.captureStream(30),
      chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });
    setBusy(true);
    setNotice('Recording an 8-second draft. Keep this page open.');
    onRecording(true);
    let succeeded = false,
      started = false;
    try {
      recorder.start();
      started = true;
      const end = performance.now() + 8000;
      while (performance.now() < end && !cancelled.current) {
        const svg = container.current?.querySelector('svg');
        if (!svg) throw new Error('Open Motion first.');
        const clone = svg.cloneNode(true) as SVGElement;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', '1280');
        clone.setAttribute('height', '760');
        const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
          type: 'image/svg+xml',
        });
        const url = URL.createObjectURL(blob);
        try {
          const image = new Image();
          image.src = url;
          await image.decode();
          ctx.fillStyle = '#f5efe4';
          ctx.fillRect(0, 0, 1280, 900);
          ctx.drawImage(image, 0, 65, 1280, 760);
          ctx.fillStyle = '#223044';
          ctx.font = 'bold 32px sans-serif';
          ctx.fillText(`calathltx · ${exerciseName}`, 32, 47);
          ctx.font = '22px sans-serif';
          ctx.fillText(
            'DRAFT SCHEMATIC · Qualified coach review required before publication',
            32,
            870
          );
        } finally {
          URL.revokeObjectURL(url);
        }
        await new Promise((resolve) => setTimeout(resolve, 33));
      }
      succeeded = !cancelled.current;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Recording failed.');
    } finally {
      if (recorder.state !== 'inactive') recorder.stop();
      if (started) await stopped;
      stream.getTracks().forEach((track) => track.stop());
      if (succeeded) {
        const url = URL.createObjectURL(
          new Blob(chunks, { type: 'video/webm' })
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = `${exerciseName.replace(/[^a-z0-9]+/gi, '-')}-draft.webm`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setNotice(
          'Draft downloaded. Have a qualified coach review the visuals and narration before uploading to YouTube.'
        );
      }
      setBusy(false);
      onRecording(false);
    }
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="experience-button secondary text-xs"
        disabled={busy}
        onClick={record}
      >
        {busy ? 'Recording…' : 'Export 8-second video draft'}
      </button>
      <p role="status" className="text-xs">
        {notice}
      </p>
    </div>
  );
}
