# DeployGuard AI — Handover Notes

- Added Windows DPAPI-encrypted local credential setup (`setup-secrets.ps1`).
- Added `start-backend.ps1` to load credentials into the backend process without printing them.
- Added `start-frontend.ps1`.
- Groq and Hindsight keys are validated when their integrations are called, not during Spring context creation.
- Added an isolated H2 test profile so Spring context tests do not require PostgreSQL or external API keys.
- Normal runtime still requires PostgreSQL to be running and the `deployguard` database to exist.

Credentials are encrypted for the current Windows user and machine and stored outside this project. They are not included in this ZIP or Git. Run the included test command on your Windows machine to validate the local setup.
