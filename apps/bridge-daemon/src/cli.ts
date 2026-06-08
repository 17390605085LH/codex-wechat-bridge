import { bootstrap } from "./bootstrap.js";
import { runWechatQrLogin } from "@cwb/wechat-ilink-adapter";

export async function main(argv: string[] = process.argv.slice(2)) {
  const [group, command] = argv;
  if (group === "wechat" && (command === "login" || command === "serve")) {
    const app = bootstrap();
    if (command === "login") {
      const session = await runWechatQrLogin({
        accountStore: app.accountStore,
        logger: app.logger,
        pollIntervalMs: app.config.wechat.pollIntervalMs,
        onQrCode(qrCode) {
          process.stdout.write(`${qrCode.qrcodeImageContent}\n`);
        }
      });
      if (!session) {
        process.exitCode = 1;
      }
      return;
    }

    const processed = await app.coordinator.processOnce();
    process.stdout.write(`processed=${processed}\n`);
    return;
  }
  process.stdout.write("usage: wechat login|serve\n");
}

void main();
