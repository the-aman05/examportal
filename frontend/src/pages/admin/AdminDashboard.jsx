import { useEffect, useState } from 'react';
import { api, fmtDate } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Alert from '../../components/Alert';

export default function AdminDashboard() {
  const { user: me } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState({ role: '', search: '' });
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'teacher' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = () => {
    const qs = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
    api(`/admin/users?${qs}`).then(setUsers).catch((e) => setMsg({ type: 'error', text: e.message }));
    api('/admin/stats').then(setStats).catch(() => {});
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [filter]);

  const act = async (fn, ok) => {
    try { await fn(); setMsg({ type: 'success', text: ok }); load(); return true; }
    catch (e) { setMsg({ type: 'error', text: e.message }); return false; }
  };

  const create = (e) => {
    e.preventDefault();
    act(() => api('/admin/users', { method: 'POST', body: form }), `Created ${form.email}`)
      .then((ok) => ok && setForm({ name: '', email: '', password: '', role: 'teacher' }));
  };

  return (
    <div className="stack-lg">
      <h1>Admin</h1>
      {stats && (
        <div className="stats">
          <div className="stat"><span>Students</span><b>{stats.users.student}</b></div>
          <div className="stat"><span>Teachers</span><b>{stats.users.teacher}</b></div>
          <div className="stat"><span>Exams</span><b>{stats.exams}</b></div>
          <div className="stat"><span>Questions</span><b>{stats.questions}</b></div>
          <div className="stat"><span>Submissions</span><b>{stats.attempts}</b></div>
          <div className="stat accent"><span>Overall pass %</span><b>{stats.passPercentage}%</b></div>
        </div>
      )}
      <Alert type={msg.type}>{msg.text}</Alert>

      <form className="card inline-form" onSubmit={create}>
        <b>Add user</b>
        <input placeholder="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Password" type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option>teacher</option><option>student</option><option>admin</option>
        </select>
        <button className="btn">Create</button>
      </form>

      <div className="filters">
        <input placeholder="Search name or email…" value={filter.search} onChange={(e) => setFilter({ ...filter, search: e.target.value })} />
        <select value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })}>
          <option value="">All roles</option><option>student</option><option>teacher</option><option>admin</option>
        </select>
      </div>

      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
          <tbody>
            {users.map((u) => {
              const self = u._id === me.id;
              return (
                <tr key={u._id} className={u.isActive ? '' : 'dim'}>
                  <td>{u.name}{self && <span className="muted small"> (you)</span>}</td>
                  <td>{u.email}</td>
                  <td>
                    <select value={u.role} disabled={self}
                      onChange={(e) => act(() => api(`/admin/users/${u._id}`, { method: 'PATCH', body: { role: e.target.value } }), 'Role updated')}>
                      <option>student</option><option>teacher</option><option>admin</option>
                    </select>
                  </td>
                  <td><span className={`tag ${u.isActive ? 'tag-open' : 'tag-closed'}`}>{u.isActive ? 'active' : 'disabled'}</span></td>
                  <td className="small">{fmtDate(u.createdAt)}</td>
                  <td className="actions">
                    {!self && <>
                      <button className="link" onClick={() => act(() => api(`/admin/users/${u._id}`, { method: 'PATCH', body: { isActive: !u.isActive } }), 'Status updated')}>
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button className="link danger" onClick={() => confirm(`Delete ${u.email}?`) && act(() => api(`/admin/users/${u._id}`, { method: 'DELETE' }), 'User deleted')}>Delete</button>
                    </>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
