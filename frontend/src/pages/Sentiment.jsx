import { useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';
import Alert from '../components/Alert.jsx';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export default function Sentiment() {
  const [text, setText] = useState('');
  const [source, setSource] = useState('typed');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);

  // Experiment 9: set up browser speech recognition once, if the browser supports it
  useEffect(() => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = 'en-IN';
    rec.interimResults = true;
    rec.onresult = (event) => {
      const said = Array.from(event.results).map((r) => r[0].transcript).join('');
      setText(said);
      setSource('speech');
    };
    rec.onerror = (e) => {
      const reasons = {
        'not-allowed': 'Microphone access was blocked. Allow the microphone for this site and try again.',
        'no-speech': 'No speech was heard. Click Speak and talk a little closer to the microphone.',
        'network': 'Speech recognition needs an internet connection.',
      };
      setError(reasons[e.error] || `Speech error: ${e.error}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognition.current = rec;
  }, []);

  function toggleMic() {
    if (!recognition.current) return;
    if (listening) { recognition.current.stop(); return; }
    setError('');
    recognition.current.start();
    setListening(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) { setError('Please write or say a sentence first.'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await api.post('/sentiment', { text, source });
      setResult(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const width = (v) => ({ width: `${Math.round(v * 100)}%` });
  const examples = ['The canteen food today was delicious', 'The bus was late again and I missed my class', 'The library opens at nine in the morning'];

  return (
    <>
      <div className="head">
        <div>
          <p className="eyebrow">Experiments 5, 6 and 9</p>
          <h1>Text mood checker</h1>
          <p className="sub">Type or speak a sentence. Flask scores it with VADER and saves the result in MongoDB.</p>
        </div>
      </div>

      <section className="cols">
        <form className="card" onSubmit={handleSubmit}>
          <label className="label" htmlFor="text">Your sentence</label>
          <textarea id="text" rows="5" value={text} maxLength={1000}
            onChange={(e) => { setText(e.target.value); setSource('typed'); }}
            placeholder="Write something about your day..." />
          <div className="row">
            <span className="muted">{text.length} / 1000 characters, input: {source}</span>
          </div>
          <div className="row">
            <button className="btn" type="submit" disabled={loading}>{loading ? 'Checking...' : 'Check mood'}</button>
            {SpeechRecognition
              ? <button type="button" className={`btn outline ${listening ? 'rec' : ''}`} onClick={toggleMic}>
                  {listening ? 'Stop recording' : 'Use voice'}
                </button>
              : <span className="muted">Voice input is not available in this browser</span>}
          </div>
          <div className="chips">
            <span className="muted">Try:</span>
            {examples.map((x) => <button type="button" key={x} className="chip" onClick={() => { setText(x); setSource('typed'); }}>{x}</button>)}
          </div>
          {error && <Alert type="error">{error}</Alert>}
        </form>

        <div className="card">
          <h2>Result</h2>
          {!result && !loading && <Alert>Your result will show here.</Alert>}
          {loading && <Alert>Waiting for the Flask API...</Alert>}
          {result && (
            <div className="result">
              <div className={`verdict ${result.label}`}>
                <span className="verdict-label">{result.label}</span>
                <span className="verdict-score">{result.score > 0 ? '+' : ''}{result.score}</span>
              </div>
              <p className="muted">Compound score from -1 to +1. Confidence {Math.round(result.confidence * 100)}%.</p>
              {[['pos', 'Positive words'], ['neu', 'Neutral words'], ['neg', 'Negative words']].map(([k, name]) => (
                <div className="meter" key={k}>
                  <span>{name}</span>
                  <div className="track"><div className={`fill ${k}`} style={width(result.detail[k])} /></div>
                  <b>{Math.round(result.detail[k] * 100)}%</b>
                </div>
              ))}
              <p className="muted small">MongoDB id: {result.id}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
