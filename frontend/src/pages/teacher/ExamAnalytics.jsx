import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate } from '../../api';
import Alert from '../../components/Alert';

const LABELS = ['0–10', '10–20', '20–30', '30–40', '40–50', '50–60', '60–70', '70–80', '80–90', '90–100'];

export default function ExamAnalytics() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/analytics/exam/${id}`).then(setD).catch((e) => setError(e.message)); }, [id]);

  if (error) return <Alert>{error}</Alert>;
  if (!d) return <p className="muted">Crunching numbers…</p>;

  const { exam, summary, distribution, questionStats, students } = d;
  const buckets = LABELS.map((label, i) => ({ label, count: distribution.find((b) => b._id === i * 10)?.count || 0 }));
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="stack-lg">
      <div>
        <Link to="/teacher" className="small">← Exams</Link>
        <h1>{exam.title}</h1>
        <p className="muted">{exam.totalMarks} marks · pass at {exam.passMarks} · {exam.duration} min</p>
      </div>

      <div className="stats">
        <div className="stat"><span>Attempts</span><b>{summary.attempts}</b></div>
        <div className="stat"><span>Average</span><b>{summary.average}<small>/{exam.totalMarks}</small></b></div>
        <div className="stat"><span>Highest</span><b>{summary.highest}</b></div>
        <div className="stat"><span>Lowest</span><b>{summary.lowest}</b></div>
        <div className="stat accent"><span>Pass %</span><b>{summary.passPercentage}%</b></div>
      </div>

      {summary.attempts === 0 ? <p className="muted">No submissions yet.</p> : (
        <>
          <div className="card">
            <h2>Score distribution (%)</h2>
            <div className="bars">
              {buckets.map((b) => (
                <div key={b.label} className="bar-col" title={`${b.count} student(s)`}>
                  <span className="bar-n">{b.count || ''}</span>
                  <div className="bar" style={{ height: `${(b.count / maxCount) * 100}%` }} />
                  <span className="bar-l">{b.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Question accuracy <span className="muted small">(hardest first)</span></h2>
            {questionStats.map((q) => (
              <div key={q.questionId} className="acc-row">
                <span className="acc-text">{q.text}</span>
                <div className="acc-track"><div className="acc-fill" style={{ width: `${q.accuracy}%` }} /></div>
                <span className="acc-n">{q.accuracy}%</span>
              </div>
            ))}
          </div>

          <div className="card table-wrap">
            <h2>Students</h2>
            <table>
              <thead><tr><th>#</th><th>Name</th><th>Score</th><th>%</th><th>Result</th><th>Submitted</th><th /></tr></thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.attemptId}>
                    <td>{i + 1}</td>
                    <td>{s.name}<div className="small muted">{s.email}</div></td>
                    <td>{s.score}</td>
                    <td>{s.percentage}%</td>
                    <td><span className={`tag ${s.passed ? 'tag-done' : 'tag-closed'}`}>{s.passed ? 'Pass' : 'Fail'}</span></td>
                    <td className="small">{fmtDate(s.submittedAt)}{s.autoSubmitted && <div className="muted">auto</div>}</td>
                    <td><Link to={`/result/${s.attemptId}`}>Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
