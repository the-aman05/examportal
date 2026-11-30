import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api';
import Alert from '../../components/Alert';

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time
const toLocal = (d) => {
  if (!d) return '';
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export default function ExamForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [bank, setBank] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', duration: 30, passMarks: 0, startAt: '', endAt: '', isPublished: false });
  const [selected, setSelected] = useState([]);
  const [subject, setSubject] = useState('');
  const [error, setError] = useState('');
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    api('/questions').then(setBank).catch((e) => setError(e.message));
    if (id) {
      api(`/exams/${id}`).then((e) => {
        setForm({ title: e.title, description: e.description, duration: e.duration, passMarks: e.passMarks,
          startAt: toLocal(e.startAt), endAt: toLocal(e.endAt), isPublished: e.isPublished });
        setSelected(e.questions.map((q) => q._id));
      }).catch((e) => setError(e.message));
      api('/exams').then((list) => setLocked((list.find((x) => x._id === id)?.attemptCount || 0) > 0)).catch(() => {});
    }
  }, [id]);

  const subjects = useMemo(() => [...new Set(bank.map((q) => q.subject))], [bank]);
  const total = useMemo(() => bank.filter((q) => selected.includes(q._id)).reduce((s, q) => s + q.marks, 0), [bank, selected]);
  const visible = bank.filter((q) => !subject || q.subject === subject);
  const toggle = (qid) => !locked && setSelected((s) => (s.includes(qid) ? s.filter((x) => x !== qid) : [...s, qid]));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = {
      ...form,
      duration: Number(form.duration),
      passMarks: Number(form.passMarks),
      startAt: form.startAt ? new Date(form.startAt).toISOString() : null,
      endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
    };
    if (!locked) body.questions = selected;
    else delete body.duration;
    try {
      if (id) await api(`/exams/${id}`, { method: 'PUT', body });
      else await api('/exams', { method: 'POST', body });
      navigate('/teacher');
    } catch (err) { setError(err.message); }
  };

  return (
    <form className="two-col" onSubmit={save}>
      <div className="card stack sticky">
        <h2>{id ? 'Edit exam' : 'New exam'}</h2>
        <Alert>{error}</Alert>
        {locked && <Alert type="info">Students have attempted this exam — questions and duration are locked.</Alert>}
        <label>Title<input required value={form.title} onChange={set('title')} /></label>
        <label>Description<textarea rows={2} value={form.description} onChange={set('description')} /></label>
        <div className="row3">
          <label>Duration (min)<input type="number" min={1} required disabled={locked} value={form.duration} onChange={set('duration')} /></label>
          <label>Pass marks<input type="number" min={0} max={total} required value={form.passMarks} onChange={set('passMarks')} /></label>
          <label>Total<input value={total} disabled /></label>
        </div>
        <label>Opens at <span className="muted small">(optional)</span><input type="datetime-local" value={form.startAt} onChange={set('startAt')} /></label>
        <label>Closes at <span className="muted small">(optional)</span><input type="datetime-local" value={form.endAt} onChange={set('endAt')} /></label>
        <label className="check"><input type="checkbox" checked={form.isPublished} onChange={set('isPublished')} /> Publish (visible to students)</label>
        <p className="small muted">{selected.length} questions selected · {total} marks</p>
        <button className="btn">{id ? 'Save exam' : 'Create exam'}</button>
      </div>

      <section className="stack">
        <div className="row-between">
          <h1>Pick questions</h1>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {bank.length === 0 && <p className="muted">Your question bank is empty — add some questions first.</p>}
        {visible.map((q) => (
          <label key={q._id} className={`card pick ${selected.includes(q._id) ? 'picked' : ''} ${locked ? 'locked' : ''}`}>
            <input type="checkbox" checked={selected.includes(q._id)} onChange={() => toggle(q._id)} disabled={locked} />
            <div>
              <b>{q.text}</b>
              <div className="meta small"><span className="pill">{q.subject}</span><span className="pill">{q.difficulty}</span><span className="pill">{q.marks} mk</span></div>
            </div>
          </label>
        ))}
      </section>
    </form>
  );
}
