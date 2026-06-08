import type { EngineRequest, EngineResponse } from "@cwb/shared";
import type { BridgeEngine } from "@cwb/bridge-core";

export interface OpenAiResponsesEngineOptions {
  responder?: (input: EngineRequest) => Promise<EngineResponse | null>;
}

export function createOpenAiResponsesEngine(
  options: OpenAiResponsesEngineOptions = {}
): BridgeEngine {
  return {
    name: "openai-responses",
    async respond(input) {
      if (options.responder) {
        return options.responder(input);
      }
      return {
        text: `OpenAI Responses placeholder reply: ${input.text}`
      };
    }
  };
}
