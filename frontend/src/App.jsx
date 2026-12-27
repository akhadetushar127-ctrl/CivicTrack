import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'

// In development, use Vite's same-origin /api proxy to avoid browser CORS blocks.
// Set VITE_API_URL for deployments where the API is hosted separately.
const API_URL = import.meta.env.VITE_API_URL || ''
const categories = ['WATER', 'ELECTRICITY', 'SANITATION', 'ROAD', 'GARBAGE']
const statuses = ['REPORTED', 'IN_PROGRESS', 'RESOLVED']
const emptyIssue = { title: '', description: '', category: 'WATER', location: '' }

async function request(path, { token, ...options } = {}) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options?.headers },
    })
  } catch (cause) {
    throw new Error(`Could not reach CivicTrack API. Check that the backend is running at ${API_URL || 'the Vite /api proxy target'} and try again.`)
  }
  const text = await response.text()
  const payload = text ? (() => { try { return JSON.parse(text) } catch { return text } })() : null
  if (!response.ok) {
    if (response.status === 401) throw new Error('Your session expired. Please sign in again.')
    if (response.status === 403) throw new Error('You do not have permission to do that.')
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status})`)
  }
  return payload
}

function Icon({ name, size = 20 }) {
  const paths = {
    mark: <><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><path d="M9 9.5 11 11.5l4-4"/></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem('civictrack-session')) } catch { return null }
  })
  const [view, setView] = useState('dashboard')
  const [authMode, setAuthMode] = useState('login')
  const [authRole, setAuthRole] = useState('CITIZEN')
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [issueForm, setIssueForm] = useState(emptyIssue)
  const [editing, setEditing] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)

  const loadIssues = useCallback(async () => {
    if (!session?.token) return
    setLoading(true); setError('')
    try {
      const data = await request('/api/issues', { token: session.token })
      setIssues(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
      if (e.message.includes('session expired')) logout()
    } finally { setLoading(false) }
  }, [session])

  useEffect(() => { if (session) loadIssues() }, [session, loadIssues])

  function saveSession(data, role) {
    const next = { token: data.token, email: data.email, role: data.role || role, userId: data.userId || data.id, name: data.name }
    localStorage.setItem('civictrack-session', JSON.stringify(next)); setSession(next); setView('dashboard'); setError('')
  }
  function logout() {
    localStorage.removeItem('civictrack-session'); setSession(null); setIssues([]); setView('dashboard'); setError('')
  }

  async function submitAuth(event) {
    event.preventDefault(); setAuthLoading(true); setError('')
    const form = new FormData(event.currentTarget)
    const body = authMode === 'register'
      ? { name: form.get('name').trim(), email: form.get('email').trim(), password: form.get('password') }
      : { email: form.get('email').trim(), password: form.get('password') }
    try {
      if (authMode === 'register') await request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) })
      const data = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: body.email, password: body.password }) })
      if (data.role !== authRole) throw new Error(`This account is not registered as ${authRole.toLowerCase()}.`)
      saveSession(data, authRole)
    } catch (e) { setError(e.message) } finally { setAuthLoading(false) }
  }

  async function saveIssue(event) {
    event.preventDefault(); setError(''); setNotice('')
    try {
      const endpoint = editing ? `/api/issues/${editing.id}` : '/api/issues'
      await request(endpoint, { token: session.token, method: editing ? 'PUT' : 'POST', body: JSON.stringify(issueForm) })
      setIssueForm(emptyIssue); setEditing(null); setView('dashboard'); setNotice(editing ? 'Issue updated successfully.' : 'Your issue was submitted successfully.')
      await loadIssues()
    } catch (e) { setError(e.message) }
  }

  async function removeIssue(issue) {
    if (!window.confirm(`Delete “${issue.title}”?`)) return
    try { await request(`/api/issues/${issue.id}`, { token: session.token, method: 'DELETE' }); setNotice('Issue deleted.'); await loadIssues() }
    catch (e) { setError(e.message) }
  }

  async function changeStatus(issue, status) {
    try {
      await request(`/api/issues/${issue.id}/status`, { token: session.token, method: 'PATCH', body: JSON.stringify({ status }) })
      setIssues(current => current.map(item => item.id === issue.id ? { ...item, status } : item)); setNotice('Issue status updated.')
    } catch (e) { setError(e.message) }
  }

  const filteredIssues = useMemo(() => issues.filter(issue =>
    (statusFilter === 'ALL' || issue.status === statusFilter) &&
    `${issue.title} ${issue.location} ${issue.category} ${issue.reportedByName || issue.reportedByEmail || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [issues, statusFilter, query])
  const counts = useMemo(() => ({ total: issues.length, active: issues.filter(i => i.status !== 'RESOLVED').length, resolved: issues.filter(i => i.status === 'RESOLVED').length }), [issues])

  if (!session) return <AuthScreen mode={authMode} setMode={setAuthMode} role={authRole} setRole={setAuthRole} onSubmit={submitAuth} loading={authLoading} error={error} />

  const admin = session.role === 'ADMIN'
  const startReport = () => { setIssueForm(emptyIssue); setEditing(null); setError(''); setView('report') }
  const startEdit = issue => { setIssueForm({ title: issue.title, description: issue.description, category: issue.category, location: issue.location }); setEditing(issue); setError(''); setView('report') }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <a className="brand" href="#dashboard" onClick={e => { e.preventDefault(); setView('dashboard'); setMobileNav(false) }}><span className="brand-mark"><Icon name="mark" size={24} /></span><span>Civic<span className="brand-light">Track</span><small>COMMUNITY PORTAL</small></span></a>
      <div className="nav-caption">MENU</div>
      <button className={`nav-item ${view === 'dashboard' ? 'active' : ''}`} onClick={() => { setView('dashboard'); setMobileNav(false) }}><Icon name="grid" /> Dashboard</button>
      {!admin && <button className={`nav-item ${view === 'report' ? 'active' : ''}`} onClick={() => { startReport(); setMobileNav(false) }}><Icon name="plus" /> Report an issue</button>}
      <div className="sidebar-note"><div className="note-icon"><Icon name="mark" /></div><strong>Your voice matters.</strong><p>Every report brings our community one step closer to better.</p></div>
      <div className="sidebar-bottom"><span className="online-dot" /> CivicTrack service status <span className="status-live">Live</span></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileNav(false)} />}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><Icon name="menu" /></button><div className="breadcrumb">Workspace <span>/</span> <strong>{view === 'report' ? (editing ? 'Edit report' : 'New report') : admin ? 'Admin overview' : 'My dashboard'}</strong></div><div className="top-user"><div className="avatar">{(session.name || session.email).slice(0,1).toUpperCase()}</div><div className="user-meta"><strong>{session.name || session.email.split('@')[0]}</strong><span>{admin ? 'Administrator' : 'Citizen account'}</span></div><button className="icon-button logout-button" title="Sign out" onClick={logout}><Icon name="logout" /></button></div></header>
      <section className="page-content">
        {error && <div className="alert alert-error" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss">×</button></div>}
        {notice && <div className="alert alert-success" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {view === 'report' ? <ReportForm value={issueForm} setValue={setIssueForm} onSubmit={saveIssue} onCancel={() => setView('dashboard')} editing={editing} /> : <>
          <div className="page-heading"><div><div className="eyebrow">{admin ? 'CITY OPERATIONS' : 'YOUR COMMUNITY, IN FOCUS'}</div><h1>{admin ? 'Issue overview' : 'Good day, ' + (session.name?.split(' ')[0] || session.email.split('@')[0])}</h1><p>{admin ? 'Review incoming reports and keep your city moving forward.' : 'Here’s what’s happening with the issues you’ve reported.'}</p></div>{!admin && <button className="button button-primary" onClick={startReport}><Icon name="plus" size={18} /> New report</button>}</div>
          <div className="stat-grid"><StatCard icon="grid" label={admin ? 'TOTAL REPORTS' : 'YOUR REPORTS'} value={counts.total} tone="blue" hint="All time" /><StatCard icon="clock" label="IN PROGRESS" value={issues.filter(i => i.status === 'IN_PROGRESS').length} tone="amber" hint="Being worked on" /><StatCard icon="check" label="RESOLVED" value={counts.resolved} tone="green" hint="Completed reports" /></div>
          <div className="content-card"><div className="card-heading"><div><h2>{admin ? 'All community reports' : 'Your recent reports'}</h2><p>{admin ? 'Track and manage reported civic issues.' : 'Track the progress of each report you’ve submitted.'}</p></div><button className="button button-quiet" onClick={loadIssues}><span className={loading ? 'spin' : ''}>↻</span> Refresh</button></div><div className="toolbar"><label className="search-box"><Icon name="search" size={18} /><input placeholder="Search reports..." value={query} onChange={e => setQuery(e.target.value)} /></label><select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status"><option value="ALL">All statuses</option>{statuses.map(status => <option key={status}>{status}</option>)}</select></div>
            {loading ? <div className="loading-state"><span className="spinner" />Loading reports…</div> : filteredIssues.length ? <div className="issue-list">{filteredIssues.map(issue => <IssueRow key={issue.id} issue={issue} admin={admin} onEdit={startEdit} onDelete={removeIssue} onStatus={changeStatus} />)}</div> : <div className="empty-state"><div className="empty-icon"><Icon name="pin" size={24} /></div><h3>{issues.length ? 'No matching reports' : 'Nothing reported yet'}</h3><p>{issues.length ? 'Try another search or status filter.' : 'When you report a civic issue, it will appear here.'}</p>{!admin && !issues.length && <button className="button button-primary" onClick={startReport}><Icon name="plus" size={17} /> Report your first issue</button>}</div>}
          </div>
          <footer className="page-footer">CivicTrack <span>•</span> Helping communities move forward</footer>
        </>}
      </section>
    </main>
  </div>
}

function AuthScreen({ mode, setMode, role, setRole, onSubmit, loading, error }) {
  return <div className="auth-layout"><div className="auth-visual"><a className="brand auth-brand" href="#home"><span className="brand-mark"><Icon name="mark" size={24} /></span><span>Civic<span className="brand-light">Track</span><small>COMMUNITY PORTAL</small></span></a><div className="visual-copy"><div className="visual-label"><span /> A BETTER CITY STARTS HERE</div><h1>Small reports.<br /><em>Real change.</em></h1><p>Make your neighborhood better by bringing the issues that matter into focus.</p><div className="visual-stats"><div><strong>One city.</strong><span>Many voices.</span></div><div><strong>Every report.</strong><span>A step forward.</span></div></div></div><div className="visual-footer">Built for people who care about where they live.</div><div className="visual-orb orb-one" /><div className="visual-orb orb-two" /></div><div className="auth-main"><div className="auth-card"><div className="auth-mobile-logo"><span className="brand-mark"><Icon name="mark" size={22} /></span> CivicTrack</div><div className="eyebrow">WELCOME TO CIVICTRACK</div><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p className="auth-subtitle">{mode === 'login' ? 'Sign in to follow the issues that matter to you.' : 'Join your community and help make a difference.'}</p><div className="role-switch" aria-label="Choose account type"><button type="button" className={role === 'CITIZEN' ? 'selected' : ''} onClick={() => setRole('CITIZEN')}>Citizen</button><button type="button" className={role === 'ADMIN' ? 'selected' : ''} onClick={() => setRole('ADMIN')}>Administrator</button></div><form onSubmit={onSubmit} className="auth-form">{mode === 'register' && <label>Full name<input name="name" autoComplete="name" placeholder="e.g. Aisha Patel" required maxLength="100" /></label>}<label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label><label>Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" required minLength="8" maxLength="100" /></label>{error && <div className="alert alert-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Please wait…</> : <>{mode === 'login' ? 'Sign in' : 'Create account'} <Icon name="arrow" size={18} /></>}</button></form><p className="auth-toggle">{mode === 'login' ? 'New to CivicTrack?' : 'Already have an account?'} <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p><div className="auth-legal">By continuing, you agree to help keep your community a better place.</div></div></div></div>
}

function StatCard({ icon, label, value, tone, hint }) { return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon name={icon} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-hint">{hint}</div></article> }

function IssueRow({ issue, admin, onEdit, onDelete, onStatus }) {
  const statusClass = issue.status?.toLowerCase().replace('_', '-') || 'reported'
  return <article className="issue-row"><div className={`category-icon category-${issue.category?.toLowerCase()}`}><Icon name="pin" size={19} /></div><div className="issue-main"><div className="issue-title-line"><h3>{issue.title}</h3><span className={`status-pill ${statusClass}`}><i />{issue.status?.replace('_', ' ')}</span></div><p>{issue.description}</p><div className="issue-meta"><span><Icon name="pin" size={14} /> {issue.location}</span><span className="dot-separator">·</span><span>{issue.category}</span>{admin && <><span className="dot-separator">·</span><span>Reported by {issue.reportedByName || issue.reportedByEmail || 'Community member'}</span></>}</div></div><div className="issue-actions">{admin ? <select aria-label={`Change status for ${issue.title}`} className="status-select" value={issue.status} onChange={e => onStatus(issue, e.target.value)}>{statuses.map(status => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}</select> : <><button className="text-action" onClick={() => onEdit(issue)}>Edit</button><button className="text-action danger" onClick={() => onDelete(issue)}>Delete</button></>}</div></article>
}

function ReportForm({ value, setValue, onSubmit, onCancel, editing }) {
  const update = key => event => setValue(current => ({ ...current, [key]: event.target.value }))
  return <div className="form-page"><button className="back-link" onClick={onCancel}>← Back to dashboard</button><div className="page-heading"><div><div className="eyebrow">CIVIC ISSUE REPORT</div><h1>{editing ? 'Update your report' : 'Report an issue'}</h1><p>Share a few details so the right people can take a look.</p></div></div><form className="report-card" onSubmit={onSubmit}><div className="form-section-title"><span>01</span><div><h2>Issue details</h2><p>Tell us what needs attention.</p></div></div><label>Issue title <span className="required">*</span><input value={value.title} onChange={update('title')} required maxLength="100" placeholder="e.g. Streetlight out on Oak Avenue" /></label><div className="form-row"><label>Category <span className="required">*</span><select value={value.category} onChange={update('category')} required>{categories.map(category => <option key={category}>{category}</option>)}</select></label><label>Location <span className="required">*</span><input value={value.location} onChange={update('location')} required maxLength="150" placeholder="Street, neighborhood, or landmark" /></label></div><label>Description <span className="required">*</span><textarea value={value.description} onChange={update('description')} required maxLength="500" rows="5" placeholder="Describe the issue and how it affects your neighborhood…" /><span className="field-hint">{value.description.length}/500 characters</span></label><div className="form-actions"><button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" type="submit">{editing ? 'Save changes' : 'Submit report'} <Icon name="arrow" size={17} /></button></div></form></div>
}

export default App
