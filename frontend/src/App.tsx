
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import './App.css';

import AddDeployment from './AddDeployment';
import Deployments from './Deployments';
import RiskAnalysis from './RiskAnalysis';
import MemoryExplorer from './MemoryExplorer';

type Deployment = {
  id: number;
  name: string;
  environment: string;
  status: string;
  createdAt: string;
};

type Page =
  | 'Dashboard'
  | 'Deployments'
  | 'Risk Analysis'
  | 'AI Agent'
  | 'Memory Explorer'
  | 'Settings';

const navigation: { name: Page; icon: string }[] = [
  { name: 'Dashboard', icon: '◈' },
  { name: 'Deployments', icon: '⇧' },
  { name: 'Risk Analysis', icon: '◎' },
  { name: 'AI Agent', icon: '✧' },
  { name: 'Memory Explorer', icon: '◉' },
  { name: 'Settings', icon: '⚙' },
];

function App() {
  const [page, setPage] = useState<Page>('Dashboard');

  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deploymentError, setDeploymentError] = useState('');

  // AI AGENT STATE
  const [agentName, setAgentName] = useState('PaymentService');
  const [agentEnvironment, setAgentEnvironment] = useState('Production');
  const [agentClassification, setAgentClassification] = useState('DEMO');
  const [agentAnalysis, setAgentAnalysis] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState('');

  // LOAD DEPLOYMENTS
  const loadDeployments = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    }

    try {
      const response = await fetch('/api/deployments');

      if (!response.ok) {
        throw new Error(
          `Unable to load deployments (${response.status})`
        );
      }

      const data: Deployment[] = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Invalid deployment data received');
      }

      setDeployments(data);
      setDeploymentError('');
    } catch (error) {
      console.error('Deployment loading error:', error);

      setDeploymentError(
        error instanceof Error
          ? error.message
          : 'Something went wrong while loading deployments.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // CHECK BACKEND HEALTH
  const checkBackend = useCallback(async () => {
    try {
      const response = await fetch('/actuator/health');

      if (!response.ok) {
        setBackendOnline(false);
        return;
      }

      const data = await response.json();
      setBackendOnline(data.status === 'UP');
    } catch {
      setBackendOnline(false);
    }
  }, []);

  // INITIALIZE APPLICATION
  useEffect(() => {
    loadDeployments();
    checkBackend();

    const refreshDeployments = () => {
      loadDeployments();
    };

    window.addEventListener(
      'deployment-created',
      refreshDeployments
    );

    window.addEventListener(
      'deployments-updated',
      refreshDeployments
    );

    const healthInterval = window.setInterval(() => {
      checkBackend();
    }, 10000);

    return () => {
      window.clearInterval(healthInterval);

      window.removeEventListener(
        'deployment-created',
        refreshDeployments
      );

      window.removeEventListener(
        'deployments-updated',
        refreshDeployments
      );
    };
  }, [loadDeployments, checkBackend]);

  // DEPLOYMENT STATISTICS
  const successful = deployments.filter(
    (deployment) =>
      deployment.status?.toLowerCase() === 'success'
  ).length;

  const failed = deployments.filter(
    (deployment) =>
      deployment.status?.toLowerCase() === 'failed'
  ).length;

  const running = deployments.filter(
    (deployment) =>
      deployment.status?.toLowerCase() === 'running'
  ).length;

  const successRate =
    deployments.length > 0
      ? Math.round((successful / deployments.length) * 100)
      : 0;

  const recentDeployments = [...deployments]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  // AI AGENT: GROQ + HINDSIGHT
  const runAIAgent = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!agentName.trim() || agentLoading) {
      return;
    }

    setAgentLoading(true);
    setAgentError('');
    setAgentAnalysis('');

    try {
      const params = new URLSearchParams({
        name: agentName.trim(),
        environment: agentEnvironment,
        classification: agentClassification,
      });

      const response = await fetch(
        `/api/groq/analyze?${params.toString()}`
      );

      const result = await response.text();

      if (!response.ok) {
        throw new Error(
          result || `Analysis failed with status ${response.status}`
        );
      }

      if (!result.trim()) {
        throw new Error('AI returned an empty analysis.');
      }

      setAgentAnalysis(result);
    } catch (error) {
      console.error('AI Agent error:', error);

      setAgentError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to DeployGuard AI.'
      );
    } finally {
      setAgentLoading(false);
    }
  };

  // NAVIGATION
  const openPage = (name: Page) => {
    setPage(name);

    if (name !== 'AI Agent') {
      setAgentError('');
    }
  };

  // STATUS STYLE
  const getStatusClass = (status: string) => {
    const normalized = status?.toLowerCase();

    if (
      ['success', 'failed', 'running', 'pending'].includes(
        normalized
      )
    ) {
      return normalized;
    }

    return 'pending';
  };

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">⬡</div>

          <div>
            <h2>DeployGuard</h2>
            <span>AI INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              type="button"
              className={page === item.name ? 'active' : ''}
              onClick={() => openPage(item.name)}
              aria-current={
                page === item.name ? 'page' : undefined
              }
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>

              <span>{item.name}</span>

              {page === item.name && (
                <span
                  className="nav-indicator"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span
              className={`status-light ${
                backendOnline ? 'online' : 'offline'
              }`}
            />

            <div>
              <strong>
                {backendOnline
                  ? 'System operational'
                  : 'Backend offline'}
              </strong>

              <small>Backend connection</small>
            </div>
          </div>

          <div className="sidebar-version">
            DEPLOYGUARD AI · V1.0
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* TOP HEADER */}

        <header className="topbar">
          <div>
            <div className="breadcrumb">
              WORKSPACE / {page.toUpperCase()}
            </div>

            <h1>{page}</h1>

            <p>
              Intelligent deployment monitoring and incident awareness.
            </p>
          </div>

          <div className="topbar-right">
            <div className="system-pill">
              <span
                className={`status-light ${
                  backendOnline ? 'online' : 'offline'
                }`}
              />

              {backendOnline
                ? 'All systems operational'
                : 'Backend disconnected'}
            </div>

            <div
              className="profile-avatar"
              aria-label="DeployGuard profile"
            >
              DG
            </div>
          </div>
        </header>

        {/* DASHBOARD */}

        {page === 'Dashboard' && (
          <div className="dashboard-content">

            {/* HERO */}

            <section className="hero">
              <div className="hero-content">
                <span className="hero-tag">
                  ✦ YOUR DEVOPS INTELLIGENCE CENTER
                </span>

                <h2>
                  Ship with confidence.
                  <br />
                  <span>Learn from every deployment.</span>
                </h2>

                <p>
                  Monitor releases, discover deployment risks and
                  build smarter incident response through AI-powered memory.
                </p>

                <button
                  type="button"
                  className="hero-button"
                  onClick={() => setPage('Deployments')}
                >
                  Explore deployments <span>→</span>
                </button>
              </div>

              <div
                className="hero-visual"
                aria-hidden="true"
              >
                <div className="orbit orbit-one" />
                <div className="orbit orbit-two" />
                <div className="hero-glow" />

                <div className="hero-shield">
                  <span>⬡</span>
                </div>

                <div className="floating-dot dot-one" />
                <div className="floating-dot dot-two" />
                <div className="floating-dot dot-three" />
              </div>
            </section>

            {/* STATISTICS */}

            <section className="stats">
              <div className="metric-card metric-blue">
                <div className="metric-top">
                  <span>Total deployments</span>
                  <span className="metric-icon">⇧</span>
                </div>

                <strong>
                  {loading ? '...' : deployments.length}
                </strong>

                <small>Recorded releases</small>
              </div>

              <div className="metric-card metric-green">
                <div className="metric-top">
                  <span>Successful</span>
                  <span className="metric-icon">✓</span>
                </div>

                <strong>
                  {loading ? '...' : successful}
                </strong>

                <small>Successful deployments</small>
              </div>

              <div className="metric-card metric-red">
                <div className="metric-top">
                  <span>Failed</span>
                  <span className="metric-icon">!</span>
                </div>

                <strong>
                  {loading ? '...' : failed}
                </strong>

                <small>Require investigation</small>
              </div>

              <div className="metric-card metric-purple">
                <div className="metric-top">
                  <span>Success rate</span>
                  <span className="metric-icon">◉</span>
                </div>

                <strong>
                  {loading ? '...' : `${successRate}%`}
                </strong>

                <small>
                  {loading
                    ? 'Loading...'
                    : `${running} currently running`}
                </small>
              </div>
            </section>

            {/* DASHBOARD GRID */}

            <section className="dashboard-grid">

              {/* RECENT DEPLOYMENTS */}

              <div className="dashboard-panel recent-panel">
                <div className="section-heading">
                  <div>
                    <span className="section-eyebrow">
                      ACTIVITY
                    </span>

                    <h2>Recent deployments</h2>
                  </div>

                  <div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => loadDeployments(true)}
                      disabled={refreshing}
                    >
                      {refreshing ? 'Refreshing...' : '↻ Refresh'}
                    </button>

                    <button
                      type="button"
                      className="text-button"
                      onClick={() => setPage('Deployments')}
                    >
                      View all →
                    </button>
                  </div>
                </div>

                {loading ? (
                  <div className="empty-state">
                    <span>◌</span>
                    <strong>Loading deployments</strong>
                    <p>Fetching your latest deployment records.</p>
                  </div>
                ) : deploymentError ? (
                  <div className="empty-state">
                    <span>!</span>
                    <strong>Unable to load deployments</strong>
                    <p>{deploymentError}</p>

                    <button
                      type="button"
                      className="hero-button"
                      onClick={() => loadDeployments(true)}
                      disabled={refreshing}
                    >
                      Try again
                    </button>
                  </div>
                ) : recentDeployments.length === 0 ? (
                  <div className="empty-state">
                    <span>⇧</span>
                    <strong>No deployments yet</strong>
                    <p>Create your first deployment to get started.</p>

                    <button
                      type="button"
                      className="hero-button"
                      onClick={() => setPage('Deployments')}
                    >
                      Create deployment
                    </button>
                  </div>
                ) : (
                  <div className="recent-list">
                    {recentDeployments.map((deployment) => (
                      <div
                        className="recent-item"
                        key={deployment.id}
                      >
                        <div className="recent-symbol">⬡</div>

                        <div className="recent-info">
                          <strong>{deployment.name}</strong>
                          <span>{deployment.environment}</span>
                        </div>

                        <span
                          className={`deployment-status ${getStatusClass(
                            deployment.status
                          )}`}
                        >
                          {deployment.status || 'Unknown'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SYSTEM HEALTH */}

              <div className="dashboard-panel health-panel">
                <span className="section-eyebrow">
                  INFRASTRUCTURE
                </span>

                <h2>System health</h2>

                <div className="health-visual">
                  <div className="health-ring">
                    <span>{backendOnline ? '✓' : '!'}</span>
                  </div>
                </div>

                <strong className="health-title">
                  {backendOnline
                    ? 'Backend connected'
                    : 'Backend unavailable'}
                </strong>

                <p>
                  {backendOnline
                    ? 'Your application backend is responding normally.'
                    : 'Start your Spring Boot backend to restore connectivity.'}
                </p>

                <div className="health-footer">
                  <span
                    className={`status-light ${
                      backendOnline ? 'online' : 'offline'
                    }`}
                  />

                  {backendOnline
                    ? 'API connection active'
                    : 'Waiting for connection'}
                </div>
              </div>
            </section>

            {/* QUICK ACTIONS */}

            <section className="quick-section">
              <div className="section-heading">
                <div>
                  <span className="section-eyebrow">
                    GET STARTED
                  </span>

                  <h2>Your DevOps workflow</h2>
                </div>
              </div>

              <div className="quick-grid">
                <button
                  type="button"
                  onClick={() => setPage('Deployments')}
                >
                  <span className="quick-icon quick-blue">⇧</span>
                  <strong>Manage deployments</strong>
                  <small>Record and track releases</small>
                  <span className="quick-arrow">↗</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPage('Risk Analysis')}
                >
                  <span className="quick-icon quick-orange">◎</span>
                  <strong>Analyze deployment risks</strong>
                  <small>Review previous failures</small>
                  <span className="quick-arrow">↗</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPage('AI Agent')}
                >
                  <span className="quick-icon quick-purple">✧</span>
                  <strong>Talk to AI Agent</strong>
                  <small>Get intelligent assistance</small>
                  <span className="quick-arrow">↗</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPage('Memory Explorer')}
                >
                  <span className="quick-icon quick-green">◉</span>
                  <strong>Explore memory</strong>
                  <small>Review learned incidents</small>
                  <span className="quick-arrow">↗</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* DEPLOYMENTS */}

        {page === 'Deployments' && (
          <div className="page-content">
            <AddDeployment />
            <Deployments />
          </div>
        )}

        {/* RISK ANALYSIS */}

        {page === 'Risk Analysis' && (
          <div className="page-content">
            <RiskAnalysis />
          </div>
        )}

        {/* AI AGENT */}

        {page === 'AI Agent' && (
          <div className="page-content">

            <section className="dashboard-panel agent-panel">

              <span className="section-eyebrow">
                INTELLIGENT DEVOPS ASSISTANT
              </span>

              <h2>DeployGuard AI Agent ✨</h2>

              <p>
                Analyze deployment risks using Groq AI and
                historical incident memories from Hindsight.
              </p>

              <form onSubmit={runAIAgent}>

                <div className="agent-form-group">
                  <label htmlFor="agentName">
                    Application Name
                  </label>

                  <input
                    id="agentName"
                    type="text"
                    placeholder="Enter application name"
                    value={agentName}
                    onChange={(event) =>
                      setAgentName(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="agent-form-group">
                  <label htmlFor="agentEnvironment">
                    Deployment Environment
                  </label>

                  <select
                    id="agentEnvironment"
                    value={agentEnvironment}
                    onChange={(event) =>
                      setAgentEnvironment(event.target.value)
                    }
                  >
                    <option value="Production">Production</option>
                    <option value="Staging">Staging</option>
                    <option value="Development">Development</option>
                  </select>
                </div>

                <div className="agent-form-group">
                  <label htmlFor="agentClassification">Data Classification</label>
                  <select
                    id="agentClassification"
                    value={agentClassification}
                    onChange={(event) => setAgentClassification(event.target.value)}
                  >
                    <option value="DEMO">Demo Data</option>
                    <option value="TEST">Test Data</option>
                    <option value="LIVE">Live Operational Data</option>
                  </select>
                  <small>Choose LIVE only for actual operational deployment data.</small>
                </div>

                <button
                  type="submit"
                  className="hero-button"
                  disabled={agentLoading || !agentName.trim()}
                >
                  {agentLoading
                    ? '✧ AI Agent is analyzing...'
                    : '✧ Analyze Deployment'}
                </button>

              </form>

              {agentLoading && (
                <div
                  className="empty-state"
                  role="status"
                  aria-live="polite"
                >
                  <span>◌</span>

                  <strong>AI Agent is working</strong>

                  <p>
                    Retrieving historical memories and
                    analyzing deployment risks.
                  </p>
                </div>
              )}

              {agentError && (
                <div
                  className="agent-error"
                  role="alert"
                >
                  <strong>Analysis Error</strong>
                  <p>{agentError}</p>
                </div>
              )}

            </section>

            {agentAnalysis && (
              <section className="dashboard-panel agent-results">

                <span className="section-eyebrow">
                  GROQ + HINDSIGHT AI
                </span>

                <h2>Deployment Intelligence Report</h2>

                <pre
                  style={{
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                    fontFamily: 'inherit',
                    lineHeight: 1.7,
                  }}
                >
                  {agentAnalysis}
                </pre>

                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setAgentAnalysis('');
                    setAgentError('');
                  }}
                >
                  Clear analysis
                </button>

              </section>
            )}

          </div>
        )}

        {/* MEMORY EXPLORER */}

        {page === 'Memory Explorer' && (
          <div className="page-content">
            <MemoryExplorer />
          </div>
        )}

        {/* SETTINGS */}

        {page === 'Settings' && (
          <section className="dashboard-panel settings-panel">
            <span className="section-eyebrow">
              PREFERENCES
            </span>

            <h2>System settings</h2>

            <p>
              DeployGuard AI workspace settings will be available here.
            </p>

            <div className="settings-row">
              <span>Backend API</span>

              <strong>
                {backendOnline ? 'Connected' : 'Disconnected'}
              </strong>
            </div>

            <div className="settings-row">
              <span>Deployment records</span>

              <strong>
                {loading ? 'Loading...' : deployments.length}
              </strong>
            </div>
          </section>
        )}

        {/* FOOTER */}

        <footer className="app-footer">
          <span>DeployGuard AI</span>

          <span>
            Intelligent DevOps · Built for safer deployments
          </span>
        </footer>

      </main>
    </div>
  );
}

export default App;
