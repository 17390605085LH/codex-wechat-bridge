import { bootstrap } from "./bootstrap.js";

const app = bootstrap();
void app.coordinator.processOnce();
