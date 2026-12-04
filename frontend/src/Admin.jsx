import React, { useState, useEffect, useCallback } from 'react';

const BASE = import.meta.env.VITE_ADMIN_BASE || 'http://localhost:8000';

function useAdminFetch(path, adminKey) {
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async () => {
    if (!adminKey) return;
    setLoading(true); setError(null);
    try {
      const r = await fetch(`${BASE}${path}`, {
        headers: { 'X-Admin-Key': adminKey },
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setData(await r.json());
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [path, adminKey]);

  useEffect(() => { run(); }, [run]);
  return { data, loading, error, refresh: run };
}

function StatBox({ label, value, sub }) {
  return (
    <div style={styles.statBox}>
      <div style={styles.statVal}>{value ?? '—'}</div>
      <div style={styles.statLabel}>{label}</div>
      {sub && <div style={styles.statSub}>{sub}</div>}
    </div>
  );
}

function Badge({ status }) {
  const color = status === 'approved' ? '#344C38' : '#9a7430';
  return (
    <span style={{ ...styles.badge, background: color }}>
      {status}
    </span>
  );
}

export default function Admin() {
  const [key, setKey]       = useState('');
  const [input, setInput]   = useState('');
  const [tab, setTab]       = useState('stats');
  const [approving, setApp] = useState(null);

  const stats  = useAdminFetch('/admin/stats', key);
  const rsvps  = useAdminFetch('/admin/rsvps?limit=200', key);
  const wishes = useAdminFetch('/admin/wishes?limit=200', key);

  async function approveWish(id) {
    setApp(id);
    try {
      await fetch(`${BASE}/admin/wishes/${id}/approve`, {
        method: 'POST',
        headers: { 'X-Admin-Key': key },
      });
      wishes.refresh();
    } finally { setApp(null); }
  }

  if (!key) {
    return (
      <div style={styles.login}>
        <div style={styles.loginCard}>
          <h2 style={styles.loginTitle}>Admin Dashboard</h2>
          <p style={{ color: '#666', marginBottom: '1.2rem', fontSize: '.9rem' }}>
            Vaishnavi &amp; Pratheep Raj · Wedding 2027
          </p>
          <input
            type="password"
            placeholder="Enter admin API key"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && setKey(input)}
            style={styles.keyInput}
          />
          <button onClick={() => setKey(input)} style={styles.loginBtn}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const s = stats.data;

  return (
    <div style={styles.wrap}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>Wedding Admin</h1>
          <p style={styles.subtitle}>Vaishnavi &amp; Pratheep Raj · 2027</p>
        </div>
        <button onClick={() => setKey('')} style={styles.signout}>Sign Out</button>
      </header>

      {/* stats error */}
      {stats.error && (
        <div style={styles.errBanner}>
          ⚠ {stats.error} — check your API key
        </div>
      )}

      {/* Stats */}
      {s && (
        <div style={styles.statGrid}>
          <StatBox label="Total RSVPs"       value={s.rsvp.total} />
          <StatBox label="Attending"         value={s.rsvp.attending_yes}   sub={`${s.rsvp.total_guests} total guests`} />
          <StatBox label="Not Attending"     value={s.rsvp.attending_no} />
          <StatBox label="Pending Wishes"    value={s.wishes.pending} />
          <StatBox label="Approved Wishes"   value={s.wishes.approved} />
          <StatBox label="Engagement RSVPs"  value={s.events.engagement} />
          <StatBox label="Reception RSVPs"   value={s.events.reception} />
          <StatBox label="Ceremony RSVPs"    value={s.events.ceremony} />
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabs}>
        {['stats', 'rsvps', 'wishes'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{ ...styles.tab, ...(tab === t ? styles.tabActive : {}) }}
          >
            {t.toUpperCase()}
            {t === 'wishes' && s?.wishes.pending > 0 && (
              <span style={styles.tabBadge}>{s.wishes.pending}</span>
            )}
          </button>
        ))}
      </div>

      {/* RSVPs table */}
      {tab === 'rsvps' && (
        <div style={styles.section}>
          {rsvps.loading && <p>Loading…</p>}
          {rsvps.error && <p style={{ color: 'red' }}>{rsvps.error}</p>}
          {rsvps.data && (
            <>
              <p style={styles.count}>{rsvps.data.total} records</p>
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {['#', 'Name', 'Phone', 'Attending', 'Guests', 'Events', 'Submitted'].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rsvps.data.rsvps.map(r => (
                      <tr key={r.id} style={r.attending === 'yes' ? styles.trYes : styles.trNo}>
                        <td style={styles.td}>{r.id}</td>
                        <td style={styles.td}><b>{r.name}</b></td>
                        <td style={styles.td}>{r.phone || '—'}</td>
                        <td style={styles.td}>
                          <span style={{ color: r.attending === 'yes' ? '#344C38' : '#a11', fontWeight: 700 }}>
                            {r.attending === 'yes' ? '✓ Yes' : '✗ No'}
                          </span>
                        </td>
                        <td style={styles.td}>{r.guests || '—'}</td>
                        <td style={styles.td}>{(r.events || '').replace(/,/g, ', ') || '—'}</td>
                        <td style={styles.td}>{new Date(r.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Wishes table */}
      {tab === 'wishes' && (
        <div style={styles.section}>
          {wishes.loading && <p>Loading…</p>}
          {wishes.error && <p style={{ color: 'red' }}>{wishes.error}</p>}
          {wishes.data && (
            <>
              <p style={styles.count}>{wishes.data.total} records</p>
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {['#', 'Name', 'Message', 'Status', 'Submitted', 'Action'].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {wishes.data.wishes.map(w => (
                      <tr key={w.id}>
                        <td style={styles.td}>{w.id}</td>
                        <td style={styles.td}><b>{w.name}</b></td>
                        <td style={{ ...styles.td, maxWidth: 320, wordBreak: 'break-word' }}>{w.message}</td>
                        <td style={styles.td}><Badge status={w.status} /></td>
                        <td style={styles.td}>{new Date(w.created_at).toLocaleString()}</td>
                        <td style={styles.td}>
                          {w.status === 'pending' && (
                            <button
                              onClick={() => approveWish(w.id)}
                              disabled={approving === w.id}
                              style={styles.approveBtn}
                            >
                              {approving === w.id ? '…' : 'Approve'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'stats' && !s && !stats.loading && (
        <p style={{ color: '#888', padding: '2rem' }}>No data yet.</p>
      )}
    </div>
  );
}

const gold = '#C5A05A', mar = '#641B27', bur = '#47131D', ivory = '#FFF9EF';

const styles = {
  wrap:      { fontFamily: 'Lato, sans-serif', minHeight: '100vh', background: ivory },
  header:    { background: bur, color: '#E6D5A7', padding: '1.2rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${gold}` },
  title:     { margin: 0, fontSize: '1.5rem', fontFamily: 'Cormorant Garamond, serif', letterSpacing: '.1em' },
  subtitle:  { margin: 0, fontSize: '.8rem', color: gold, letterSpacing: '.08em' },
  signout:   { background: 'transparent', border: `1px solid ${gold}`, color: gold, padding: '.4rem .9rem', cursor: 'pointer', borderRadius: 999, fontSize: '.75rem', fontWeight: 700, letterSpacing: '.08em' },
  errBanner: { background: '#fdecea', color: '#a11', padding: '.8rem 2rem', fontSize: '.88rem', borderBottom: '1px solid #f5c6c6' },
  statGrid:  { display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1.5rem 2rem', borderBottom: `1px solid ${gold}33` },
  statBox:   { background: '#fff', border: `1px solid ${gold}55`, borderRadius: 8, padding: '.9rem 1.3rem', minWidth: 110, textAlign: 'center' },
  statVal:   { fontSize: '2rem', fontFamily: 'Cormorant Garamond, serif', fontWeight: 700, color: mar },
  statLabel: { fontSize: '.72rem', fontWeight: 700, letterSpacing: '.07em', color: '#666', textTransform: 'uppercase', marginTop: '.2rem' },
  statSub:   { fontSize: '.72rem', color: '#999', marginTop: '.1rem' },
  tabs:      { display: 'flex', gap: 0, padding: '0 2rem', borderBottom: `1px solid ${gold}55` },
  tab:       { background: 'none', border: 0, borderBottom: '3px solid transparent', padding: '.75rem 1.2rem', cursor: 'pointer', fontSize: '.76rem', fontWeight: 700, letterSpacing: '.1em', color: '#888', position: 'relative' },
  tabActive: { color: mar, borderBottomColor: gold },
  tabBadge:  { background: mar, color: '#E6D5A7', borderRadius: 999, fontSize: '.6rem', padding: '1px 6px', marginLeft: 5 },
  section:   { padding: '1.5rem 2rem' },
  count:     { fontSize: '.82rem', color: '#888', marginBottom: '.6rem' },
  tableWrap: { overflowX: 'auto' },
  table:     { width: '100%', borderCollapse: 'collapse', fontSize: '.88rem' },
  th:        { background: bur, color: '#E6D5A7', padding: '.5rem .8rem', textAlign: 'left', fontSize: '.72rem', fontWeight: 700, letterSpacing: '.07em', textTransform: 'uppercase', whiteSpace: 'nowrap' },
  td:        { padding: '.55rem .8rem', borderBottom: `1px solid ${gold}33` },
  trYes:     { background: '#f0faf2' },
  trNo:      { background: '#fff9f9' },
  badge:     { color: '#fff', padding: '2px 8px', borderRadius: 999, fontSize: '.7rem', fontWeight: 700, letterSpacing: '.05em' },
  approveBtn:{ background: '#344C38', color: '#fff', border: 0, borderRadius: 4, padding: '.3rem .7rem', cursor: 'pointer', fontSize: '.75rem', fontWeight: 700 },
  login:     { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: ivory },
  loginCard: { background: '#fff', border: `2px solid ${gold}`, borderRadius: 12, padding: '2.5rem 2rem', textAlign: 'center', width: 'min(90vw, 340px)', boxShadow: '0 8px 30px #0001' },
  loginTitle:{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.8rem', color: mar, margin: '0 0 .3rem' },
  keyInput:  { display: 'block', width: '100%', padding: '.7rem', border: `1px solid ${gold}`, borderRadius: 6, fontSize: '1rem', marginBottom: '.8rem', outline: 'none' },
  loginBtn:  { background: mar, color: '#E6D5A7', border: `1px solid ${gold}`, borderRadius: 999, padding: '.7rem 2rem', cursor: 'pointer', fontWeight: 700, fontSize: '.82rem', letterSpacing: '.1em', width: '100%' },
};
