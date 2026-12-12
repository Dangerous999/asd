# AS ICYBER — Roblox Asset Archive

A single-page, read-only public library for Roblox maps and models. Only the site operator can publish files.

## Local run
- Install Node.js 20+
- In this folder run `npm install`
- Run `npm start`
- Visit `http://localhost:3000`

## Private admin access
There is no visible admin button. Click the AS ICYBER logo five times quickly to open the private access dialog. Default local password is in `.env` (`ADMIN_PASSWORD=assimiassimi`). Do not publish `.env`.

## Publishing
Supported formats: `.rbxm`, `.rbxmx`, `.rbxl`, `.rbxlx`, `.zip`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.txt`, `.pdf`. One file per post, maximum 50 MB. Visitors can only browse and download.

## Deploy
Use a Node.js host with persistent storage (not static-only hosting). Set `ADMIN_PASSWORD`, `SESSION_SECRET`, and `NODE_ENV=production` in host environment variables. Keep `uploads/` and `data/` on a persistent disk. The starter uses JSON file storage and the default in-memory Express session store; for a larger public service, migrate to a database and persistent session store. Use HTTPS.
