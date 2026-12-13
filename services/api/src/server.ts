import { serve } from '@hono/node-server';
import type { Hono } from 'hono';

/** The API's HTTP server while it runs. */
export interface RunningServer {
  /** The port that it listens on. */
  port: number;
  /** Takes no new connections, and resolves when the open requests have ended. */
  close: () => Promise<void>;
}

/**
 * Serves the API over HTTP on the port, on every network interface of the
 * container. Scaleway's platform in front of it takes the HTTPS
 * connections (SWR-API-086, ADR-003). Port 0 takes any free port.
 */
export function startServer(app: Hono, port: number): Promise<RunningServer> {
  return new Promise((resolve, reject) => {
    const server = serve({ fetch: app.fetch, port }, (info) => {
      server.off('error', reject);
      resolve({
        port: info.port,
        close: () =>
          new Promise((closed, failed) => {
            server.close((error) => {
              if (error === undefined) closed();
              else failed(error);
            });
          }),
      });
    });
    server.once('error', reject);
  });
}
