

import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import './App.css';

const NAV = ['Dashboard', 'Deployments', 'Risk Analysis', 'AI Agent', 'Memory Explorer', 'Settings'];
type Status = 'success' | 'failed';

type Form = { service: string; change: string; status: Status; lesson: string };

type Deployment = Form & { id: number };

const EMPTY_FORM: Form = { service: '', change: '', status: 'success', lesson: '' };

function App() {
  const [page, setPage] = useState('Dashboard');
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [query, setQuery] = useState('');

  const failures = deployments.filter((d) => d.status === 'failed');
  const passed = deployments.length - failures.length;
  const rate = deployments.length ? Math.round((passed / deployments.length) * 100) + '%' : 'No data';

  // Simple local match. Replace with your Hindsight recall call.
  const name = query.trim().toLowerCase();
  const matches = name ? failures.filter((d) => d.service.toLowerCase().includes(name)) : [];

  const update = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.service.trim()) return;
    setDeployments([{ ...form, id: Date.now() }, ...deployments]);
    setForm(EMPTY_FORM);
  };

  const loadSample = () => {
    const now = Date.now();
    setDeployments([
      { id: now, service: 'payment-api', change: 'Sample: database migration', status: 'failed', lesson: 'Sample: migration locked a table. Run it off-peak.' },
      { id: now + 1, service: 'auth-service', change: 'Sample: token update', status: 'success', lesson: '' },
      ...deployments,
    ]);
  };

  const failedServices = Array.from(new Set(failures.map((d) => d.service)));

  const [picked, setPicked] = useState<number | null>(null);
  const [angle, setAngle] = useState(-45);
  const towers = deployments.slice(0, 9);
  const chosen = towers.find((d) => d.id === picked) ?? towers[0];

  const city = (
    <section className="city">
      <h2>Deployment city</h2>
      <p>Each tower is a release. Tall green ones succeeded, short red ones failed.</p>
      <div className="scene">
        <div className="floor" style={{ transform: `rotateX(58deg) rotateZ(${angle}deg)` }}>
          {Array.from({ length: 9 }, (_, i) => {
            const d = towers[i];
            if (!d) return <div key={i} className="plot" />;
            return (
              <button
                key={d.id}
                className={`tower ${d.status} ${chosen?.id === d.id ? 'picked' : ''}`}
                onClick={() => setPicked(d.id)}
                aria-label={`${d.service}, ${d.status}`}
              >
                <span className="front" />
                <span className="side" />
                <span className="top">{d.service.slice(0, 3)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <label>
        Rotate view
        <input type="range" min={-75} max={-15} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
      </label>
      <div className="readout" role="status">
        {chosen ? (
          <>
            <strong>{chosen.service}: {chosen.status === 'failed' ? 'Failed' : 'Succeeded'}</strong>
            <p>{chosen.lesson || chosen.change || 'No details'}</p>
          </>
        ) : (
          <p>Your city is empty. Log a deployment to raise the first tower.</p>
        )}
      </div>
    </section>
  );

  const riskCheck = (
    <section className="check">
      <div className={matches.length ? 'stack alert' : 'stack'} aria-hidden="true">
        <i /><i /><i />
      </div>
      <h2>Check before you ship</h2>
      <p>Enter a service name to see how it has failed before.</p>
      <input
        aria-label="Service to check"
        placeholder="e.g. payment-api"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {failedServices.length > 0 && (
        <div className="chips">
          Failed before:
          {failedServices.map((n) => (
            <button type="button" key={n} onClick={() => setQuery(n)}>{n}</button>
          ))}
        </div>
      )}
      {name && (
        <div className={matches.length ? 'verdict risky' : 'verdict'} role="status">
          <strong>
            {matches.length
              ? `${matches.length} past failure(s) found. Review before deploying.`
              : 'No recorded failures. That does not guarantee it is safe.'}
          </strong>
          {matches.map((d) => (
            <p key={d.id}>{d.change || 'Unnamed change'}: {d.lesson || 'no lesson recorded'}</p>
          ))}
        </div>
      )}
    </section>
  );

  const logForm = (
    <form className="panel" onSubmit={save}>
      <h2>Log a deployment</h2>
      <input name="service" placeholder="Service name" value={form.service} onChange={update} required />
      <input name="change" placeholder="What changed?" value={form.change} onChange={update} />
      <select name="status" value={form.status} onChange={update}>
        <option value="success">Succeeded</option>
        <option value="failed">Failed</option>
      </select>
      {form.status === 'failed' && (
        <input name="lesson" placeholder="What went wrong?" value={form.lesson} onChange={update} />
      )}
      <button type="submit">Save deployment</button>
    </form>
  );

  const list = (title: string, items: Deployment[], empty: string) => (
    <section className="panel">
      <h2>{title}</h2>
      {items.length === 0 && <p className="muted">{empty}</p>}
      <ul>
        {items.map((d) => (
          <li key={d.id}>
            <span className={`dot ${d.status}`} />
            <div>
              <strong>{d.service}</strong>
              <p>{d.lesson || d.change || 'No details'}</p>
            </div>
            <em>{d.status === 'failed' ? 'Failed' : 'Succeeded'}</em>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>DeployGuard AI</h2>
        <nav>
          {NAV.map((item) => (
            <button
              key={item}
              className={page === item ? 'active' : ''}
              aria-current={page === item ? 'page' : undefined}
              onClick={() => setPage(item)}
            >
              {item}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header>
          <h1>{page}</h1>
          <span>DevOps intelligence platform</span>
        </header>

        {page === 'Dashboard' && (
          <>
            <ol className="steps">
              <li><button onClick={() => setPage('Deployments')}><b>1. Log it</b>Record each deployment</button></li>
              <li><button onClick={() => setPage('Risk Analysis')}><b>2. Check it</b>Search before you ship</button></li>
              <li><button onClick={() => setPage('Memory Explorer')}><b>3. Learn</b>Read past lessons</button></li>
            </ol>
            {deployments.length === 0 && (
              <button className="sample" onClick={loadSample}>Try it with sample data</button>
            )}
            {riskCheck}
            <dl className="stats">
              <div><dt>Deployments</dt><dd>{deployments.length}</dd></div>
              <div><dt>Succeeded</dt><dd>{passed}</dd></div>
              <div><dt>Failed</dt><dd>{failures.length}</dd></div>
              <div><dt>Success rate</dt><dd>{rate}</dd></div>
            </dl>
            {city}
          </>
        )}
        {page === 'Deployments' && (
          <div className="grid">
            {logForm}
            {list('All deployments', deployments, 'Nothing logged yet.')}
          </div>
        )}
        {page === 'Risk Analysis' && riskCheck}
        {page === 'Memory Explorer' && list('Lessons from failures', failures, 'Failed deployments will appear here.')}
        {(page === 'AI Agent' || page === 'Settings') && (
          <section className="panel">
            <h2>{page} is not set up yet</h2>
            <p className="muted">Connect your backend to enable this screen.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;