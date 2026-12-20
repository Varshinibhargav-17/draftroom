

\# Draftroom — Product Engineering Write-up



\## Version 1



\- Conversational creative workspace

\- fal Agent SDK integration and progress polling

\- Clarification questions and generation approvals

\- Image previews, downloads and refinement

\- Local conversation history

\- Separate mock and live modes



\## Version 2



\- Media uploads — work with existing creative assets.

\- Video generation and playback — expand creative possibilities.

\- Streaming — provide faster conversational feedback.

\- Model selection and cost estimates — improve control over generation.

\- Authentication and persistent storage — support secure, cross-device access.

\- Reusable skills — reduce repetitive creative work.



\## Problem



While exploring existing creative AI tools, I felt that the first-time user experience could be overwhelming. Users often need to understand models, configurations and generation options before they can explore an idea.



With Draftroom, I wanted to make that process feel more conversational. The user should be able to describe what they want without first learning how the underlying generation system works.



\## Product Decisions



I prioritized the conversation, visible progress, clarification questions, generation approvals and image refinement. These features support the journey from an initial idea to an improved result.



I also included conversation history so users can return to earlier ideas without starting over.



Rather than introducing authentication, multiple media formats and advanced configurations immediately, I focused on keeping the initial experience simple and making the core integration understandable.



\## Implementation and Challenges



I built Draftroom with Next.js, TypeScript and the fal Agent SDK, keeping provider credentials on the server.



One challenge was obtaining the required AGENT-scoped key because the dashboard did not expose that preset. After investigating the official fal CLI source, I successfully created the key through the CLI.



I also separated mock and live execution so that interface behaviour, approvals, history and refinement could be tested independently of paid generation.



Mock workflows and production build checks passed. However, live SDK testing returned "Account is locked" due to the account's credit limitation. Actual image generation therefore remains unverified. This limitation is documented rather than presenting simulated output as real generation.



\## What I Learned



This assignment helped me understand that building an AI product involves more than connecting a model to an interface. Managing asynchronous responses, preserving conversation context, handling uncertain requests and communicating failures are equally important.



With more time, my immediate priority would be verifying live generation, followed by media uploads and improving the responsiveness of the conversation.



S Varshini



