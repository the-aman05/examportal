import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../api';
import Alert from '../../components/Alert';

export default function TeacherDashboard() {
  const [exams, setExams] = useState(null);
  const [error, setError] = useState('');
  const load = () => api('/exams').then(setExams).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const togglePublish = async (e) => {
    try { await api(`/exams/${e._id}`, { method: 'PUT', body: { isPublished: !e.isPublished } }); load(); }
    catch (err) { setError(err.message); }
  };
  const remove = async (e) => {
    if (!confirm(`Delete "${e.title}" and all its attempts?`)) return;
    try { await api(`/exams/${e._id}`, { method: 'DELETE' }); load(); } catch (err) { setError(err.message); }
  };

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div><h1>Exams</h1><p className="muted">Create exams from your question bank and track class performance.</p></div>
        <Link to="/teacher/exams/new" className="btn">+ New exam</Link>
      </div>
      <Alert>{error}</Alert>
      {exams?.length === 0 && <p className="muted">No exams yet. Add questions to your bank, then create an exam.</p>}
      {exams?.length > 0 && (
        <div className="table-wrap card">
          <table>
            <thead><tr><th>Title</th><th>Qs</th><th>Marks</th><th>Duration</th><th>Window</th><th>Attempts</th><th>Status</th><th /></tr></thead>
            <tbody>
              {exams.map((e) => (
                <tr key={e._id}>
                  <td><b>{e.title}</b>{e.createdBy?.name && <div className="small muted">{e.createdBy.name}</div>}</td>
                  <td>{e.questionCount}</td>
                  <td>{e.totalMarks} <span className="muted small">(pass {e.passMarks})</span></td>
                  <td>{e.duration} min</td>
                  <td className="small">{e.startAt || e.endAt ? <>{fmtDate(e.startAt)}<br />→ {fmtDate(e.endAt)}</> : 'Always open'}</td>
                  <td>{e.attemptCount}</td>
                  <td><button className={`tag ${e.isPublished ? 'tag-open' : 'tag-draft'}`} onClick={() => togglePublish(e)} title="Toggle">{e.isPublished ? 'published' : 'draft'}</button></td>
                  <td className="actions">
                    <Link to={`/teacher/exams/${e._id}/analytics`}>Analytics</Link>
                    <Link to={`/teacher/exams/${e._id}/edit`}>Edit</Link>
                    <button className="link danger" onClick={() => remove(e)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
