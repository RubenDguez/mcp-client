import { Anthropic } from "@anthropic-ai/sdk";

export class AnthropicClient {
    client: Anthropic;
    constructor(opts: { apiKey?: string }) {
        this.client = new Anthropic({ apiKey: opts.apiKey });
    }

    get messages() {
        return {
            create: async (opts: any) => {
                return this.client.messages.create(opts);
            },
        };
    }
}
