
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type Memory = {
  id?: string;
  text?: string;
  content?: string;
  type?: string;
};

type Classification = 'DEMO' | 'TEST' | 'LIVE';

function RiskAnalysis() {
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState('Development');
  const [classification, setClassification] =
    useState<Classification>('DEMO');

  const [analysis, setAnalysis] = useState('');
  const [memories, setMemories] = useState<Memory[]>([]);

  const [loading, setLoading] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [error, setError] = useState('');

  const [previousConfiguration, setPreviousConfiguration] =
    useState('');

  const [updatedConfiguration, setUpdatedConfiguration] =
    useState('');

  async function handleAnalyze(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!name.trim()) {
      setError('Please enter an application name.');
      return;
    }

    setLoading(true);
    setError('');
    setAnalysis('');
    setMemories([]);
    setFeedbackMessage('');

    try {
      // Step 1: Retrieve related Hindsight memories.
      const query =
        `${name.trim()} deployment risks, previous failures and successful fixes`;

      // Hindsight is supplementary: if recall is temporarily unavailable,
      // continue to Groq rather than blocking the entire risk analysis.
      try {
        const memoryResponse = await fetch('/api/hindsight/recall', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });

        if (memoryResponse.ok) {
          const memoryData = await memoryResponse.json();
          const recalledMemories: Memory[] = [];
          if (Array.isArray(memoryData.results)) recalledMemories.push(...memoryData.results);
          if (Array.isArray(memoryData.chunks)) {
            recalledMemories.push(...memoryData.chunks);
          } else if (memoryData.chunks && typeof memoryData.chunks === 'object') {
            recalledMemories.push(...Object.values(memoryData.chunks));
          }
          setMemories(recalledMemories.filter(
            (item): item is Memory => Boolean(item && typeof item === 'object')
          ));
          window.localStorage.setItem('deployguard-before-feedback-app', name.trim());
          window.localStorage.setItem('deployguard-before-feedback-memory-count', String(recalledMemories.length));
        }
      } catch {
        setMemories([]);
        window.localStorage.removeItem('deployguard-before-feedback-app');
        window.localStorage.removeItem('deployguard-before-feedback-memory-count');
      }

      // Step 2: Ask Groq to analyze the deployment. The backend also performs
      // its own guarded Hindsight recall and uses PostgreSQL feedback.
      const params = new URLSearchParams({
        name: name.trim(),
        environment,
        classification,
      });

      const response = await fetch(
        `/api/groq/analyze?${params.toString()}`
      );

      if (!response.ok) {
        const message = await response.text();

        throw new Error(
          message || 'AI deployment analysis failed.'
        );
      }

      const result = await response.text();

      setAnalysis(result);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function saveFeedback(
    outcome: 'SUCCESS' | 'FAILED'
  ) {
    if (
      feedbackLoading ||
      !analysis ||
      !name.trim()
    ) {
      return;
    }

    setFeedbackLoading(true);
    setFeedbackMessage('');
    setError('');

    try {
      // Step 3: Save engineer feedback.
      const response = await fetch(
        '/api/hindsight/feedback',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            application: name.trim(),
            environment,
            classification,
            recommendation: analysis,
            outcome,

            previousConfiguration:
              previousConfiguration.trim(),

            updatedConfiguration:
              updatedConfiguration.trim(),

            details:
              outcome === 'SUCCESS'
                ? 'Engineer submitted feedback that the recommendation worked successfully. Outcome has not been independently verified.'
                : 'Engineer submitted feedback that the recommendation did not work. Outcome has not been independently verified.',
          }),
        }
      );

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(responseText || `Feedback request failed: ${response.status}`);
      }

      let feedbackResult: { message?: string; hindsightSynced?: boolean } = {};
      try {
        feedbackResult = JSON.parse(responseText);
      } catch {
        // Keep a useful fallback for an unexpected non-JSON success response.
      }

      setFeedbackMessage(
        feedbackResult.message || (outcome === 'SUCCESS'
          ? 'Success feedback saved to PostgreSQL.'
          : 'Failure feedback saved to PostgreSQL.')
      );
      window.localStorage.setItem('deployguard-last-feedback-app', name.trim());
      window.localStorage.setItem('deployguard-last-feedback-hindsight-synced', String(feedbackResult.hindsightSynced === true));
      window.dispatchEvent(new CustomEvent('deployguard-feedback-saved', {
        detail: { application: name.trim() },
      }));

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save feedback.'
      );
    } finally {
      setFeedbackLoading(false);
    }
  }

  return (
    <section
      id="risk-analysis"
      className="deployments"
    >
      <h2>Deployment Risk Analysis</h2>

      <p>
        Intelligent deployment monitoring powered by
        Groq AI and Hindsight memory.
      </p>

      {/* Deployment analysis form */}
      <form onSubmit={handleAnalyze}>

        <div>
          <label htmlFor="applicationName">
            Application Name
          </label>

          <input
            id="applicationName"
            type="text"
            placeholder="e.g. PaymentService"
            value={name}
            onChange={(event) =>
              setName(event.target.value)
            }
            disabled={loading || feedbackLoading}
          />
        </div>

        <div>
          <label htmlFor="environment">
            Environment
          </label>

          <select
            id="environment"
            value={environment}
            onChange={(event) =>
              setEnvironment(event.target.value)
            }
            disabled={loading || feedbackLoading}
          >
            <option value="Development">
              Development
            </option>

            <option value="Staging">
              Staging
            </option>

            <option value="Production">
              Production
            </option>
          </select>
        </div>

        <div>
          <label htmlFor="classification">
            Data Classification
          </label>

          <select
            id="classification"
            value={classification}
            onChange={(event) =>
              setClassification(
                event.target.value as Classification
              )
            }
            disabled={loading || feedbackLoading}
          >
            <option value="DEMO">
              Demo Data
            </option>

            <option value="TEST">
              Test Data
            </option>

            <option value="LIVE">
              Live Operational Data
            </option>
          </select>

          <small>
            Select LIVE only when the feedback represents
            an actual operational deployment.
          </small>
        </div>

        <button
          type="submit"
          disabled={loading || feedbackLoading}
        >
          {loading
            ? 'Checking memories and analyzing...'
            : 'Analyze Deployment'}
        </button>

      </form>

      {/* Error message */}
      {error && (
        <p
          role="alert"
          style={{ color: '#dc2626' }}
        >
          {error}
        </p>
      )}

      {/* Loading message */}
      {loading && (
        <p>
          Searching past incidents and generating your
          analysis...
        </p>
      )}

      {/* Hindsight memory results */}
      {memories.length > 0 && (
        <div className="risk-result">

          <h3>Hindsight Memory Explorer</h3>

          <p>
            DeployGuard retrieved {memories.length}
            {' '}related memory records.
          </p>

          <small>
            Retrieved memories are supplementary context,
            not independently verified evidence.
          </small>

          {memories.map((memory, index) => (
            <article key={memory.id || index}>

              <h4>
                Remembered Incident {index + 1}
              </h4>

              <p>
                {memory.text ||
                  memory.content ||
                  'Memory details unavailable.'}
              </p>

              {memory.type && (
                <small>
                  Memory type: {memory.type}
                </small>
              )}

            </article>
          ))}

        </div>
      )}

      {/* AI analysis result */}
      {analysis && (
        <div className="risk-result">

          <h3>AI Deployment Analysis</h3>

          <div className="markdown-result">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
            >
              {analysis}
            </ReactMarkdown>
          </div>

        </div>
      )}

      {/* Engineer feedback */}
      {analysis && (
        <div className="risk-result">

          <h3>Engineer Feedback</h3>

          <p>
            Did the AI recommendation work?
            Submit the actual outcome so DeployGuard
            can learn from experience.
          </p>

          <p>
            Application: <strong>{name}</strong>
          </p>

          <p>
            Environment: <strong>{environment}</strong>
          </p>

          <p>
            Classification: <strong>{classification}</strong>
          </p>

          <div>
            <label htmlFor="previousConfiguration">
              Previous Configuration (Optional)
            </label>

            <input
              id="previousConfiguration"
              type="text"
              placeholder="e.g. DB connection pool size: 10"
              value={previousConfiguration}
              onChange={(event) =>
                setPreviousConfiguration(
                  event.target.value
                )
              }
              disabled={feedbackLoading}
            />
          </div>

          <div>
            <label htmlFor="updatedConfiguration">
              Updated Configuration (Optional)
            </label>

            <input
              id="updatedConfiguration"
              type="text"
              placeholder="e.g. DB connection pool size: 30"
              value={updatedConfiguration}
              onChange={(event) =>
                setUpdatedConfiguration(
                  event.target.value
                )
              }
              disabled={feedbackLoading}
            />
          </div>

          <button
            type="button"
            disabled={feedbackLoading}
            onClick={() => saveFeedback('SUCCESS')}
          >
            {feedbackLoading
              ? 'Saving...'
              : '✓ Worked'}
          </button>

          <button
            type="button"
            disabled={feedbackLoading}
            onClick={() => saveFeedback('FAILED')}
          >
            {feedbackLoading
              ? 'Saving...'
              : "✕ Didn't Work"}
          </button>

          {feedbackMessage && (
            <p
              role="status"
              style={{ color: '#16834a' }}
            >
              {feedbackMessage}
            </p>
          )}

        </div>
      )}

    </section>
  );
}

export default RiskAnalysis;
