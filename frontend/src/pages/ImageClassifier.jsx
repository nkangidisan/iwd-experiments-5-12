import { useEffect, useState } from 'react';
import api, { errorMessage } from '../services/api';
import Alert from '../components/Alert.jsx';
import FileUploader from '../components/FileUploader.jsx';

export default function ImageClassifier() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // create a local preview URL and free it when the file changes
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function upload() {
    const formData = new FormData();
    formData.append('image', file);          // the key must match request.files['image'] in Flask
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await api.post('/classify', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <p className="eyebrow">Experiment 8</p>
          <h1>Image scene detector</h1>
          <p className="sub">Upload a photo. Flask reads its colours with Pillow and guesses the type of scene.</p>
        </div>
      </div>

      <section className="cols">
        <div className="card">
          <FileUploader onSelect={(f) => { setFile(f); setResult(null); setError(''); }} />
          {preview && (
            <div className="preview">
              <img src={preview} alt="Selected" />
              <p className="muted">{file.name} &middot; {(file.size / 1024).toFixed(0)} KB</p>
            </div>
          )}
          <button className="btn" disabled={!file || loading} onClick={upload}>
            {loading ? 'Detecting...' : 'Detect scene'}
          </button>
          {error && <Alert type="error">{error}</Alert>}
        </div>

        <div className="card">
          <h2>Prediction</h2>
          {!result && <Alert>Pick an image on the left to see the detected scene.</Alert>}
          {result && (
            <div className="result">
              <div className="verdict image"><span className="verdict-label">{result.label}</span><span className="verdict-score">{Math.round(result.confidence * 100)}%</span></div>
              <table className="table">
                <tbody>
                  <tr><td>Size</td><td>{result.width} x {result.height} px ({result.format})</td></tr>
                  <tr><td>Average colour (RGB)</td><td>
                    <span className="swatch" style={{ background: `rgb(${result.features.mean_rgb.join(',')})` }} />
                    {result.features.mean_rgb.join(', ')}</td></tr>
                  <tr><td>Brightness</td><td>{result.features.brightness}</td></tr>
                  <tr><td>Saturation</td><td>{result.features.saturation}</td></tr>
                </tbody>
              </table>
              <p className="muted">Colour-feature baseline (Pillow). MongoDB id: {result.id}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
