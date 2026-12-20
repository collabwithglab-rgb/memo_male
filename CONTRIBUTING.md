# Contributing to Memo Male

Thank you for your interest in contributing to **Memo Male**! Every bug report,
suggestion, documentation improvement, and pull request helps make studying
faster, cleaner, and more effective for everyone.

## Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md) in all
interactions within this repository.

## Development Setup

### Prerequisites

- **Node.js** 20+ (22 LTS recommended)
- **npm** 10+

### Local Setup

```bash
git clone https://github.com/collabwithglab-rgb/memo_male.git
cd memo_male
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js development server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run the Vitest unit test suite |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Build the production bundle and PWA service worker |
| `npm run start` | Serve the compiled production build locally |

## Core Architecture Principles

Before opening a PR, please keep these project principles in mind:

1. **100% Offline-First & Privacy-First:** User notes, stats, and settings live locally in IndexedDB/localStorage. Do not introduce third-party analytics, tracking pixels, external fonts, or remote storage dependencies.
2. **Design System & Accessibility:** Follow [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), support both Light and Dark mode (`dark:` classes) with WCAG 2.1 AA contrast (`>= 4.5:1`), respect `prefers-reduced-motion`, and maintain comfortable touch targets (`>= 40-44px`).
3. **Mobile & Landscape First:** Test changes on Desktop, Mobile portrait (`390x844`), and Mobile landscape (`844x390`).
4. **Tests & Quality Gates:** Add or update unit tests in `src/utils/__tests__/` for any logic change in SM-2, tokenizer/NLP, storage/import, or gamification.

## Pull Request Process

1. Fork the repository and create a branch from `public`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Make focused, well-structured commits following [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
3. Ensure all checks pass locally before submitting:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
4. Open a Pull Request against the `public` branch using the PR template and describe what changed and how you verified it.

## Reporting Bugs & Requesting Features

- **Bug reports:** Use the [Bug Report template](https://github.com/collabwithglab-rgb/memo_male/issues/new?template=bug_report.yml).
- **Feature requests:** Use the [Feature Request template](https://github.com/collabwithglab-rgb/memo_male/issues/new?template=feature_request.yml).
- **Security vulnerabilities:** Please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
