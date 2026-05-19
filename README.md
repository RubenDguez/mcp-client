# MCP Client - Copilot integration

This project ships with an Anthropic-based LLM by default and a small pluggable
hook to integrate other LLM providers (like Copilot).

How to enable Copilot (high-level):

- Set the environment variable `MODEL_PROVIDER=copilot`.
- Set `COPILOT_API_KEY` to your Copilot API key (provider-specific).
- Implement the `CopilotClient.messages.create` method in
  `index.ts` to call GitHub Copilot's API and return a response object with a
  `content` array compatible with the Anthropic client shape used in this
  project (each item should have a `type` and `text` field for text responses).

Quick development tips:

- By default the code requires `ANTHROPIC_API_KEY` unless you set
  `MODEL_PROVIDER=copilot` and implement the Copilot client.
- If you prefer to continue using Anthropic, set `MODEL_PROVIDER=anthropic` or
  leave it unset.

OpenAI support:

- Set `MODEL_PROVIDER=openai`.
- Set `OPENAI_API_KEY` to your OpenAI API key.
- The project includes a minimal `OpenAIClient` wrapper in `index.ts` that
  maps the local `messages.create` calls to the OpenAI Chat Completions API.
  It returns a response object with a `content` array where each item has
  `type: 'text'` and `text: string` so the rest of the code can remain
  provider-agnostic.

Note: Install dependencies after updating `package.json`:

```bash
npm install
```

If you want, I can implement a working `CopilotClient` here if you provide the
Copilot API endpoint and expected request/response format (or allow me to add a
third-party Copilot SDK dependency).
