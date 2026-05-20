import { LLMError } from "../Error/index.js";

// Minimal Copilot client stub.
export class CopilotClient {
    apiKey: string | undefined;
    constructor(opts: { apiKey?: string }) {
        this.apiKey = opts.apiKey;
    }

    async messages_create_unsupported() {
        throw new LLMError(
            "Copilot provider selected but Copilot integration is not implemented.\n" +
                "Install and implement a Copilot client, or set MODEL_PROVIDER=anthropic."
        );
    }

    get messages() {
        return {
            create: async (opts: any) => {
                return this.messages_create_unsupported();
            },
        };
    }
}
