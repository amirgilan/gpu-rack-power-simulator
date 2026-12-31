# Security

- Create a unique password locally with `python3 serve.py --change-password`. Keep `private/account.json`, backups, exports and production configurations outside Git and public web roots.
- Serve the full application through the authenticated Python backend. Use HTTPS and private network access controls for remote installations, and keep the backend on loopback or a Unix socket.
- Use one WSGI worker because sessions and login throttling are process-local. A restart invalidates existing sessions.
- Keep real rack, site and infrastructure details out of screenshots and sample configurations. Browser-saved scenarios and exported files are still present after signing out.

Report suspected vulnerabilities or accidental disclosure privately to the repository owner. Include the affected version and steps to reproduce with synthetic data.
