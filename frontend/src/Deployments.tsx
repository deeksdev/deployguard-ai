
import { useCallback, useEffect, useState } from 'react';

type Deployment = {
  id: number;
  name: string;
  environment: string;
  status: string;
  createdAt: string;
};

const STATUSES = ['Pending', 'Running', 'Success', 'Failed'];

function Deployments() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchDeployments = useCallback(async (manualRefresh = false) => {
    if (manualRefresh) setRefreshing(true);

    try {
      const response = await fetch('/api/deployments');

      if (!response.ok) {
        throw new Error(`Failed to fetch deployments (${response.status})`);
      }

      const data: Deployment[] = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Invalid deployment data received');
      }

      setDeployments(data);
      setError('');
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Could not load deployments. Check the backend.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const notifyDashboard = () => {
    window.dispatchEvent(new CustomEvent('deployments-updated'));
  };

  const deleteDeployment = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this deployment?')) {
      return;
    }

    try {
      setDeletingId(id);
      setError('');

      const response = await fetch(`/api/deployments/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete deployment');
      }

      await fetchDeployments();
      notifyDashboard();
    } catch (err) {
      console.error('Delete error:', err);
      setError('Could not delete deployment. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    if (!STATUSES.includes(status)) return;

    try {
      setUpdatingId(id);
      setError('');

      const response = await fetch(
        `/api/deployments/${id}/status?status=${encodeURIComponent(status)}`,
        { method: 'PUT' }
      );

      if (!response.ok) {
        throw new Error('Failed to update deployment status');
      }

      await fetchDeployments();
      notifyDashboard();
    } catch (err) {
      console.error('Update error:', err);
      setError('Could not update deployment status. Please try again.');
      await fetchDeployments();
    } finally {
      setUpdatingId(null);
    }
  };

  useEffect(() => {
    fetchDeployments();

    const handleDeploymentCreated = () => {
      fetchDeployments();
    };

    window.addEventListener(
      'deployment-created',
      handleDeploymentCreated
    );

    return () => {
      window.removeEventListener(
        'deployment-created',
        handleDeploymentCreated
      );
    };
  }, [fetchDeployments]);

  const getStatusClass = (status: string) => {
    const normalized = status?.toLowerCase();

    return STATUSES.some(
      (item) => item.toLowerCase() === normalized
    )
      ? normalized
      : 'pending';
  };

  return (
    <section className="deployments">
      <div className="section-heading">
        <div>
          <span className="section-eyebrow">RELEASE MANAGEMENT</span>
          <h2>Recent Deployments</h2>
        </div>

        <button
          type="button"
          className="text-button"
          onClick={() => fetchDeployments(true)}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="empty-state">
          <span>◌</span>
          <strong>Loading deployments...</strong>
          <p>Fetching your deployment history.</p>
        </div>
      ) : deployments.length === 0 ? (
        <div className="empty-state">
          <span>⇧</span>
          <strong>No deployments found</strong>
          <p>Create your first deployment to see it here.</p>
        </div>
      ) : (
        <div style={{ width: '100%', overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Application</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {deployments.map((deployment) => (
                <tr key={deployment.id}>
                  <td>
                    <strong>{deployment.name}</strong>
                  </td>

                  <td>{deployment.environment}</td>

                  <td>
                    <select
                      aria-label={`Status for ${deployment.name}`}
                      className={`deployment-status ${getStatusClass(
                        deployment.status
                      )}`}
                      value={
                        STATUSES.includes(deployment.status)
                          ? deployment.status
                          : 'Pending'
                      }
                      disabled={
                        updatingId === deployment.id ||
                        deletingId === deployment.id
                      }
                      onChange={(event) =>
                        updateStatus(deployment.id, event.target.value)
                      }
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === deployment.id && (
                      <small> Saving...</small>
                    )}
                  </td>

                  <td>
                    {deployment.createdAt
                      ? new Date(deployment.createdAt).toLocaleString()
                      : '—'}
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => deleteDeployment(deployment.id)}
                      disabled={
                        deletingId === deployment.id ||
                        updatingId === deployment.id
                      }
                      style={{
                        padding: '8px 12px',
                        border: '1px solid #efd9d5',
                        borderRadius: '7px',
                        color: '#bd716b',
                        background: '#fff8f6',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {deletingId === deployment.id
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default Deployments;
