import dotenv from "dotenv";
import Server from "./server/index.js";
import ModelProviderConfig from "./utils/ModelProviderConfig.js";
import { ConfigError } from "./Error/index.js";
import fs from 'fs';
import path from 'path';

dotenv.config({ quiet: true, override: true });

function getServerScriptPath(args: string[]): string | null {
    if (args.length < 3) {
        console.log("Usage: node index.ts <path_to_server_script>");
        return null;
    }

    return args[2];
}

async function main() {
    const { modelProvider, modelName, apiKey } = ModelProviderConfig.getConfig();

    const server = new Server(modelProvider, apiKey, modelName);
    let exitCode = 0;

    try {
        const mcpJson = fs.readFileSync(path.resolve('mcp.json'), 'utf-8');
        const mcpConfig: any = JSON.parse(mcpJson);
        if (!mcpConfig.servers) {
            throw new ConfigError("Invalid mcp.json: 'servers' field is required");
        }

        for (const [serverName, serverConfig] of Object.entries(mcpConfig.servers)) {
            const cfg: any = serverConfig;
            await server.connectToServer(serverName, cfg.command, cfg.args);
        }

        console.log({ tools: server.toolList.map((t) => t.name) });

        await server.chatLoop();
    } catch (e) {
        console.error(e);
        exitCode = 1;
    } finally {
        await server.cleanup();
        process.exit(exitCode);
    }
}

main();
