# VisionAI

VisionAI is an interview simulator that combines a Next.js frontend with an Express backend to deliver realistic mock interviews with typed or spoken answers, resume-aware prompts, interviewer personalities, pressure scoring, and audio responses.

## Features

- Resume upload and parsing for context-aware questions.
- Interview modes for technical, system design, behavioral, and FAANG-style sessions.
- Interviewer personalities such as challenging, strict, friendly, socratic, and pragmatic.
- Voice interview flow with local STT and Kokoro TTS.
- Session evaluation and final feedback generation.

## Tech Stack

- Frontend: Next.js, React
- Backend: Express.js
- Speech-to-text: faster-whisper
- Text-to-speech: Kokoro
- LLM provider: OpenRouter

## Project Structure

- `app/` - Next.js frontend
- `server/` - Express API, state machine, speech, and evaluation logic
- `README.md` - Project overview and setup
- `LICENSE` - MIT license
- `CONTRIBUTING.md` - Contribution guide
- `SECURITY.md` - Security reporting guidance

## Prerequisites

- Node.js 18 or newer
- Python 3.10+ for the speech pipeline
- An OpenRouter API key for interview generation

## Setup

1. Install dependencies from the project root:

```bash
npm run install-all
```

2. Configure the backend environment:

```bash
copy server\.env.example server\.env
```

3. Add your OpenRouter key in `server/.env`:

```env
OPENROUTER_API_KEY=your_api_key_here
```

## Run Locally

Start both apps from the project root:

```bash
npm run dev
```

This starts the Next.js frontend on http://localhost:3000 and the Express backend on http://localhost:4000.

## How It Works

1. Create a new interview from the homepage.
2. Optionally upload a resume for extra context.
3. Answer the interviewer in text mode or voice mode.
4. The backend generates the next question, updates the session state, and can synthesize interviewer audio.
5. End the session to receive feedback and evaluation.

## Environment Variables

The backend reads the following variables from `server/.env`:

- `OPENROUTER_API_KEY` - Required for question generation and feedback.
- `PORT` - Backend port, defaults to `4000`.

## Testing Notes

- The TTS endpoint can be checked with `POST /interview/synthesize`.
- The frontend voice flow uses the backend `/interview/transcribe` and `/interview/answer` endpoints.

## Contributing

See `CONTRIBUTING.md` for local workflow and pull request expectations.

## License

MIT. See `LICENSE` for details.
