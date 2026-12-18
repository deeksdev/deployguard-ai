# DeployGuard AI

DeployGuard AI is a deployment-risk analysis workspace built with React, TypeScript, Spring Boot, PostgreSQL, Groq, and Hindsight memory. It combines structured engineer feedback with semantic incident recall to provide cautious deployment guidance.

## Architecture

- `frontend/`: React + TypeScript + Vite dashboard.
- `backend/`: Java 25 + Spring Boot REST API.
- PostgreSQL: source of truth for deployments and structured engineer feedback.
- Groq: generates the deployment risk report.
- Hindsight: retains and recalls incident memories; recalled content is supplementary context, not independently verified evidence.

## Requirements

- Java 25
- Maven (or the included Maven wrapper)
- Node.js 22+ and npm
- PostgreSQL
- Groq API key and Hindsight API key

## Secure local configuration (Windows)

Credentials are stored outside the repository at `%LOCALAPPDATA%\DeployGuard\secrets.xml`, encrypted with Windows DPAPI for this Windows user and machine. The file is not included in Git or the project ZIP.

1. From the project root, run `powershell -ExecutionPolicy Bypass -File .\setup-secrets.ps1` once.
2. Enter the PostgreSQL password, Groq API key, and Hindsight API key. Input is hidden.
3. Start the backend whenever needed with `powershell -ExecutionPolicy Bypass -File .\start-backend.ps1`.
4. Start the frontend in another terminal with `powershell -ExecutionPolicy Bypass -File .\start-frontend.ps1`.

You do not re-enter credentials on each run. Run setup again only when a credential changes. Do not put secrets in source files, `.env`, screenshots, or Git.

Normal runtime requires PostgreSQL at `localhost:5432`, database `deployguard`, user `postgres`; the PostgreSQL service must be running and the database must exist.

## Automated tests

From `backend`, run `.\mvnw.cmd clean test` (or `mvn clean test`). The Spring context test uses an in-memory H2 database and does not need PostgreSQL or live API keys. This verifies application wiring, not live external service connectivity.

## Recommended demo flow

1. Open Risk Analysis and analyze a clearly labeled DEMO or TEST scenario.
2. Submit engineer feedback with SUCCESS or FAILED and include before/after configuration only when known.
3. Confirm the feedback response reports whether PostgreSQL saved it and whether Hindsight synchronization succeeded.
4. Open Memory Explorer and search for the application to inspect the memories Hindsight actually returns.
5. Run the same analysis again and explain which evidence came from exact PostgreSQL feedback versus semantic Hindsight recall.
6. Use LIVE classification only with actual operational data and authorization.

## Safety notes

- Engineer-submitted feedback is not independently authenticated.
- DEMO and TEST records must not be presented as production evidence.
- Historical configurations are not assumed to be current or safe rollback values.
- Do not commit `.env`, API keys, database passwords, or production data.
