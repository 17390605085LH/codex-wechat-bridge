export interface InboundMessage {
  messageId: string;
  senderId: string;
  text: string;
  receivedAt: string;
}

export interface OutboundMessage {
  senderId: string;
  text: string;
}

export interface EngineRequest {
  senderId: string;
  text: string;
}

export interface EngineResponse {
  text: string;
}
