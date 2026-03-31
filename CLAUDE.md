@AGENTS.md

# Dashboard Finanças

## Development Rules

### TDD is MANDATORY
Every new feature, bug fix, or refactoring MUST follow Test-Driven Development:
1. Write failing tests FIRST that describe the expected behavior
2. Implement the minimum code to make the tests pass
3. Refactor while keeping tests green

Never write implementation code without corresponding tests. Never skip tests.

### Language
- All UI text must be in Portuguese (pt-BR)
- Code, comments, commit messages, and PRs in English

### Tech Stack
- Next.js (App Router) + React + TypeScript
- SQLite via better-sqlite3 for local persistence
- Tailwind CSS for styling
- Recharts for charts
- Vitest + Testing Library for tests
- Docker Compose for deployment (port 3100)

### Testing
- Run tests: `npx vitest run`
- Run with coverage: `npx vitest run --coverage`
- Test files go in `src/__tests__/` mirroring the source structure
- Mock `better-sqlite3` with in-memory DB for database tests
- Mock `fetch` for API client tests
- Mock `recharts` for chart component tests

### Data Source
- All financial data comes from Pierre Finance API (https://docs.pierre.finance/)
- API key stored in `.env.local` as `PIERRE_API_KEY`
- Excluded categories are managed via the `excluded_categories` DB table and the Settings UI

### Commands
- `npm run dev` - development server
- `npm run build` - production build
- `npm run lint` - ESLint
- `npm test` - run all tests
- `docker compose up --build -d` - deploy via Docker (port 3100)
