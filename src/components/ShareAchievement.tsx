import { useState } from 'react';

export function ShareAchievement({
  text,
  url,
  label = 'Share',
}: {
  text: string;
  url?: string;
  label?: string;
}) {
  const [notice, setNotice] = useState('');
  const [fallback, setFallback] = useState(false);
  const shareUrl = url || `${window.location.origin}/?mode=site#vanner`;
  async function share() {
    setNotice('');
    setFallback(false);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'calathltx', text, url: shareUrl });
        setNotice('Shared.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
        setNotice('Copied. Paste into your social app.');
      } else setFallback(true);
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) setFallback(true);
    }
  }
  function download() {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.fillStyle = '#172534';
    c.fillRect(0, 0, 1080, 1080);
    c.fillStyle = '#e78d62';
    c.font = 'bold 54px sans-serif';
    c.fillText('calathltx · 15 minutes', 80, 155);
    c.fillStyle = '#ffffff';
    c.font = 'bold 60px sans-serif';
    let line = '',
      y = 330;
    for (const word of text.split(' ')) {
      if (c.measureText(`${line} ${word}`).width > 900 && line) {
        c.fillText(line, 80, y);
        y += 85;
        line = word;
      } else line += `${line ? ' ' : ''}${word}`;
    }
    c.fillText(line, 80, y);
    c.font = '30px sans-serif';
    c.fillStyle = '#c9d0d7';
    c.fillText('Train together. Grow together.', 80, 920);
    c.font = '20px sans-serif';
    c.fillText(shareUrl, 80, 980, 920);
    const a = document.createElement('a');
    a.download = 'calathltx-achievement.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
    setNotice(
      'Card downloaded. Include the invitation link when posting a challenge.'
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-xs text-[var(--text-muted)]">
        Preview: {text} No friends’ names, photos or health information are
        included.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="experience-button" onClick={share}>
          {label}
        </button>
        <button
          type="button"
          className="experience-button secondary"
          onClick={download}
        >
          Download share card
        </button>
      </div>
      {fallback && (
        <label className="block text-sm">
          Copy this message
          <textarea
            className="experience-input"
            readOnly
            value={`${text}\n${shareUrl}`}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
      <p role="status" className="text-xs">
        {notice}
      </p>
    </div>
  );
}
