// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { createServer, type Server } from 'node:http';
import { afterEach, describe, expect, it } from '@jest/globals';
import { runPublicDiscovery } from '../../src/lib/discovery-report.js';

let server: Server | undefined;
let port = 0;

afterEach(async () => {
  if (server) {
    await new Promise<void>(resolve => server?.close(() => resolve()));
    server = undefined;
  }
});

async function startServer(handler: Parameters<typeof createServer>[0]): Promise<string> {
  server = createServer(handler);
  await new Promise<void>(resolve => server?.listen(0, '127.0.0.1', resolve));
  port = (server.address() as { port: number }).port;
  return `http://127.0.0.1:${port}/mcp`;
}

describe('runPublicDiscovery', () => {
  it('captures the challenge, PRM, and authorization server metadata', async () => {
    const url = await startServer((request, response) => {
      if (request.method === 'GET' && request.url === '/mcp') {
        response.writeHead(401, {
          'WWW-Authenticate': 'Bearer resource_metadata="http://127.0.0.1:' + port + '/.well-known/oauth-protected-resource/mcp", scope="mcp:read mcp:write"'
        });
        response.end();
        return;
      }
      if (request.url === '/.well-known/oauth-protected-resource/mcp') {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({
          resource: 'http://127.0.0.1:' + port + '/mcp',
          authorization_servers: ['http://127.0.0.1:' + port],
          scopes_supported: ['mcp:read', 'mcp:write'],
          bearer_methods_supported: ['header']
        }));
        return;
      }
      if (request.url === '/.well-known/oauth-authorization-server') {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({
          issuer: 'http://127.0.0.1:' + port,
          authorization_endpoint: 'http://127.0.0.1:' + port + '/authorize',
          token_endpoint: 'http://127.0.0.1:' + port + '/token',
          registration_endpoint: 'http://127.0.0.1:' + port + '/register',
          grant_types_supported: ['authorization_code', 'refresh_token'],
          response_types_supported: ['code'],
          code_challenge_methods_supported: ['S256'],
          scopes_supported: ['mcp:read', 'mcp:write']
        }));
        return;
      }
      response.writeHead(404);
      response.end();
    });

    const { report } = await runPublicDiscovery({
      transport: 'streamable-http',
      url,
      timeoutMs: 1000,
      version: '2.4.0-rc.1'
    });

    expect(report.summary.authorizationRequired).toBe(true);
    expect(report.summary.outcome).toBe('authorization-required');
    expect(report.challenge.scopes).toEqual(['mcp:read', 'mcp:write']);
    expect(report.challenge.resourceMetadataUrl).toContain('/.well-known/oauth-protected-resource/mcp');
    expect(report.protectedResourceMetadata?.scopesSupported).toEqual(['mcp:read', 'mcp:write']);
    expect(report.authorizationServers).toHaveLength(1);
    expect(report.authorizationServers[0]?.codeChallengeMethodsSupported).toContain('S256');
  });

  it('reports a public endpoint without authorization metadata', async () => {
    const url = await startServer((_request, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end('{}');
    });

    const { report } = await runPublicDiscovery({ transport: 'streamable-http', url, timeoutMs: 1000 });

    expect(report.summary.reachable).toBe(true);
    expect(report.summary.authorizationRequired).toBe(false);
    expect(report.summary.outcome).toBe('public');
  });

  it('does not perform an SSE challenge probe', async () => {
    const url = await startServer((_request, response) => {
      response.writeHead(404);
      response.end();
    });

    const { report } = await runPublicDiscovery({ transport: 'sse', url, timeoutMs: 1000 });

    expect(report.attempts).toEqual(expect.arrayContaining([]));
    expect(report.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'DISCOVERY_SSE_NO_CHALLENGE_PROBE' })
    ]));
  });
});
