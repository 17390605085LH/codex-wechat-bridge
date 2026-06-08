import { createJsonStateStore, type EngineRequest, type EngineResponse, type InboundMessage, type JsonStateStore, type Logger } from "@cwb/shared";

export interface BridgeEngine {
  readonly name: string;
  respond(input: EngineRequest): Promise<EngineResponse | null>;
}

export interface BridgeTransport {
  poll(): Promise<{ messages: InboundMessage[] }>;
  sendText(toUserId: string, text: string): Promise<{ messageId: string | null }>;
}

export interface BridgePolicy {
  allowedUsers: string[];
}

export interface BridgeCoordinatorOptions {
  transport: BridgeTransport;
  engine: BridgeEngine;
  logger: Logger;
  policy: BridgePolicy;
  stateStore: JsonStateStore;
}

interface SeenState {
  seenMessageIds: string[];
}

const SEEN_STATE_FILE = "bridge-seen.json";
const MAX_SEEN_MESSAGE_IDS = 500;

export class BridgeCoordinator {
  constructor(private readonly options: BridgeCoordinatorOptions) {}

  static fromStateDir(options: Omit<BridgeCoordinatorOptions, "stateStore"> & { stateDir: string }) {
    return new BridgeCoordinator({
      ...options,
      stateStore: createJsonStateStore(options.stateDir)
    });
  }

  async processOnce(): Promise<number> {
    const { messages } = await this.options.transport.poll();
    let processed = 0;

    for (const message of messages) {
      if (!this.isAllowed(message)) {
        this.options.logger.log("info", "bridge skipped disallowed sender", {
          senderId: message.senderId,
          messageId: message.messageId
        });
        continue;
      }

      if (await this.hasSeen(message.messageId)) {
        this.options.logger.log("debug", "bridge skipped duplicate message", {
          messageId: message.messageId
        });
        continue;
      }

      await this.remember(message.messageId);

      const response = await this.options.engine.respond({
        senderId: message.senderId,
        text: message.text
      });

      if (!response?.text.trim()) {
        continue;
      }

      await this.options.transport.sendText(message.senderId, response.text);
      processed += 1;
    }

    return processed;
  }

  private isAllowed(message: InboundMessage) {
    if (this.options.policy.allowedUsers.length === 0) {
      return true;
    }
    return this.options.policy.allowedUsers.includes(message.senderId);
  }

  private async hasSeen(messageId: string) {
    const state = await this.options.stateStore.read<SeenState>(SEEN_STATE_FILE, {
      seenMessageIds: []
    });
    return state.seenMessageIds.includes(messageId);
  }

  private async remember(messageId: string) {
    const state = await this.options.stateStore.read<SeenState>(SEEN_STATE_FILE, {
      seenMessageIds: []
    });
    const next = [...state.seenMessageIds, messageId].slice(-MAX_SEEN_MESSAGE_IDS);
    await this.options.stateStore.write(SEEN_STATE_FILE, {
      seenMessageIds: next
    });
  }
}
