
# Draftroom — Product Engineering Write-up

## Version 1

- Conversational creative workspace
- fal Agent SDK integration and progress polling
- Clarification questions and generation approvals
- Image previews, downloads and refinement workflow
- Browser-local conversation history
- Mock agent testing and supplementary real image generation

## Version 2

- Media uploads — work with existing creative assets.
- Video generation — expand creative possibilities.
- Streaming responses — improve conversational feedback.
- Model selection and cost estimates — give users greater control.
- Authentication and persistent history — support cross-device access.
- Reusable skills — simplify repetitive creative tasks.

## The Problem

While exploring existing AI creative platforms, I noticed that the first-time experience could feel overwhelming, especially for someone unfamiliar with different models and generation settings.

With Draftroom, I wanted to simplify that experience. A user should be able to start with an idea and gradually develop it through conversation without having to understand the underlying technology.

## Product Decisions

I prioritized the conversational interface, visible generation progress, clarification questions, approval controls and image refinement. I also included conversation history so users could revisit previous ideas without starting over.

I deliberately kept the interface minimal and focused on image generation instead of introducing authentication, video generation and advanced configuration within the initial time budget.

## Implementation and Challenges

I built Draftroom using Next.js, TypeScript and the fal Agent SDK, keeping the provider logic separate from the interface and credentials on the server.

One challenge was obtaining an AGENT-scoped API key, as the required preset was not available in my fal dashboard. After investigating the official fal CLI, I successfully created the required key.

However, further testing returned an account-lock error, and the minimum available credit purchase was $10.

Rather than stopping at a simulated prototype, I tested the agent interaction workflows in mock mode and added Cloudflare Workers AI as a supplementary image generation provider.

This allowed me to validate actual prompt-to-image generation, previews and downloads while preserving the original fal Agent SDK implementation. The attached demonstration shows the Cloudflare generation flow, while live fal generation remains unverified.

## What I Learned

Building Draftroom helped me understand that an AI product is not just about connecting a model to an interface. The first-time user experience, asynchronous responses, conversation context and failure handling are equally important.

Separating the generation provider from the interface also allowed me to continue testing despite an external dependency being unavailable.

My immediate next priority would be verifying the live fal integration, followed by media uploads and video generation.

S Varshini
