import MCPClientError from "../Error/MCPClient.js";

export default class ModelProviderConfig {
    public static getConfig() {
        const SUPPORTED_PROVIDERS = ["anthropic", "openai", "copilot"];
        const PROVIDER_DEFAULT_MODEL: Record<string, string | undefined> = {
            anthropic: "claude-sonnet-4-6",
            openai: "gpt-4o-mini",
            copilot: undefined,
        };
        const PROVIDER_API_KEYS: Record<string, string | undefined> = {
            anthropic: process.env.ANTHROPIC_API_KEY,
            openai: process.env.OPENAI_API_KEY,
            copilot: process.env.COPILOT_API_KEY,
        };

        const modelProvider = (process.env.MODEL_PROVIDER || "anthropic").toLowerCase();
        if (!SUPPORTED_PROVIDERS.includes(modelProvider)) {
            throw new MCPClientError(`Unsupported MODEL_PROVIDER: ${modelProvider}`);
        }

        const modelName = process.env.MODEL_NAME ?? PROVIDER_DEFAULT_MODEL[modelProvider];
        const apiKey = PROVIDER_API_KEYS[modelProvider];

        if (!apiKey)
            throw new MCPClientError(`API_KEY is not set for the selected model provider: ${modelProvider}`);
        return { modelProvider, modelName, apiKey };
    }
}
