
# Draftroom

A conversational AI creative workspace built for the GoStudio.ai Product Engineering Intern assignment.

## Version 1 — Implemented

- Conversational workspace for exploring and creating visual concepts.
- fal Agent SDK integration with request status polling.
- Clarification questions and generation approvals.
- Image previews, downloads and follow-up refinement.
- Browser-local conversation history.
- Responsive interface and error handling.
- Separate mock and live execution modes.

The mock workflows have been tested. Live media generation is implemented but remains unverified because the fal account is currently locked due to insufficient credits.

## Version 2 — Planned

- Image and video uploads: enable users to work with their own creative assets.
- Video generation and playback: support more creative output formats.
- Streaming responses: provide more immediate feedback.
- Model selection and cost estimates: give users more control over quality and spending.
- Authentication and database-backed history: support secure access across devices.
- Reusable creative skills: simplify recurring creative workflows.

## Overview

Draftroom helps users turn an initial idea into a visual concept through conversation, without requiring them to understand individual AI models or generation parameters.

The interface focuses on a simple workflow: describe an idea, review or clarify it when necessary, generate media, and refine the result.

## Tech Stack

- Next.js 16 and React 19
- TypeScript
- Tailwind CSS
- fal Agent SDK (`@fal-ai/client`)
- Next.js Route Handlers
- Browser localStorage

## Getting Started

Requirements:

- Node.js 22.22 or later
- npm
- A funded fal account and an AGENT-scoped API key for live generation

Clone the repository:

```bash
git clone https://github.com/Varshinibhargav-17/draftroom.git
cd draftroom
npm ci
```

Create a `.env.local` file using `.env.example` as a reference.

### Mock Mode

```env
AGENT_MODE=mock
FAL_KEY=
```

Start the application:

```bash
npm run dev
```

Open http://localhost:3000.

Mock mode requires no API key or credits. All responses and sample media are explicitly labelled as simulated.

### Live Mode

```env
AGENT_MODE=live
FAL_KEY=your_agent_api_key
```

Use an API key created with the AGENT permission preset. Keep the key on the server and never commit it to GitHub.

If the AGENT preset is unavailable in the fal dashboard, the official fal CLI supports creating it:

```bash
pip install --upgrade fal
fal auth login
fal keys create --preset AGENT --desc "Draftroom"
```

This method was successfully used during development.

Restart the application after changing the environment variables and start a new conversation when switching modes.

Live mode requires a funded, unlocked fal account. Generation can incur charges.

## Architecture

Draftroom uses a Next.js full-stack architecture:

- `src/components` — chat workspace, sidebar, responses and input controls.
- `src/hooks` — chat state, polling and conversation history.
- `src/app/api/agent` — server-side request, retrieval and answer endpoints.
- `src/lib/fal` — live fal Agent SDK integration.
- `src/lib/mock` — simulated provider for offline testing.
- `src/types` — shared API response and request types.

Both providers return a shared response format, allowing the interface to work consistently in mock and live modes.

The live integration uses `responses.create`, `responses.retrieve` and `responses.answer`. Generation review is requested before generation. Image refinement references an existing artifact within its conversation.

## Testing

Use the following prompts in mock mode:

| Prompt | Expected behaviour |
| --- | --- |
| Create a minimalist product photograph | Simulated response with progress updates |
| mock: clarification | Interactive clarification questions |
| mock: approval | Approve or reject a simulated generation |
| mock: media | Sample image preview and download |

After submitting `mock: media`, select **Refine image** and enter a follow-up prompt to test the refinement workflow.

Additional checks:

- Create, reopen and delete conversations.
- Refresh the page to verify local history.
- Verify that switching modes does not mix mock and live conversations.

Run the development checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

TypeScript, ESLint and production build checks passed during development.

## Current Limitations

- Live media generation has not yet been verified. An AGENT-scoped key was successfully created through the official fal CLI, but live SDK testing returned "Account is locked". The account has no credits, and the minimum top-up displayed is $10.
- Mock images are static test fixtures, not AI-generated output.
- Conversation history is browser-local and is not synchronized across devices.
- Mock response state is process-local and may be lost after a server restart or when requests reach different server instances.
- Provider media links may expire.
- Authentication and public live-mode spending protections are outside the current prototype scope.

A reviewer with a funded AGENT-scoped key can configure live mode and evaluate the integration locally.

## References

- [fal Agent SDK](https://fal.ai/docs/documentation/agent/sdk)
- [Agent SDK Quickstart](https://fal.ai/docs/documentation/agent/sdk/quickstart)
- [Agent Media](https://fal.ai/docs/documentation/agent/sdk/media)

## Author

S Varshini
