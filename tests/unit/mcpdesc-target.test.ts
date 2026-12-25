import { describe, expect, it } from '@jest/globals';
import { defaultSpecifications } from '@mcpdesc/validator';
import { resolveMcpDescriptionSelection, resolveOutputSelection } from '../../src/lib/mcpdesc-target.js';

const schema = (selector: string) => `https://mcpdesc.org/schema/mcp-description/${selector}.json`;
const stableSelector = defaultSpecifications['0.9.1']!.selector;

describe('MCP Description selector policy', () => {
  it('uses maintained defaults only when neither schema nor selector is supplied', () => {
    expect(resolveMcpDescriptionSelection({ mcpdesc: '0.9.0' })).toMatchObject({
      selector: '0.9.0', source: 'default', defaulted: true,
    });
    expect(resolveMcpDescriptionSelection({ mcpdesc: '0.8.0' }).selector).toBe('0.8.0-rev.20261021');
    expect(stableSelector).toBe('0.9.1');
    expect(resolveMcpDescriptionSelection({ mcpdesc: '0.9.1' })).toMatchObject({
      selector: stableSelector, selectorForLibrary: undefined, source: 'default', defaulted: true,
    });
    expect(resolveOutputSelection()).toMatchObject({ selector: stableSelector, source: 'default' });
  });

  it('pins the maintained schema identity', () => {
    const selector = '0.9.0';
    expect(resolveMcpDescriptionSelection({ mcpdesc: '0.9.0', $schema: schema(selector) }))
      .toMatchObject({ selector, source: 'schema-derived', defaulted: false });
  });

  it('handles stable schema identity and explicit selection', () => {
    const document = { mcpdesc: '0.9.1', $schema: schema(stableSelector) };
    expect(resolveMcpDescriptionSelection(document)).toMatchObject({
      selector: stableSelector, selectorForLibrary: stableSelector, source: 'schema-derived',
    });
    expect(resolveMcpDescriptionSelection(document, stableSelector)).toMatchObject({
      selector: stableSelector, selectorForLibrary: stableSelector, source: 'explicit',
    });
    expect(() => resolveMcpDescriptionSelection(document, '0.9.0')).toThrow();
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.1', $schema: schema('0.9.1-draft.1') })).toThrow();
    expect(() => resolveOutputSelection(undefined, '0.9.0')).toThrow();
  });

  it('uses the maintained selector for the shared stable URI', () => {
    const document = { mcpdesc: '0.8.0', $schema: schema('0.8.0') };
    expect(resolveMcpDescriptionSelection(document).selector).toBe('0.8.0-rev.20261021');
    expect(resolveMcpDescriptionSelection(document, '0.8.0')).toMatchObject({ selector: '0.8.0', source: 'explicit' });
  });

  it('lets an explicit same-format selector override a schema pin', () => {
    expect(resolveMcpDescriptionSelection({ mcpdesc: '0.9.0', $schema: schema('0.9.0') }, '0.9.0'))
      .toMatchObject({ selector: '0.9.0', source: 'explicit', defaulted: false });
  });

  it.each([undefined, '0.9.0-rc.1'])('rejects unknown schema identities even with selector %s', (selector) => {
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.0', $schema: 'https://example.com/schema.json' }, selector))
      .toThrow();
  });

  it('rejects missing formats, malformed identities, cross-format conflicts, and unsupported pins', () => {
    expect(() => resolveMcpDescriptionSelection({ $schema: schema('0.9.0-rc.1') })).toThrow('mcpdesc');
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.0', $schema: 12 })).toThrow();
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.8.0', $schema: schema('0.9.0-rc.1') })).toThrow();
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.0' }, '0.8.0')).toThrow();
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.0', $schema: schema('0.9.0-rc.2') })).toThrow('0.9.0-rc.2 is not supported');
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.8.0', $schema: schema('0.8.0-rc.4') })).toThrow('0.8.0-rc.4 is not supported');
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.7.0' })).toThrow('CLI 2.0.5');
  });

  it.each(['0.9.1-rc.1', '0.9.1-rc.2', '0.9.1-rc.999'])('names the unsupported release candidate %s', (candidate) => {
    expect(() => resolveMcpDescriptionSelection({ mcpdesc: '0.9.1', $schema: schema(candidate) }))
      .toThrow(`MCP Description ${candidate} is not supported by this CLI. Update the document: set $schema to ${schema(stableSelector)}`);
  });
});