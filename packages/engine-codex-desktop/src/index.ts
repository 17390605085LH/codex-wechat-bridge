import type { EngineRequest, EngineResponse } from "@cwb/shared";
import type { BridgeEngine } from "@cwb/bridge-core";

export interface CodexDesktopEngineOptions {
  responder?: (input: EngineRequest) => Promise<EngineResponse | null>;
}

export function createCodexDesktopEngine(
  options: CodexDesktopEngineOptions = {}
): BridgeEngine {
  return {
    name: "codex-desktop",
    async respond(input) {
      if (options.responder) {
        return options.responder(input);
      }
      return {
        text: `Codex Desktop placeholder reply: ${input.text}`
      };
    }
  };
}
