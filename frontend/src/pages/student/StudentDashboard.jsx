import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../api';
import Alert from '../../components/Alert';

function status(exam) {
  const now = Date.now();
  if (exam.attempt?.status === 'submitted') return 'done';
  if (exam.attempt?.status === 'in-progress') return 'resume';
  if (exam.startAt && now < new Date(exam.startAt)) return 'upcoming';
  if (exam.endAt && now > new Date(exam.endAt)) return 'closed';
  return 'open';
}

export default function StudentDashboard() {
  const [exams, setExams] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api('/exams').then(setExams).catch((e) => setError(e.message)); }, []);

  return (
    <div className="stack-lg">
      <div><h1>Available exams</h1><p className="muted">Each exam can be attempted once. The timer starts when you click Start.</p></div>
      <Alert>{error}</Alert>
      {exams && exams.length === 0 && <p className="muted">No exams published yet.</p>}
      <div className="grid">
        {exams?.map((e) => {
          const s = status(e);
          return (
            <div key={e._id} className="card exam-card">
              <div className="row-between"><h3>{e.title}</h3><span className={`tag tag-${s}`}>{s}</span></div>
              <p className="muted small">{e.description}</p>
              <div className="meta">
                <span>⏱ {e.duration} min</span><span>★ {e.totalMarks} marks</span><span>Pass {e.passMarks}</span>
              </div>
              {(e.startAt || e.endAt) && <p className="small muted">Window: {fmtDate(e.startAt)} → {fmtDate(e.endAt)}</p>}
              <p className="small muted">By {e.createdBy?.name}</p>
              {s === 'open' && <Link className="btn" to={`/exam/${e._id}`}>Start exam</Link>}
              {s === 'resume' && <Link className="btn warn" to={`/exam/${e._id}`}>Resume</Link>}
              {s === 'done' && <Link className="btn ghost" to={`/result/${e.attempt._id}`}>View result · {e.attempt.score}/{e.attempt.totalMarks}</Link>}
              {(s === 'upcoming' || s === 'closed') && <button className="btn" disabled>{s === 'upcoming' ? 'Not started' : 'Closed'}</button>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
