/**
 * 5.2 — guestsApi unit tests
 * Verifies that eventId appears in every URL.
 */
import { guestsApi } from '@/lib/api';

jest.mock('@/lib/auth', () => ({
  getToken: jest.fn(() => 'test-token'),
}));

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
const EVENT_ID = 'evt1';
const GUEST_ID = 'g1';

const mockGuest = {
  id: GUEST_ID,
  name: 'Ana García',
  phone: '555-1234',
  email: 'ana@example.com',
  tableId: null,
  rsvpStatus: 'PENDING',
  rsvpMessage: null,
  invitationSent: false,
  eventId: EVENT_ID,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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

describe('guestsApi.findAll', () => {
  it('sends GET to /admin/events/:eventId/guests', async () => {
    global.fetch = mockFetch([mockGuest]);

    const result = await guestsApi.findAll(EVENT_ID);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/${EVENT_ID}/guests`);
    expect(options.headers).toMatchObject({ Authorization: 'Bearer test-token' });
    expect(result).toEqual([mockGuest]);
  });
});

describe('guestsApi.findOne', () => {
  it('sends GET to /admin/events/:eventId/guests/:id — eventId in URL', async () => {
    global.fetch = mockFetch(mockGuest);

    const result = await guestsApi.findOne(EVENT_ID, GUEST_ID);

    const [url] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/${EVENT_ID}/guests/${GUEST_ID}`);
    expect(url).toContain(EVENT_ID);
    expect(result).toEqual(mockGuest);
  });
});

describe('guestsApi.create', () => {
  it('sends POST to /admin/events/:eventId/guests — eventId in URL', async () => {
    global.fetch = mockFetch(mockGuest);

    const dto = { name: 'Ana García', phone: '555-1234' };
    const result = await guestsApi.create(EVENT_ID, dto);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/${EVENT_ID}/guests`);
    expect(url).toContain(EVENT_ID);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body as string)).toEqual(dto);
    expect(result).toEqual(mockGuest);
  });
});

describe('guestsApi.update', () => {
  it('sends PUT to /admin/events/:eventId/guests/:id — eventId in URL', async () => {
    global.fetch = mockFetch(mockGuest);

    const dto = { name: 'Ana Updated' };
    const result = await guestsApi.update(EVENT_ID, GUEST_ID, dto);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/${EVENT_ID}/guests/${GUEST_ID}`);
    expect(url).toContain(EVENT_ID);
    expect(options.method).toBe('PUT');
    expect(JSON.parse(options.body as string)).toEqual(dto);
    expect(result).toEqual(mockGuest);
  });
});

describe('guestsApi.remove', () => {
  it('sends DELETE to /admin/events/:eventId/guests/:id — eventId in URL', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 204,
      json: jest.fn().mockResolvedValue(undefined),
    });

    await guestsApi.remove(EVENT_ID, GUEST_ID);

    const [url, options] = (fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`${API_URL}/admin/events/${EVENT_ID}/guests/${GUEST_ID}`);
    expect(url).toContain(EVENT_ID);
    expect(options.method).toBe('DELETE');
  });
});
