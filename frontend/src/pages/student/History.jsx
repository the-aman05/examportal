import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../api';
import Alert from '../../components/Alert';

export default function History() {
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/attempts/mine').then(setList).catch((e) => setError(e.message)); }, []);

  const avg = list?.length ? (list.reduce((s, a) => s + a.percentage, 0) / list.length).toFixed(1) : 0;

  return (
    <div className="stack-lg">
      <h1>Attempt history</h1>
      <Alert>{error}</Alert>
      {list && (
        <div className="stats">
          <div className="stat"><span>Exams taken</span><b>{list.length}</b></div>
          <div className="stat"><span>Passed</span><b>{list.filter((a) => a.passed).length}</b></div>
          <div className="stat"><span>Average</span><b>{avg}%</b></div>
        </div>
      )}
      {list?.length === 0 && <p className="muted">You haven't attempted any exams yet.</p>}
      {list?.length > 0 && (
        <div className="table-wrap card">
          <table>
            <thead><tr><th>Exam</th><th>Score</th><th>%</th><th>Result</th><th>Submitted</th><th /></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a._id}>
                  <td>{a.exam?.title || '(deleted exam)'}</td>
                  <td>{a.score}/{a.totalMarks}</td>
                  <td>{a.percentage}%</td>
                  <td><span className={`tag ${a.passed ? 'tag-done' : 'tag-closed'}`}>{a.passed ? 'Pass' : 'Fail'}</span></td>
                  <td>{fmtDate(a.submittedAt)}</td>
                  <td><Link to={`/result/${a._id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
