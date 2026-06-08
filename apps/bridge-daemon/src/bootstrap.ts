import { BridgeCoordinator } from "@cwb/bridge-core";
import { createCodexDesktopEngine } from "@cwb/engine-codex-desktop";
import { createOpenAiResponsesEngine } from "@cwb/engine-openai-responses";
import { createLogger, loadBridgeConfig } from "@cwb/shared";
import { WechatIlinkClient, WechatAccountStore } from "@cwb/wechat-ilink-adapter";

export function bootstrap() {
  const config = loadBridgeConfig({});
  const logger = createLogger({ service: "bridge-daemon" });
  const accountStore = WechatAccountStore.fromStateDir(config.paths.stateDir);
  const transport = new WechatIlinkClient(accountStore);
  const engine = config.engines.codexDesktop.enabled
    ? createCodexDesktopEngine()
    : createOpenAiResponsesEngine();
  const coordinator = BridgeCoordinator.fromStateDir({
    engine,
    logger,
    policy: {
      allowedUsers: config.wechat.allowedUsers
    },
    transport,
    stateDir: config.paths.stateDir
  });

  return {
    config,
    coordinator,
    accountStore,
    logger
  };
}
