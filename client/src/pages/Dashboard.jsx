import { useEffect, useState } from 'react';
import api from '../api';

const SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// -------- Readings form (add + edit) --------
function ReadingsForm({ onSaved, editing, onCancelEdit }) {
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState('morning');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editing) {
      setDate(editing.reading_date);
      setSlot(editing.slot);
      setValue(String(editing.value));
      setError('');
    }
  }, [editing]);

  function reset() {
    setDate(todayISO());
    setSlot('morning');
    setValue('');
    setError('');
    if (onCancelEdit) onCancelEdit();
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = { date, slot, value: Number(value) };
      if (editing) {
        await api.put(`/readings/${editing.id}`, payload);
      } else {
        await api.post('/readings', payload);
      }
      reset();
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save reading.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card">
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
      {error && <div className="error">{error}</div>}
      <form onSubmit={onSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <div>
            <label>Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div>
            <label>Slot</label>
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              {SLOTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Value (mg/dl)</label>
            <input type="number" value={value} onChange={(e) => setValue(e.target.value)} min="40" max="600" required />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}</button>
          {editing && <button type="button" className="secondary" onClick={reset}>Cancel</button>}
        </div>
      </form>
    </div>
  );
}

// -------- Readings table --------
function ReadingsTable({ readings, onEdit, onDelete }) {
  if (!readings.length) return <div className="empty">No readings for this date yet.</div>;
  return (
    <table>
      <thead>
        <tr><th>Date</th><th>Slot</th><th>Value</th><th>Actions</th></tr>
      </thead>
      <tbody>
        {readings.map((r) => (
          <tr key={r.id}>
            <td>{r.reading_date}</td>
            <td>{SLOTS.find((s) => s.value === r.slot)?.label || r.slot}</td>
            <td><b>{r.value}</b> mg/dl</td>
            <td>
              <button className="secondary" style={{ padding: '4px 10px', fontSize: 12, marginRight: 6 }} onClick={() => onEdit(r)}>Edit</button>
              <button className="danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => onDelete(r)}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// -------- Report card --------
function StatCard({ title, range, stats }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      {range && <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>{range}</div>}
      {stats.count === 0 ? (
        <div className="empty">No readings in this range.</div>
      ) : (
        <div className="grid">
          <div className="stat"><div className="label">Highest</div><div className="value">{stats.highest}</div></div>
          <div className="stat"><div className="label">Lowest</div><div className="value">{stats.lowest}</div></div>
          <div className="stat"><div className="label">Average</div><div className="value">{stats.average}</div></div>
        </div>
      )}
      {stats.count > 0 && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 8 }}>{stats.count} reading{stats.count === 1 ? '' : 's'}</div>}
    </div>
  );
}

// -------- Main Dashboard --------
export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [readings, setReadings] = useState([]);
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [loadError, setLoadError] = useState('');

  async function loadAll() {
    setLoadError('');
    try {
      const [rRes, repRes] = await Promise.all([
        api.get(`/readings?date=${selectedDate}`),
        api.get(`/reports?date=${selectedDate}`),
      ]);
      setReadings(rRes.data.readings);
      setReport(repRes.data);
    } catch (err) {
      setLoadError(err.response?.data?.error || 'Could not load data.');
    }
  }

  useEffect(() => { loadAll(); }, [selectedDate]);

  async function onDelete(r) {
    if (!window.confirm(`Delete ${r.reading_date} ${r.slot} reading (${r.value} mg/dl)?`)) return;
    try {
      await api.delete(`/readings/${r.id}`);
      if (editing?.id === r.id) setEditing(null);
      loadAll();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not delete.');
    }
  }

  return (
    <div className="container">
      <h1>Readings</h1>
      {loadError && <div className="error">{loadError}</div>}

      <ReadingsForm
        editing={editing}
        onCancelEdit={() => setEditing(null)}
        onSaved={loadAll}
      />

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Readings for {selectedDate}</h2>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{ width: 180, marginBottom: 0 }}
          />
        </div>
        <ReadingsTable readings={readings} onEdit={setEditing} onDelete={onDelete} />
      </div>

      <h1>Reports</h1>
      {report ? (
        <>
          <StatCard title="Daily" range={report.daily.label} stats={report.daily} />
          <StatCard title="Month to date" range={report.monthToDate.label} stats={report.monthToDate} />
          <StatCard title="Previous month" range={report.previousMonth.label} stats={report.previousMonth} />
          <div className="card">
            <h2>Daily slot breakdown</h2>
            {report.daily.readings.length === 0 ? (
              <div className="empty">No readings on this date.</div>
            ) : (
              <table>
                <thead><tr><th>Slot</th><th>Value</th></tr></thead>
                <tbody>
                  {report.daily.readings.map((r) => (
                    <tr key={r.slot}><td>{r.slotLabel}</td><td><b>{r.value}</b> mg/dl</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <div className="empty">Loading reports…</div>
      )}
    </div>
  );
}
