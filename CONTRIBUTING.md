# Contributing to VisionAI

Thanks for helping improve VisionAI.

## Local setup

1. Install dependencies:

```bash
npm run install-all
```

2. Copy the backend environment file:

```bash
copy server\.env.example server\.env
```

3. Add a valid `OPENROUTER_API_KEY` to `server/.env`.

4. Start the development servers:

```bash
npm run dev
```

## Development guidelines

- Keep changes focused and minimal.
- Prefer fixing the root cause over adding temporary workarounds.
- Update documentation when behavior changes.
- Verify backend and frontend changes locally before opening a pull request.

## Pull requests

Include a short summary of the change, testing notes, and screenshots or clips when the UI changes.
