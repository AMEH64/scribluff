import { networkInterfaces } from "node:os";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Best guess at this computer's wifi address, so a QR code made on localhost works on phones. */
function lanHost(): string {
  if (process.env.SCRIBLUFF_HOST) return process.env.SCRIBLUFF_HOST;
  const addresses = Object.entries(networkInterfaces())
    .filter(([name]) => !/^(docker|br-|veth|vmnet|vEthernet|utun|tun|tailscale)/i.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
  const home = [/^192\.168\./, /^10\./, /^172\.(1[6-9]|2\d|3[01])\./];
  for (const range of home) {
    const match = addresses.find((a) => range.test(a));
    if (match) return match;
  }
  return addresses[0] ?? "";
}

// Cloudflare's local data browser would let anyone on the wifi read the real titles.
process.env.X_LOCAL_EXPLORER ??= "false";

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), cloudflare()],
  define: {
    // Left out of deployed builds, so a home address never ends up in public code.
    __LAN_HOST__: JSON.stringify(command === "serve" || mode === "lan" ? lanHost() : ""),
  },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 5173 },
}));
