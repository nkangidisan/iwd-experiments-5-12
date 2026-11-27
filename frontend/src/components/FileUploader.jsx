import { useRef, useState } from 'react';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_MB = 5;

// File picker with drag and drop, type/size checks and a preview.
export default function FileUploader({ onSelect }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState('');

  function pick(file) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return setProblem('Only JPG, PNG or WEBP images can be uploaded.');
    if (file.size > MAX_MB * 1024 * 1024) return setProblem(`That file is bigger than ${MAX_MB} MB.`);
    setProblem('');
    onSelect(file);
  }

  return (
    <div
      className={`drop ${over ? 'over' : ''}`}
      onClick={() => input.current.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
    >
      <input ref={input} type="file" accept={TYPES.join(',')} hidden onChange={(e) => pick(e.target.files[0])} />
      <p className="drop-title">Drag a photo here, or click to browse</p>
      <p className="drop-note">JPG, PNG or WEBP, max {MAX_MB} MB</p>
      {problem && <p className="field-error">{problem}</p>}
    </div>
  );
}
