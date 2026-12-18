
import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Memory = {
  id?: string;
  text?: string;
  type?: string;
  mentioned_at?: string;
};

function MemoryExplorer() {
  const [query, setQuery] = useState(() => {
    const lastApplication = window.localStorage.getItem('deployguard-last-feedback-app');
    return lastApplication
      ? `${lastApplication} deployment incidents and engineer feedback`
      : 'deployment incidents and engineer feedback';
  });

  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const [reflectQuery, setReflectQuery] = useState(
    'Analyze the PaymentService deployment failure, identify its root cause, explain the successful fix, and suggest how to prevent similar incidents.'
  );

  const [reflection, setReflection] = useState('');
  const [reflectLoading, setReflectLoading] = useState(false);
  const [reflectError, setReflectError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [beforeFeedbackCount] = useState(() => {
    const currentApp = window.localStorage.getItem('deployguard-last-feedback-app');
    const beforeApp = window.localStorage.getItem('deployguard-before-feedback-app');
    const count = window.localStorage.getItem('deployguard-before-feedback-memory-count');
    return currentApp && beforeApp && currentApp.toLowerCase() === beforeApp.toLowerCase() && count !== null
      ? Number(count)
      : null;
  });
  const [hindsightSyncStatus] = useState(() =>
    window.localStorage.getItem('deployguard-last-feedback-hindsight-synced')
  );

  async function searchMemories(searchQuery: string) {
    if (!searchQuery.trim()) {
      setError('Enter something to search.');
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);

    try {
      const response = await fetch('/api/hindsight/recall', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: searchQuery.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to retrieve memories from Hindsight.');
      }

      const data = await response.json();
      const results: Memory[] = [];
      if (Array.isArray(data.results)) results.push(...data.results);
      if (Array.isArray(data.chunks)) {
        results.push(...data.chunks);
      } else if (data.chunks && typeof data.chunks === 'object') {
        results.push(...Object.values(data.chunks));
      }
      setMemories(results.filter((item) => item && typeof item === 'object'));
      setLastUpdated(new Date().toLocaleString());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      );
      setMemories([]);
    } finally {
      setLoading(false);
    }
  }

  async function reflectOnMemories() {
    if (!reflectQuery.trim()) {
      setReflectError('Enter a question for Hindsight Reflect.');
      return;
    }

    setReflectLoading(true);
    setReflectError('');
    setReflection('');

    try {
      const response = await fetch('/api/hindsight/reflect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: reflectQuery.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error('Hindsight Reflect could not generate insights.');
      }

      const data = await response.json();

      if (!data.text) {
        throw new Error('No reflection text was returned by Hindsight.');
      }

      setReflection(data.text);
    } catch (err) {
      setReflectError(
        err instanceof Error ? err.message : 'Reflection failed.'
      );
    } finally {
      setReflectLoading(false);
    }
  }

  useEffect(() => {
    void searchMemories(query);
  // Initial recall only; subsequent searches are user-triggered or event-triggered.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const refreshAfterFeedback = (event: Event) => {
      const customEvent = event as CustomEvent<{ application?: string }>;
      const application = customEvent.detail?.application?.trim();
      if (application) {
        const nextQuery = `${application} deployment incidents and engineer feedback`;
        setQuery(nextQuery);
        void searchMemories(nextQuery);
      } else {
        const lastApplication = window.localStorage.getItem('deployguard-last-feedback-app');
        void searchMemories(lastApplication
          ? `${lastApplication} deployment incidents and engineer feedback`
          : 'deployment incidents and engineer feedback');
      }
    };
    window.addEventListener('deployguard-feedback-saved', refreshAfterFeedback);
    return () => window.removeEventListener('deployguard-feedback-saved', refreshAfterFeedback);
  }, []);

  return (
    <section className="deployments" id="memory-explorer">

      {/* Page Introduction */}
      <h2>Hindsight Memory Explorer</h2>

      <p>
        Explore incidents, successful fixes and engineer feedback
        remembered by DeployGuard.
      </p>

      {/* Live learning state: based on actual Hindsight recall, not demo content. */}
      <div className="risk-result learning-overview">
        <div>
          <h3>Learning State</h3>
          <p>These figures reflect the latest Hindsight recall response. They are not proof that a remembered outcome was independently verified.</p>
        </div>
        <div className="learning-comparison">
          <article>
            <span className="learning-label before-label">BEFORE FEEDBACK</span>
            <h4>{beforeFeedbackCount === null ? 'Baseline not captured' : `${beforeFeedbackCount} memories recalled`}</h4>
            <p>This is the recall count captured by Risk Analysis before the latest feedback submission, when available.</p>
          </article>
          <article>
            <span className="learning-label after-label">AFTER FEEDBACK</span>
            <h4>{memories.length} memories recalled now</h4>
            <p>{searched ? (memories.length ? 'Hindsight returned related experience for this query.' : 'Hindsight returned no matching memories for this query.') : 'Run a recall to inspect current memory.'}</p>
            <p>{hindsightSyncStatus === 'true' ? 'Latest feedback: Hindsight sync reported success.' : hindsightSyncStatus === 'false' ? 'Latest feedback: PostgreSQL saved; Hindsight sync reported a failure.' : 'No feedback sync status recorded in this browser yet.'}</p>
            <p>{lastUpdated ? `Current recall refreshed: ${lastUpdated}` : 'Current recall not refreshed yet.'}</p>
          </article>
        </div>
      </div>

      {/* Memory Search */}
      <div className="risk-result memory-search-section">
        <h3>Search Hindsight Memories</h3>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void searchMemories(query);
          }}
        >
          <div>
            <label htmlFor="memorySearch">Search memories</label>

            <input
              id="memorySearch"
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search deployment incidents..."
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search Memories'}
          </button>
        </form>

        {error && <p role="alert">{error}</p>}

        {loading && <p>Retrieving memories from Hindsight...</p>}
      </div>

      {/* Retrieved Memories Table */}
      {!loading && searched && !error && (
        <div className="risk-result retrieved-memory-section">
          <div className="memory-table-heading">
            <div>
              <h3>Retrieved Memories</h3>
              <p>
                Experiences recalled from your Hindsight memory bank.
              </p>
            </div>

            <span className="memory-count">
              {memories.length} Records
            </span>
          </div>

          {memories.length === 0 ? (
            <p>No matching memories found.</p>
          ) : (
            <div className="memory-table-wrapper">
              <table className="memory-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Memory Details</th>
                    <th>Memory Type</th>
                    <th>Remembered</th>
                  </tr>
                </thead>

                <tbody>
                  {memories.map((memory, index) => (
                    <tr key={memory.id || index}>
                      <td className="memory-number">
                        {String(index + 1).padStart(2, '0')}
                      </td>

                      <td className="memory-content">
                        {memory.text || 'Memory content unavailable.'}

                        {memory.id && (
                          <small>ID: {memory.id}</small>
                        )}
                      </td>

                      <td>
                        <span className="memory-type">
                          {memory.type || 'General'}
                        </span>
                      </td>

                      <td className="memory-date">
                        {memory.mentioned_at
                          ? new Date(memory.mentioned_at).toLocaleString()
                          : 'Not available'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Hindsight Reflect */}
      <div className="risk-result reflect-section">
        <div className="reflect-heading">
          <div>
            <span className="learning-label after-label">
              HINDSIGHT INTELLIGENCE
            </span>

            <h3>Reflect Insights</h3>

            <p>
              Go beyond remembering incidents. Analyze past experiences
              to discover root causes, successful fixes and prevention
              strategies.
            </p>
          </div>

          <div className="reflect-symbol">✳</div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void reflectOnMemories();
          }}
        >
          <div>
            <label htmlFor="reflectQuery">
              What should DeployGuard reflect on?
            </label>

            <textarea
              id="reflectQuery"
              rows={3}
              value={reflectQuery}
              onChange={(event) => setReflectQuery(event.target.value)}
              placeholder="Ask Hindsight to analyze previous incidents..."
            />
          </div>

          <button type="submit" disabled={reflectLoading}>
            {reflectLoading
              ? 'Analyzing Experiences...'
              : '✳ Generate Reflection'}
          </button>
        </form>

        {reflectLoading && (
          <p role="status">
            Hindsight is analyzing stored experiences...
          </p>
        )}

        {reflectError && (
          <p role="alert">{reflectError}</p>
        )}

        {reflection && (
          <div className="reflection-result">
            <div className="reflection-result-heading">
              <span>REFLECTION COMPLETE</span>
              <span>Hindsight</span>
            </div>

            <div className="markdown-result">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {reflection}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>

    </section>
  );
}

export default MemoryExplorer;
