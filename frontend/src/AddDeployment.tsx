
import { useState } from 'react';

function AddDeployment() {
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState('Development');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!name.trim()) {
      alert('Please enter an application name');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/deployments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          environment: environment,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create deployment');
      }

      const deployment = await response.json();

      window.dispatchEvent(new Event('deployment-created'));

      alert(`Deployment created successfully! ID: ${deployment.id}`);

      setName('');
      setEnvironment('Development');

    } catch (error) {
      alert('Could not create deployment. Check whether the backend is running.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="add-deployment">

      <div className="add-deployment-heading">
        <span className="section-eyebrow">DEPLOYMENT MANAGEMENT</span>
        <h2>Create New Deployment</h2>
        <p>
          Configure your application and select its deployment environment.
        </p>
      </div>

      <form onSubmit={handleSubmit}>

        <div className="form-group">
          <label htmlFor="applicationName">Application Name</label>
          <input
            id="applicationName"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Payment Service"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="environment">Deployment Environment</label>
          <select
            id="environment"
            value={environment}
            onChange={(event) => setEnvironment(event.target.value)}
          >
            <option value="Development">Development</option>
            <option value="Staging">Staging</option>
            <option value="Production">Production</option>
          </select>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Creating Deployment...' : 'Create Deployment →'}
        </button>

      </form>
    </section>
  );
}

export default AddDeployment;
