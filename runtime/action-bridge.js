import { serveActionBridge } from "./action-transport.js";

serveActionBridge().catch((error) => {
  if (typeof document !== "undefined") {
    document.body.textContent = `RxGuard Action Bridge error: ${error.message}`;
  }
});
