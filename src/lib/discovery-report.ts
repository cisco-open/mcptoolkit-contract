// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { createHash, randomUUID } from 'node:crypto';

export type DiscoveryOutcome = 'authorization-required' | 'public' | 'unreachable' | 'non-conformant';

export interface DiscoveryAttempt {
  method: 'GET' | 'POST' | 'OPTIONS';
  url: string;
  status?: number;
  contentType?: string;
  error?: string;
  durationMs: number;
}

export interface DiscoveryFinding {
  code: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
  remediation?: string;
}

export interface DiscoveryReport {
  reportVersion: '0.1.0';
  generator: { name: 'mcpcontract'; version: string; command: 'discover' };
  generatedAt: string;
  target: { transport: 'streamable-http' | 'sse'; url: string };
  summary: {
    outcome: DiscoveryOutcome;
    reachable: boolean;
    authorizationRequired: boolean;
    authorizationServers: number;
  };
  challenge: {
    obtained: boolean;
    status?: number;
    wwwAuthenticate?: string;
    resourceMetadataUrl?: string;
    scopes: string[];
  };
  protectedResourceMetadata?: {
    url: string;
    resource: string;
    authorizationServers: string[];
    scopesSupported: string[];
    bearerMethodsSupported: string[];
  };
  authorizationServers: Array<{
    issuer: string;
    metadataUrl?: string;
    authorizationEndpoint?: string;
    tokenEndpoint?: string;
    registrationEndpoint?: string;
    grantTypesSupported: string[];
    responseTypesSupported: string[];
    codeChallengeMethodsSupported: string[];
    scopesSupported: string[];
  }>;
  attempts: DiscoveryAttempt[];
  findings: DiscoveryFinding[];
  evidence: Array<{ file: string; sha256: string }>;
}

export interface PublicDiscoveryOptions {
  transport: 'streamable-http' | 'sse';
  url: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  version?: string;
}

function parseAuthenticate(value: string | null): { resourceMetadataUrl?: string; scopes: string[] } {
  if (!value) return { scopes: [] };
  const resource = value.match(/resource_metadata="([^"]+)"/i)?.[1];
  const scope = value.match(/(?:^|[,\s])scope="([^"]+)"/i)?.[1];
  return {
    resourceMetadataUrl: resource,
    scopes: scope ? scope.split(/\s+/).filter(Boolean) : []
  };
}

function redactHeaders(headers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    result[name] = /authorization|cookie|token|secret|api-key/i.test(name) ? '[REDACTED]' : value;
  }
  return result;
}

async function fetchOne(method: 'GET' | 'POST' | 'OPTIONS', url: string, init: RequestInit, timeoutMs: number, attempts: DiscoveryAttempt[], redactedRequestHeaders: Record<string, string>): Promise<{ status: number; statusText: string; headers: Headers; text: string }> {
  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  void redactedRequestHeaders;
  try {
    const response = await fetch(url, { ...init, method, signal: controller.signal });
    attempts.push({ method, url, status: response.status, contentType: response.headers.get('content-type') || undefined, durationMs: Date.now() - start });
    return { status: response.status, statusText: response.statusText, headers: response.headers, text: await response.text() };
  } catch (error) {
    attempts.push({ method, url, error: (error as Error).message, durationMs: Date.now() - start });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '';
  const normalized = pathname.replace(/\/+$/, '').replace(/\/+/g, '/');
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function parseJson(text: string): unknown | undefined {
  try { return JSON.parse(text); } catch { return undefined; }
}

function buildResourceCandidates(server: URL, headerUrl?: string): string[] {
  const candidates: string[] = [];
  const push = (url: string) => { if (!candidates.includes(url)) candidates.push(url); };
  if (headerUrl) push(headerUrl);
  const path = normalizePath(server.pathname);
  if (path) push(new URL(`/.well-known/oauth-protected-resource${path}`, server.origin).toString());
  push(new URL('/.well-known/oauth-protected-resource', server.origin).toString());
  return candidates;
}

function buildAuthorizationCandidates(issuer: URL): string[] {
  const candidates: string[] = [];
  const push = (url: string) => { if (!candidates.includes(url)) candidates.push(url); };
  const path = normalizePath(issuer.pathname);
  if (path) {
    push(new URL(`/.well-known/oauth-authorization-server${path}`, issuer.origin).toString());
    push(new URL(`/.well-known/openid-configuration${path}`, issuer.origin).toString());
    push(new URL(`${path}/.well-known/openid-configuration`, issuer.origin).toString());
  }
  push(new URL('/.well-known/oauth-authorization-server', issuer.origin).toString());
  push(new URL('/.well-known/openid-configuration', issuer.origin).toString());
  return candidates;
}

export async function runPublicDiscovery(options: PublicDiscoveryOptions): Promise<{ report: DiscoveryReport; evidenceText: Map<string, string> }> {
  const timeoutMs = options.timeoutMs ?? 5000;
  const server = new URL(options.url);
  if (server.protocol !== 'https:' && server.hostname !== 'localhost' && server.hostname !== '127.0.0.1' && server.hostname !== '::1') {
    throw new Error('Refusing non-HTTPS discovery target outside loopback');
  }
  const requestHeaders = redactHeaders(options.headers ?? {});
  const attempts: DiscoveryAttempt[] = [];
  const findings: DiscoveryFinding[] = [];
  const evidenceText = new Map<string, string>();

  let challengeStatus: number | undefined;
  let authenticate: string | undefined;

  if (options.transport === 'sse') {
    findings.push({ code: 'DISCOVERY_SSE_NO_CHALLENGE_PROBE', severity: 'info', message: 'SSE challenge probing is skipped to avoid opening a streaming connection.' });
  } else {
    const headers = { Accept: 'application/json', ...(options.headers ?? {}) };
    try {
      const get = await fetchOne('GET', server.toString(), { headers }, timeoutMs, attempts, requestHeaders);
      challengeStatus = get.status;
      if (get.status === 401 || get.status === 403) authenticate = get.headers.get('www-authenticate') || undefined;
      evidenceText.set('01-server-get.http', `${get.status} ${get.statusText}\n${[...get.headers].map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${get.text.slice(0, 65536)}`);

      if (!authenticate) {
        const postHeaders = {
          ...headers,
          'Content-Type': 'application/json',
          'Mcp-Protocol-Version': '2025-11-25',
          'Accept': 'application/json, text/event-stream'
        };
        const initialize = JSON.stringify({ jsonrpc: '2.0', id: randomUUID(), method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'mcpcontract-discover', version: options.version ?? '0.0.0' } } });
        try {
          const post = await fetchOne('POST', server.toString(), { headers: postHeaders, body: initialize }, timeoutMs, attempts, redactHeaders(postHeaders));
          challengeStatus = post.status;
          if (post.status === 401 || post.status === 403) authenticate = post.headers.get('www-authenticate') || undefined;
          evidenceText.set('02-server-post.http', `${post.status} ${post.statusText}\n${[...post.headers].map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${post.text.slice(0, 65536)}`);
        } catch (error) {
          findings.push({ code: 'DISCOVERY_MCP_REQUEST_FAILED', severity: 'warning', message: `Unauthenticated MCP request failed: ${(error as Error).message}` });
        }
      }
    } catch (error) {
      findings.push({ code: 'DISCOVERY_UNREACHABLE', severity: 'error', message: `Server request failed: ${(error as Error).message}` });
    }
  }

  const parsedChallenge = parseAuthenticate(authenticate ?? null);
  const resourceCandidates = buildResourceCandidates(server, parsedChallenge.resourceMetadataUrl);
  let prm: { url: string; resource: unknown; authorizationServers: unknown; scopesSupported: unknown; bearerMethodsSupported: unknown } | undefined;

  for (const candidate of resourceCandidates) {
    try {
      const result = await fetchOne('GET', candidate, { headers: options.headers ?? {} }, timeoutMs, attempts, requestHeaders);
      evidenceText.set(`prm-${evidenceText.size + 1}.json`, result.text.slice(0, 65536));
      if (result.status === 404) continue;
      if (result.status < 200 || result.status >= 300) continue;
      const metadata = parseJson(result.text);
      if (!metadata || typeof metadata !== 'object') continue;
      const body = metadata as Record<string, unknown>;
      const authorizationServers = body.authorization_servers;
      if (!Array.isArray(authorizationServers) || authorizationServers.length === 0) {
        if (authenticate) {
          findings.push({ code: 'DISCOVERY_PRM_NO_AUTH_SERVERS', severity: 'error', message: `Protected Resource Metadata at ${candidate} omitted authorization_servers.`, remediation: 'Configure an authorization server in the protected resource metadata.' });
        }
        continue;
      }
      const resource = typeof body.resource === 'string' ? body.resource : undefined;
      if (!resource) {
        findings.push({ code: 'DISCOVERY_PRM_RESOURCE_MISSING', severity: 'error', message: `Protected Resource Metadata at ${candidate} omitted resource.`, remediation: 'Set resource to the canonical MCP server URI.' });
      } else {
        const canonical = `${server.protocol}//${server.host}${normalizePath(server.pathname)}`;
        if (resource !== canonical && resource !== server.toString()) {
          findings.push({ code: 'DISCOVERY_PRM_RESOURCE_MISMATCH', severity: 'warning', message: `Protected resource ${resource} differs from target ${server.toString()}.`, remediation: 'Use the canonical MCP server URI as resource.' });
        }
      }
      prm = {
        url: candidate,
        resource: body.resource,
        authorizationServers,
        scopesSupported: body.scopes_supported,
        bearerMethodsSupported: body.bearer_methods_supported
      };
      break;
    } catch (error) {
      findings.push({ code: 'DISCOVERY_PRM_FETCH_FAILED', severity: 'warning', message: `${candidate}: ${(error as Error).message}` });
    }
  }

  const authorizationServers: DiscoveryReport['authorizationServers'] = [];
  if (prm) {
    for (const issuerValue of prm.authorizationServers as unknown[]) {
      if (typeof issuerValue !== 'string') continue;
      let issuer: URL;
      try { issuer = new URL(issuerValue); } catch { findings.push({ code: 'DISCOVERY_AS_INVALID_ISSUER', severity: 'error', message: `Invalid authorization server issuer: ${issuerValue}` }); continue; }
      const record: DiscoveryReport['authorizationServers'][number] = { issuer: issuerValue, grantTypesSupported: [], responseTypesSupported: [], codeChallengeMethodsSupported: [], scopesSupported: [] };
      for (const candidate of buildAuthorizationCandidates(issuer)) {
        try {
          const result = await fetchOne('GET', candidate, { headers: options.headers ?? {} }, timeoutMs, attempts, requestHeaders);
          evidenceText.set(`as-${authorizationServers.length + 1}-${evidenceText.size + 1}.json`, result.text.slice(0, 65536));
          if (result.status < 200 || result.status >= 300) continue;
          const metadata = parseJson(result.text);
          if (!metadata || typeof metadata !== 'object') continue;
          const body = metadata as Record<string, unknown>;
          if (typeof body.authorization_endpoint !== 'string' || typeof body.token_endpoint !== 'string') continue;
          if (typeof body.issuer !== 'string') {
            findings.push({ code: 'DISCOVERY_AS_ISSUER_MISSING', severity: 'error', message: `Authorization server metadata at ${candidate} omitted issuer.`, remediation: 'Include the exact authorization server issuer identifier.' });
            continue;
          }
          if (body.issuer !== issuerValue) {
            findings.push({ code: 'DISCOVERY_AS_ISSUER_MISMATCH', severity: 'error', message: `Authorization server metadata at ${candidate} has issuer ${String(body.issuer)}, expected ${issuerValue}.` });
            continue;
          }
          record.metadataUrl = candidate;
          record.authorizationEndpoint = body.authorization_endpoint as string;
          record.tokenEndpoint = body.token_endpoint as string;
          record.registrationEndpoint = typeof body.registration_endpoint === 'string' ? body.registration_endpoint : undefined;
          record.grantTypesSupported = Array.isArray(body.grant_types_supported) ? body.grant_types_supported.filter((v): v is string => typeof v === 'string') : [];
          record.responseTypesSupported = Array.isArray(body.response_types_supported) ? body.response_types_supported.filter((v): v is string => typeof v === 'string') : [];
          record.codeChallengeMethodsSupported = Array.isArray(body.code_challenge_methods_supported) ? body.code_challenge_methods_supported.filter((v): v is string => typeof v === 'string') : [];
          record.scopesSupported = Array.isArray(body.scopes_supported) ? body.scopes_supported.filter((v): v is string => typeof v === 'string') : [];
          if (!record.codeChallengeMethodsSupported.includes('S256')) {
            findings.push({ code: 'DISCOVERY_AS_NO_PKCE_S256', severity: 'error', message: `Authorization server ${issuerValue} does not advertise PKCE S256.` });
          }
          authorizationServers.push(record);
          break;
        } catch (error) {
          findings.push({ code: 'DISCOVERY_AS_FETCH_FAILED', severity: 'warning', message: `${candidate}: ${(error as Error).message}` });
        }
      }
      if (!record.metadataUrl) {
        findings.push({ code: 'DISCOVERY_AS_METADATA_NOT_FOUND', severity: 'error', message: `No valid authorization server metadata found for ${issuerValue}.` });
      }
    }
  } else if (authenticate && !findings.some(f => f.code === 'DISCOVERY_PRM_NO_AUTH_SERVERS')) {
    findings.push({ code: 'DISCOVERY_PRM_NOT_FOUND', severity: 'error', message: 'Protected Resource Metadata was not found at the challenge URL or well-known candidates.' });
  }

  const reachable = attempts.some(a => a.status !== undefined) && !findings.some(f => f.code === 'DISCOVERY_UNREACHABLE');
  const authorizationRequired = Boolean(authenticate) || (prm !== undefined && authorizationServers.length > 0);
  let outcome: DiscoveryOutcome;
  if (!reachable) outcome = 'unreachable';
  else if (findings.some(f => f.severity === 'error')) outcome = 'non-conformant';
  else if (authorizationRequired) outcome = 'authorization-required';
  else outcome = 'public';

  const report: DiscoveryReport = {
    reportVersion: '0.1.0',
    generator: { name: 'mcpcontract', version: options.version ?? '0.0.0', command: 'discover' },
    generatedAt: new Date().toISOString(),
    target: { transport: options.transport, url: server.toString() },
    summary: { outcome, reachable, authorizationRequired, authorizationServers: authorizationServers.length },
    challenge: { obtained: Boolean(authenticate), status: challengeStatus, wwwAuthenticate: authenticate, resourceMetadataUrl: parsedChallenge.resourceMetadataUrl, scopes: parsedChallenge.scopes },
    protectedResourceMetadata: prm ? {
      url: prm.url,
      resource: typeof prm.resource === 'string' ? prm.resource : server.toString(),
      authorizationServers: (prm.authorizationServers as unknown[]).filter((v): v is string => typeof v === 'string'),
      scopesSupported: Array.isArray(prm.scopesSupported) ? prm.scopesSupported.filter((v): v is string => typeof v === 'string') : [],
      bearerMethodsSupported: Array.isArray(prm.bearerMethodsSupported) ? prm.bearerMethodsSupported.filter((v): v is string => typeof v === 'string') : []
    } : undefined,
    authorizationServers,
    attempts,
    findings,
    evidence: []
  };

  return { report, evidenceText };
}

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}
