# CampusCircle — Frontend (React + Vite)

```bash
npm install
cp .env.example .env   # Vite proxies relative /api requests to the local API
npm run dev
```

Pages are organized by route under `src/pages/`; shared UI in `src/components/`;
API access in `src/services/`; auth state in `src/context/AuthContext.jsx`.
Foundation pages exist for routing/structure only — business logic is added
phase by phase (see /docs/development-phases.md).
