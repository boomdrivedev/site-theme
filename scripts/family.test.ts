// The family list's addresses: each site's decided address, none for a
// member with no site, and the form of every address the list holds
// (specs/family-list).

import { describe, expect, test } from 'bun:test';
import * as list from '../src/family';

const sites: Record<list.MemberId, string | undefined> = {
  boomdrive: 'https://boomdrive.dev/',
  headwater: 'https://headwater.boomdrive.dev/',
  eddy: 'https://eddy.boomdrive.dev/',
  millpond: 'https://millpond.boomdrive.dev/',
  boom: 'https://boom.boomdrive.dev/',
  rollway: undefined,
  flume: 'https://flume.boomdrive.dev/',
  sluice: 'https://sluice.boomdrive.dev/',
  timber: 'https://timber.dev/',
};

// Every address in what the module exports, whatever field holds it.
const addresses = JSON.stringify(Object.values(list)).match(/https?:[^"]*/g) ?? [];

describe('family', () => {
  test('each member has its decided address, and Rollway none', () => {
    expect(Object.fromEntries(list.family.map((m) => [m.id, m.site]))).toEqual(sites);
  });

  test('the tools page', () => {
    expect(list.hub).toBe('https://boomdrive.dev/tools/');
  });

  test('the list holds each site and the tools page, and no other address', () => {
    expect(addresses.length).toBe(Object.values(sites).filter(Boolean).length + 1);
  });

  test.each(addresses)('%s is https, under boomdrive.dev or timber.dev, with a slash at its end', (address) => {
    const { protocol, hostname } = new URL(address);
    expect(protocol).toBe('https:');
    expect(hostname).toMatch(/^(([a-z]+\.)?boomdrive\.dev|timber\.dev)$/);
    expect(address).toEndWith('/');
  });
});
