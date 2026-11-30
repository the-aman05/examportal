import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate } from '../api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

export default function Result() {
  const { attemptId } = useParams();
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/attempts/${attemptId}`).then(setA).catch((e) => setError(e.message));
  }, [attemptId]);

  if (error) return <Alert>{error}</Alert>;
  if (!a) return <p className="muted">Loading result…</p>;

  const correct = a.answers.filter((x) => x.isCorrect).length;
  const skipped = a.answers.filter((x) => x.selected === null).length;

  return (
    <div className="stack-lg">
      <div className={`result-hero card ${a.passed ? 'pass' : 'fail'}`}>
        <div>
          <p className="eyebrow">{a.exam?.title}</p>
          <h1>{a.passed ? 'Passed' : 'Not passed'}</h1>
          <p className="muted">
            {user.role !== 'student' && <>{a.student.name} · </>}
            Submitted {fmtDate(a.submittedAt)}{a.autoSubmitted && ' · auto-submitted'}
          </p>
        </div>
        <div className="score-ring">
          <span className="big">{a.score}<small>/{a.totalMarks}</small></span>
          <span className="muted">{a.percentage}%</span>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span>Correct</span><b>{correct}</b></div>
        <div className="stat"><span>Wrong</span><b>{a.answers.length - correct - skipped}</b></div>
        <div className="stat"><span>Skipped</span><b>{skipped}</b></div>
        <div className="stat"><span>Pass mark</span><b>{a.exam?.passMarks}</b></div>
      </div>

      <h2>Answer review</h2>
      {a.answers.map((ans, i) => {
        const q = ans.question;
        if (!q) return null;
        return (
          <div key={i} className={`card review ${ans.isCorrect ? 'ok' : ans.selected === null ? 'skip' : 'bad'}`}>
            <div className="row-between">
              <b>Q{i + 1}. {q.text}</b>
              <span className="pill">{ans.marksAwarded}/{q.marks}</span>
            </div>
            <ul className="opts-review">
              {q.options.map((o, j) => (
                <li key={j} className={j === q.correctIndex ? 'correct' : j === ans.selected ? 'chosen' : ''}>
                  {o}
                  {j === q.correctIndex && <em> ✓ correct</em>}
                  {j === ans.selected && j !== q.correctIndex && <em> ✗ your answer</em>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <Link to={user.role === 'student' ? '/student/history' : '/teacher'} className="btn ghost">← Back</Link>
    </div>
  );
}
