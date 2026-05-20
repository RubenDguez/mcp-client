import dotenv from "dotenv";
import Server from "./server/index.js";
import ModelProviderConfig from "./utils/ModelProviderConfig.js";
import { ConfigError } from "./Error/index.js";

dotenv.config({ quiet: true, override: true });

function getServerScriptPath(args: string[]): string | null {
    if (args.length < 3) {
        console.log("Usage: node index.ts <path_to_server_script>");
        return null;
    }

    return args[2];
}

async function main() {
    const serverScriptPath = getServerScriptPath(process.argv);
    if (!serverScriptPath) {
        throw new ConfigError("Server script path is required as a command-line argument");
    }

    const { modelProvider, modelName, apiKey } = ModelProviderConfig.getConfig();

    const server = new Server(modelProvider, apiKey, modelName);
    let exitCode = 0;

    try {
        await server.connectToServer(serverScriptPath);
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
