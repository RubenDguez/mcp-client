import { AnthropicClient } from "./src/models/AnthropicClient.js";
import {
    MessageParam,
    Tool,
} from "@anthropic-ai/sdk/resources/messages/messages.mjs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import readline from "readline/promises";
import dotenv from "dotenv";
import { CopilotClient } from "./src/models/CopilotClient.js";
import { OpenAIClient } from "./src/models/OpenAIClient.js";
import OpenAI from "openai";

dotenv.config({ quiet: true, override: true });

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const COPILOT_API_KEY = process.env.COPILOT_API_KEY;
const MODEL_PROVIDER = process.env.MODEL_PROVIDER || "anthropic";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const PROVIDER_DEFAULT_MODEL: Record<string, string | undefined> = {
    anthropic: "claude-sonnet-4-6",
    openai: "gpt-4o-mini",
    copilot: undefined,
};
const MODEL_NAME = process.env.MODEL_NAME || PROVIDER_DEFAULT_MODEL[MODEL_PROVIDER];

if (MODEL_PROVIDER === "anthropic" && !ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set (required for anthropic provider)");
}
if (MODEL_PROVIDER === "copilot" && !COPILOT_API_KEY) {
    throw new Error("COPILOT_API_KEY is not set (required for copilot provider)");
}
if (MODEL_PROVIDER === "openai" && !OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not set (required for openai provider)");
}

// CopilotClient extracted to `models/CopilotClient.ts`.

// OpenAIClient extracted to `models/OpenAIClient.ts`.

class MCPClient {
    private mcp: Client;
    private anthropic: AnthropicClient;
    private transport: StdioClientTransport | null = null;
    private llm: any;
    private tools: Tool[] = [];

    constructor() {
        this.anthropic = new AnthropicClient({ apiKey: ANTHROPIC_API_KEY });
        this.mcp = new Client({ name: "mcp-client-cli", version: "1.0.0" });
        // Choose LLM provider based on MODEL_PROVIDER
        if (MODEL_PROVIDER === "copilot") {
            this.llm = new CopilotClient({ apiKey: COPILOT_API_KEY });
        } else if (MODEL_PROVIDER === "openai") {
            this.llm = new OpenAIClient({ apiKey: OPENAI_API_KEY });
        } else {
            this.llm = this.anthropic;
        }
    }

    async connectToServer(serverScriptPath: string) {
        try {
            const isJs = serverScriptPath.endsWith(".js");
            const isPy = serverScriptPath.endsWith(".py");
            if (!isJs && !isPy) {
                throw new Error("Server script must be a .js or .py file");
            }
            const command = isPy
                ? process.platform === "win32"
                    ? "python"
                    : "python3"
                : process.execPath;

            this.transport = new StdioClientTransport({
                command,
                args: [serverScriptPath],
            });
            await this.mcp.connect(this.transport);

            const toolsResult = await this.mcp.listTools();
            this.tools = toolsResult.tools.map((tool) => {
                return {
                    name: tool.name,
                    description: tool.description,
                    input_schema: tool.inputSchema,
                };
            });
            console.log(
                "Connected to server with tools:",
                this.tools.map(({ name }) => name)
            );
        } catch (e) {
            console.log("Failed to connect to MCP server: ", e);
            throw e;
        }
    }

    async processQuery(query: string) {
        const messages: MessageParam[] = [
            {
                role: "user",
                content: query,
            },
        ];

        const createOpts: any = {
            max_tokens: 1000,
            messages,
            tools: this.tools,
        };
        if (MODEL_NAME) createOpts.model = MODEL_NAME;

        const response = await this.llm.messages.create(createOpts);

        const finalText = [];

        for (const content of response.content) {
            if (content.type === "text") {
                finalText.push(content.text);
            } else if (content.type === "tool_use") {
                const toolName = content.name;
                const toolArgs = content.input as { [x: string]: unknown } | undefined;

                const result = await this.mcp.callTool({
                    name: toolName,
                    arguments: toolArgs,
                });
                finalText.push(
                    `[Calling tool ${toolName} with args ${JSON.stringify(toolArgs)}]`
                );

                messages.push({
                    role: "user",
                    content: result.content as string,
                });

                // Ask the configured LLM for a follow-up response. For Anthropic
                // this will behave the same as before; for Copilot you must
                // implement `CopilotClient.messages.create` to return a
                // compatible response shape.
                const followupOpts: any = {
                    max_tokens: 1000,
                    messages,
                };
                if (MODEL_NAME) followupOpts.model = MODEL_NAME;

                const response = await this.llm.messages.create(followupOpts);

                finalText.push(
                    Array.isArray(response.content) && response.content[0]?.type === "text"
                        ? response.content[0].text
                        : ""
                );
            }
        }

        return finalText.join("\n");
    }

    async chatLoop() {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        try {
            console.log("\nMCP Client Started!");
            console.log("Type your queries or 'quit' to exit.");

            while (true) {
                const message = await rl.question("\nQuery: ");
                if (message.toLowerCase() === "quit") {
                    break;
                }
                const response = await this.processQuery(message);
                console.log("\n" + response);
            }
        } finally {
            rl.close();
        }
    }

    async cleanup() {
        await this.mcp.close();
    }
}


async function main() {
    if (process.argv.length < 3) {
        console.log("Usage: node index.ts <path_to_server_script>");
        return;
    }
    const mcpClient = new MCPClient();
    try {
        await mcpClient.connectToServer(process.argv[2]);
        await mcpClient.chatLoop();
    } catch (e) {
        console.error("Error:", e);
        await mcpClient.cleanup();
        process.exit(1);
    } finally {
        await mcpClient.cleanup();
        process.exit(0);
    }
}

main();
