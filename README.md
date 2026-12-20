
# Draftroom

A conversational AI creative workspace built for the GoStudio.ai Product Engineering Intern assignment.

Draftroom helps users turn their ideas into visual concepts through conversation, without needing to understand AI models or complex generation settings.

## Version 1 — Implemented

- Conversational creative workspace with starter prompts
- fal Agent SDK integration
- Asynchronous response polling and progress updates
- Clarification questions and generation approvals
- Image previews, downloads and refinement workflow
- Browser-local conversation history
- Responsive interface and error handling
- Mock mode for testing agent interactions
- Supplementary Cloudflare integration for real image generation

Mock agent workflows and Cloudflare image generation have been tested successfully. Live fal generation remains unverified due to an account restriction.

## Version 2 — Planned

- Media uploads — allow users to work with existing creative assets.
- Video generation and playback — expand creative possibilities.
- Streaming responses — provide more immediate feedback.
- Model selection and cost estimates — improve control over generation.
- Authentication and persistent storage — support cross-device access.
- Reusable creative skills — simplify recurring creative workflows.

## Product Demonstration

[Watch the Draftroom demonstration](https://drive.google.com/file/d/13-aRxVU4liOjkoExQR4K9Vto0qpm5hgo/view?usp=sharing)

The recording demonstrates real prompt-to-image generation, image previews and downloads using the supplementary Cloudflare integration.

The primary fal Agent SDK implementation is included in this repository.

## Product Approach

Creative AI tools can feel overwhelming to first-time users, particularly when they require an understanding of different models and generation parameters.

Draftroom focuses on an approachable, image-first experience. Users can begin with an idea, describe their requirements through conversation and gradually refine their visual concepts.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- fal Agent SDK (`@fal-ai/client`)
- Cloudflare Workers AI
- Next.js Route Handlers
- Browser localStorage

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm
- A funded fal account and AGENT-scoped API key for live mode
- A Cloudflare account and Workers AI credentials for supplementary image generation

### Installation

```bash
git clone https://github.com/Varshinibhargav-17/draftroom.git
cd draftroom
npm ci
```

Create a `.env.local` file using `.env.example` as a reference.

### Execution Modes

Draftroom supports three independent execution modes.

#### 1. Mock Mode

```env
AGENT_MODE=mock
```

Mock mode requires no external API credentials or credits.

It supports testing conversation flows, progress updates, clarification questions, approval controls, image previews and refinement interactions.

Mock outputs are simulated and do not represent actual AI-generated media.

#### 2. Live Mode — fal Agent SDK

```env
AGENT_MODE=live
FAL_KEY=your_agent_api_key
```

An AGENT-scoped API key and a funded, unlocked fal account are required.

If the AGENT preset is unavailable in the fal dashboard, the key can be created using the official fal CLI:

```bash
pip install --upgrade fal
fal auth login
fal keys create --preset AGENT --desc "Draftroom"
```

#### 3. Supplementary Image Generation — Cloudflare

```env
AGENT_MODE=demo
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
```

This mode uses Cloudflare Workers AI with FLUX.1 Schnell to generate real images from text prompts.

It supports image generation, previews and downloads. The fal agent's clarification, approval and artifact-refinement workflows are not supported in this mode.

The Cloudflare integration is supplementary and does not replace the primary fal Agent SDK implementation.

Keep all API credentials server-side and never commit `.env.local` to GitHub.

### Run the Application

```bash
npm run dev
```

Open `http://localhost:3000` or the port displayed in the terminal.

Restart the application after changing environment variables.

## Architecture

Draftroom separates the user interface, conversation state and generation providers.

- `src/components` — chat interface, sidebar and response components.
- `src/hooks` — conversation state, history and response polling.
- `src/app/api` — server-side API endpoints.
- `src/lib/fal` — primary fal Agent SDK integration.
- `src/lib/mock` — simulated agent workflows.
- `src/lib/cloudflare` — supplementary real image generation.
- `src/types` — shared request and response types.

The fal integration uses `responses.create`, `responses.retrieve` and `responses.answer` to manage asynchronous agent responses and user interactions.

Provider credentials remain on the server.

## Testing

### Mock Agent Workflows

| Prompt | Expected behaviour |
| --- | --- |
| Create a minimalist product photograph | Simulated response and progress updates |
| mock: clarification | Interactive clarification questions |
| mock: approval | Generation approval or rejection |
| mock: media | Sample image preview and download |

After submitting `mock: media`, select **Refine image** and enter a follow-up prompt to test the refinement workflow.

### Real Image Generation

In Cloudflare mode, try:

> Create a premium skincare product photo with a green glass bottle on a cream pedestal, soft natural sunlight and a minimalist background.

### Development Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
```

ESLint, TypeScript and production build checks passed during development.

## Implementation Challenge

During development, the fal dashboard did not display the required AGENT permission preset. This was resolved by creating an AGENT-scoped API key through the official fal CLI.

Subsequent live SDK testing returned an "Account is locked" error. The account had no credits, and the minimum available credit purchase was $10.

Rather than stopping at a simulated prototype, I continued testing the agent interactions in mock mode and integrated Cloudflare Workers AI as a supplementary provider to validate the prompt-to-image experience.

The original fal Agent SDK implementation remains intact.

## Testing Status

| Functionality | Status |
| --- | --- |
| Conversational interface | Tested |
| Conversation history | Tested |
| Mock clarification and approvals | Tested |
| Mock refinement workflow | Tested |
| Cloudflare image generation | Tested |
| Image previews and downloads | Tested |
| Live fal Agent SDK generation | Implemented, not verified |

A reviewer with an active, funded fal account can configure live mode to evaluate the primary integration.

## Current Limitations

- Live fal generation requires further verification.
- Cloudflare mode supports text-to-image generation without advanced agent interactions.
- Conversation history is stored locally in the browser.
- Cloudflare-generated images are stored temporarily in server memory and may become unavailable after expiration or a server restart.
- Authentication and public deployment spending protections are outside the current prototype scope.

## Product Write-up

[Read the product engineering write-up](./WRITEUP.md)

## References

- [fal Agent SDK](https://fal.ai/docs/documentation/agent/sdk)
- [fal Agent SDK Quickstart](https://fal.ai/docs/documentation/agent/sdk/quickstart)
- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/)

## Author

S Varshini
