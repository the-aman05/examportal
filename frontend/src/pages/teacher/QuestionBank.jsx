import { useEffect, useState } from 'react';
import { api } from '../../api';
import Alert from '../../components/Alert';

const blank = { text: '', options: ['', '', '', ''], correctIndex: 0, marks: 1, subject: 'General', difficulty: 'medium' };

export default function QuestionBank() {
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [filter, setFilter] = useState({ subject: '', search: '' });
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = () => {
    const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
    api(`/questions?${qs}`).then(setQuestions).catch((e) => setMsg({ type: 'error', text: e.message }));
    api('/questions/subjects').then(setSubjects).catch(() => {});
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [filter]);

  const setOpt = (i, v) => setForm({ ...form, options: form.options.map((o, j) => (j === i ? v : o)) });
  const addOpt = () => form.options.length < 6 && setForm({ ...form, options: [...form.options, ''] });
  const delOpt = (i) => {
    if (form.options.length <= 2) return;
    const options = form.options.filter((_, j) => j !== i);
    const correctIndex = form.correctIndex === i ? 0 : form.correctIndex > i ? form.correctIndex - 1 : form.correctIndex;
    setForm({ ...form, options, correctIndex });
  };

  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, options: form.options.map((o) => o.trim()), marks: Number(form.marks) };
    if (body.options.some((o) => !o)) return setMsg({ type: 'error', text: 'Fill in every option (or remove empty ones).' });
    try {
      if (editingId) await api(`/questions/${editingId}`, { method: 'PUT', body });
      else await api('/questions', { method: 'POST', body });
      setMsg({ type: 'success', text: editingId ? 'Question updated' : 'Question added' });
      setForm({ ...blank, subject: form.subject }); setEditingId(null); load();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  const edit = (q) => {
    setEditingId(q._id);
    setForm({ text: q.text, options: [...q.options], correctIndex: q.correctIndex, marks: q.marks, subject: q.subject, difficulty: q.difficulty });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const remove = async (q) => {
    if (!confirm('Delete this question?')) return;
    try { await api(`/questions/${q._id}`, { method: 'DELETE' }); load(); } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  return (
    <div className="two-col">
      <form className="card stack sticky" onSubmit={save}>
        <h2>{editingId ? 'Edit question' : 'Add question'}</h2>
        <Alert type={msg.type}>{msg.text}</Alert>
        <label>Question<textarea required rows={3} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></label>
        <div className="stack-sm">
          <span className="label">Options <span className="muted small">(select the correct one)</span></span>
          {form.options.map((o, i) => (
            <div key={i} className="opt-row">
              <input type="radio" name="correct" checked={form.correctIndex === i} onChange={() => setForm({ ...form, correctIndex: i })} />
              <input value={o} placeholder={`Option ${String.fromCharCode(65 + i)}`} onChange={(e) => setOpt(i, e.target.value)} />
              <button type="button" className="link danger" onClick={() => delOpt(i)} disabled={form.options.length <= 2}>✕</button>
            </div>
          ))}
          {form.options.length < 6 && <button type="button" className="link" onClick={addOpt}>+ Add option</button>}
        </div>
        <div className="row3">
          <label>Marks<input type="number" min={0} value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} /></label>
          <label>Subject<input list="subjects" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
          <label>Difficulty
            <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              <option>easy</option><option>medium</option><option>hard</option>
            </select>
          </label>
        </div>
        <datalist id="subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="row-between">
          {editingId && <button type="button" className="btn ghost" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel</button>}
          <button className="btn">{editingId ? 'Save changes' : 'Add to bank'}</button>
        </div>
      </form>

      <section className="stack">
        <div className="row-between">
          <h1>Question bank <span className="muted">({questions.length})</span></h1>
        </div>
        <div className="filters">
          <input placeholder="Search…" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value })} />
          <select value={filter.subject} onChange={(e) => setFilter({ ...filter, subject: e.target.value })}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {questions.map((q) => (
          <div key={q._id} className="card q-item">
            <div className="row-between">
              <b>{q.text}</b>
              <div className="actions"><button className="link" onClick={() => edit(q)}>Edit</button><button className="link danger" onClick={() => remove(q)}>Delete</button></div>
            </div>
            <ol type="A" className="small">
              {q.options.map((o, i) => <li key={i} className={i === q.correctIndex ? 'correct-txt' : ''}>{o}</li>)}
            </ol>
            <div className="meta small"><span className="pill">{q.subject}</span><span className="pill">{q.difficulty}</span><span className="pill">{q.marks} mk</span></div>
          </div>
        ))}
      </section>
    </div>
  );
}
