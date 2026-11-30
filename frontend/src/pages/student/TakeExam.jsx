import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import Timer from '../../components/Timer';
import Alert from '../../components/Alert';

export default function TakeExam() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [started, setStarted] = useState(false);
  const submitting = useRef(false);
  const storeKey = session && `attempt:${session.attemptId}`;

  const start = async () => {
    setError('');
    try {
      const d = await api(`/attempts/start/${examId}`, { method: 'POST' });
      d.offset = new Date(d.serverTime).getTime() - Date.now(); // clock skew
      setSession(d);
      setStarted(true);
      try { setAnswers(JSON.parse(localStorage.getItem(`attempt:${d.attemptId}`)) || {}); } catch { /* ignore */ }
    } catch (e) { setError(e.message); }
  };

  // Persist answers locally so a refresh doesn't lose them (submitted once, at the end)
  useEffect(() => {
    if (storeKey) try { localStorage.setItem(storeKey, JSON.stringify(answers)); } catch { /* ignore */ }
  }, [answers, storeKey]);

  const submit = useCallback(async (auto = false) => {
    if (submitting.current || !session) return;
    submitting.current = true;
    try {
      const r = await api(`/attempts/${session.attemptId}/submit`, { method: 'POST', body: { answers, auto } });
      try { localStorage.removeItem(`attempt:${session.attemptId}`); } catch { /* ignore */ }
      navigate(`/result/${r.attemptId}`, { replace: true });
    } catch (e) {
      if (e.status === 409) return navigate('/student/history', { replace: true });
      submitting.current = false;
      setError(e.message);
    }
  }, [answers, session, navigate]);

  // Warn before leaving mid-exam
  useEffect(() => {
    if (!session) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [session]);

  if (!started) {
    return (
      <div className="card auth-card stack">
        <h1>Ready to begin?</h1>
        <ul className="rules">
          <li>The countdown starts as soon as you press Start and keeps running if you leave.</li>
          <li>Questions appear in a random order unique to you.</li>
          <li>Answers are submitted <b>once</b>. When time runs out they're submitted automatically.</li>
        </ul>
        <Alert>{error}</Alert>
        <button className="btn" onClick={start}>Start exam</button>
        <button className="btn ghost" onClick={() => navigate('/student')}>Back</button>
      </div>
    );
  }

  const qs = session.questions;
  const q = qs[current];
  const answered = Object.keys(answers).length;

  return (
    <div className="exam-layout">
      <section className="stack">
        <div className="exam-head card">
          <div><p className="eyebrow">{session.exam.title}</p><b>Question {current + 1} of {qs.length}</b></div>
          <Timer expiresAt={session.expiresAt} offset={session.offset} onExpire={() => submit(true)} />
        </div>
        <Alert>{error}</Alert>
        <div className="card question">
          <div className="row-between"><h2>{q.text}</h2><span className="pill">{q.marks} mk</span></div>
          <div className="options">
            {q.options.map((o, i) => (
              <label key={i} className={`option ${answers[q._id] === i ? 'selected' : ''}`}>
                <input type="radio" name={q._id} checked={answers[q._id] === i} onChange={() => setAnswers({ ...answers, [q._id]: i })} />
                <span className="opt-key">{String.fromCharCode(65 + i)}</span> {o}
              </label>
            ))}
          </div>
          <div className="row-between">
            <button className="btn ghost" disabled={current === 0} onClick={() => setCurrent(current - 1)}>← Previous</button>
            {answers[q._id] !== undefined && (
              <button className="btn ghost sm" onClick={() => { const n = { ...answers }; delete n[q._id]; setAnswers(n); }}>Clear</button>
            )}
            {current < qs.length - 1
              ? <button className="btn" onClick={() => setCurrent(current + 1)}>Next →</button>
              : <button className="btn warn" onClick={() => setConfirming(true)}>Finish</button>}
          </div>
        </div>
      </section>

      <aside className="card palette">
        <b>Navigator</b>
        <p className="small muted">{answered}/{qs.length} answered</p>
        <div className="palette-grid">
          {qs.map((x, i) => (
            <button key={x._id} className={`pal ${i === current ? 'cur' : ''} ${answers[x._id] !== undefined ? 'ans' : ''}`} onClick={() => setCurrent(i)}>{i + 1}</button>
          ))}
        </div>
        <button className="btn warn full" onClick={() => setConfirming(true)}>Submit exam</button>
      </aside>

      {confirming && (
        <div className="modal-bg" onClick={() => setConfirming(false)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h2>Submit exam?</h2>
            <p>You've answered {answered} of {qs.length} questions. You can't change answers after submitting.</p>
            <div className="row-between">
              <button className="btn ghost" onClick={() => setConfirming(false)}>Keep going</button>
              <button className="btn warn" onClick={() => submit(false)}>Submit now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
