/**
 * 5.1 — eventsApi unit tests
 * Mocks global fetch; the session rides along as an httpOnly cookie.
 */
import { eventsApi } from '@/lib/api';

// The session is an httpOnly cookie now: the browser attaches it, so there is
// no token for JS to read and no Authorization header to build.
jest.mock('@/lib/auth', () => ({
  logout: jest.fn(),
}));

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

const mockEvent = {
  id: 'evt-1',
  name: 'Test Event',
  slug: 'test-event',
  date: '2026-06-01T00:00:00.000Z',
  userId: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function mockFetch(body: unknown, status = 200) {
  return jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: jest.fn().mockResolvedValue(body),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('eventsApi.findAll', () => {
  it('sends GET to /admin/events over the session cookie', async () => {
    global.fetch = mockFetch([mockEvent]);

    const result = await eventsApi.findAll();

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events`);
    expect(options.credentials).toBe('include');
    expect(result).toEqual([mockEvent]);
  });
});

describe('eventsApi.findOne', () => {
  it('sends GET to /admin/events/:id over the session cookie', async () => {
    global.fetch = mockFetch(mockEvent);

    const result = await eventsApi.findOne('evt-1');

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/evt-1`);
    expect(options.credentials).toBe('include');
    expect(result).toEqual(mockEvent);
  });
});

describe('eventsApi.create', () => {
  it('sends POST to /admin/events with JSON body and Authorization header', async () => {
    global.fetch = mockFetch(mockEvent);

    const dto = {
      name: 'New Event',
      slug: 'general-new-event-01-07-2026',
      date: '2026-07-01',
      eventType: 'general',
    };
    const result = await eventsApi.create(dto);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events`);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body as string)).toEqual(dto);
    expect(options.credentials).toBe('include');
    expect(result).toEqual(mockEvent);
  });
});

describe('eventsApi.update', () => {
  it('sends PATCH to /admin/events/:id with JSON body and Authorization header', async () => {
    global.fetch = mockFetch(mockEvent);

    const dto = { name: 'Updated Event' };
    const result = await eventsApi.update('evt-1', dto);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/evt-1`);
    expect(options.method).toBe('PATCH');
    expect(JSON.parse(options.body as string)).toEqual(dto);
    expect(options.credentials).toBe('include');
    expect(result).toEqual(mockEvent);
  });
});

describe('eventsApi.remove', () => {
  it('sends DELETE to /admin/events/:id over the session cookie', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: jest.fn().mockResolvedValue(undefined),
    });

    await eventsApi.remove('evt-1');

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/evt-1`);
    expect(options.method).toBe('DELETE');
    expect(options.credentials).toBe('include');
  });
});

describe('eventsApi.findDesigns', () => {
  it('sends GET to /admin/events/designs over the session cookie', async () => {
    const catalog = { wedding: ['classic'], general: [] };
    global.fetch = mockFetch(catalog);

    const result = await eventsApi.findDesigns();

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/designs`);
    expect(options.credentials).toBe('include');
    expect(result).toEqual(catalog);
  });
});
