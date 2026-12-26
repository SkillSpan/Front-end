import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// US-REL-01 (frontend part): what the API client keeps in the browser and how
// it reports 419 (origin rejected), 429 (lockout / throttle) and request_id.

function clearCookies() {
  document.cookie.split(';').forEach((c) => {
    const name = c.split('=')[0].trim();
    if (name) document.cookie = `${name}=; Max-Age=0; Path=/`;
  });
}

function response(status, body = {}, headers = {}) {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    blob: async () => new Blob(['%PDF']),
    headers: { get: (name) => lower[String(name).toLowerCase()] ?? null },
  };
}

const ORIGIN_MISMATCH = {
  success: false,
  message: 'The request origin could not be verified.',
  code: 'CSRF_ORIGIN_MISMATCH',
  request_id: 'req-419',
};

beforeEach(() => {
  clearCookies();
  document.documentElement.removeAttribute('lang');
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('lang');
});

describe('session cookie (AC-07)', () => {
  const LOGIN_USER = {
    id: 7,
    name: 'Lina Haddad',
    email: 'lina@example.com',
    phone: '+962700000000',
    google_id: 'google-123',
    email_verified_at: '2026-01-01T00:00:00Z',
    created_at: '2026-01-01T00:00:00Z',
    roles: [{ id: 2, name: 'company_admin', pivot: { organization_id: 13 } }],
    career_role: { id: 3, title: 'Backend Developer', description: 'Long text', skills: [{ id: 1 }] },
  };
  const LOGIN_ORGS = [{
    id: 13,
    name: 'ALwesam',
    type: 'company',
    verification_status: 'verified',
    address: 'Amman',
    contact_email: 'hr@example.com',
    registration_number: 'REG-99',
    pivot: { role: 'admin' },
  }];

  it('keeps only the fields screens read back, and returns that copy', async () => {
    const { saveSession, getStoredUser } = await import('../api');
    const stored = saveSession({ user: LOGIN_USER, organizations: LOGIN_ORGS });

    expect(stored).toEqual({
      id: 7,
      name: 'Lina Haddad',
      email: 'lina@example.com',
      phone: '+962700000000',
      career_role: { id: 3, title: 'Backend Developer' },
      organizations: [{ id: 13, name: 'ALwesam', type: 'company', verification_status: 'verified' }],
    });
    expect(getStoredUser()).toEqual(stored);

    const cookie = decodeURIComponent(document.cookie);
    for (const leaked of ['google-123', 'company_admin', 'pivot', 'REG-99', 'hr@example.com', 'Amman', 'email_verified_at']) {
      expect(cookie).not.toContain(leaked);
    }
  });

  it('falls back to user.organizations and returns null without a user', async () => {
    const { saveSession } = await import('../api');
    expect(saveSession({ user: { id: 1, organizations: LOGIN_ORGS } }).organizations).toEqual([
      { id: 13, name: 'ALwesam', type: 'company', verification_status: 'verified' },
    ]);
    expect(saveSession({})).toBeNull();
  });
});

describe('419 origin rejected (CSRF)', () => {
  it('maps to originRejected, keeps the session, and sends the request once', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(419, ORIGIN_MISMATCH));
    vi.stubGlobal('fetch', fetchMock);
    const { saveSession, isAuthenticated, onSessionExpired, markAllNotificationsRead } = await import('../api');
    saveSession({ user: { id: 1, name: 'Alex' } });
    const expired = vi.fn();
    onSessionExpired(expired);

    const err = await markAllNotificationsRead().catch((e) => e);

    expect(err).toMatchObject({
      status: 419,
      originRejected: true,
      code: 'CSRF_ORIGIN_MISMATCH',
      requestId: 'req-419',
      serverMessage: 'The request origin could not be verified.',
      message: 'The server could not verify this page. Refresh the page and try again.',
    });
    expect(isAuthenticated()).toBe(true);
    expect(expired).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers['X-Requested-With']).toBe('XMLHttpRequest');
  });

  it('uses the page language for the message', async () => {
    document.documentElement.setAttribute('lang', 'ar');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(419, ORIGIN_MISMATCH)));
    const { markAllNotificationsRead } = await import('../api');
    const err = await markAllNotificationsRead().catch((e) => e);
    expect(err.message).toBe('تعذّر على الخادم التحقق من هذه الصفحة. حدّث الصفحة ثم حاول مرة أخرى.');
    expect(err.serverMessage).toBe(ORIGIN_MISMATCH.message);
  });
});

describe('429 and request_id', () => {
  it('reads Retry-After in whole seconds on a login 429', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(429, { message: 'Too many login attempts.' }, { 'Retry-After': '120' })));
    const { loginUser } = await import('../api');
    const err = await loginUser('a@example.com', 'x').catch((e) => e);
    expect(err).toMatchObject({ status: 429, retryAfter: 120, message: 'Too many login attempts.' });
  });

  it('ignores a Retry-After that is not whole seconds, and a missing one', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(response(429, {}, { 'Retry-After': 'Wed, 21 Oct 2026 07:28:00 GMT' }))
      .mockResolvedValueOnce(response(429, {})));
    const { loginOrganization } = await import('../api');
    const dated = await loginOrganization('a@example.com', 'x').catch((e) => e);
    const bare = await loginOrganization('a@example.com', 'x').catch((e) => e);
    expect(dated.status).toBe(429);
    expect('retryAfter' in dated).toBe(false);
    expect('retryAfter' in bare).toBe(false);
  });

  it('adds requestId without changing the existing error fields', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(response(422, { message: 'Invalid.', errors: { email: ['Bad email'] }, code: 'VALIDATION', details: { a: 1 }, request_id: 'req-422' }))
      .mockResolvedValueOnce(response(500, { message: 'Boom' })));
    const { loginUser } = await import('../api');
    const withId = await loginUser('a@example.com', 'x').catch((e) => e);
    const withoutId = await loginUser('a@example.com', 'x').catch((e) => e);
    expect(withId).toEqual({ status: 422, message: 'Invalid.', errors: { email: ['Bad email'] }, code: 'VALIDATION', details: { a: 1 }, requestId: 'req-422' });
    expect('requestId' in withoutId).toBe(false);
    expect(withoutId.originRejected).toBeUndefined();
  });
});

describe('downloadCompanyDocument only fetches the API origin', () => {
  it('refuses a document URL on another host without sending anything', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { downloadCompanyDocument } = await import('../api');
    for (const url of ['https://evil.example/steal', 'http://skillspan.alwaysdata.net/api/v1/company/profile/documents/5', '', null]) {
      const err = await downloadCompanyDocument(url).catch((e) => e);
      expect(err).toMatchObject({ status: 404, code: 'DOCUMENT_UNAVAILABLE' });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('downloads a relative or same-origin URL with credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(200, {}, { 'Content-Disposition': 'attachment; filename="license.pdf"' }));
    vi.stubGlobal('fetch', fetchMock);
    const { downloadCompanyDocument, API_BASE_URL } = await import('../api');
    const relative = await downloadCompanyDocument('/api/v1/company/profile/documents/5');
    await downloadCompanyDocument(`${API_BASE_URL}/api/v1/company/profile/documents/6`);
    expect(relative.filename).toBe('license.pdf');
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/v1/company/profile/documents/5`);
    expect(fetchMock.mock.calls[1][0]).toBe(`${API_BASE_URL}/api/v1/company/profile/documents/6`);
    expect(fetchMock.mock.calls[0][1].credentials).toBe('include');
  });

  it('reports 419 from the download like every other request', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(419, ORIGIN_MISMATCH)));
    const { downloadCompanyDocument } = await import('../api');
    const err = await downloadCompanyDocument('/api/v1/company/profile/documents/5').catch((e) => e);
    expect(err).toMatchObject({ status: 419, originRejected: true, requestId: 'req-419' });
  });
});

describe('upload (XHR) uses the same error shape', () => {
  function stubXhr(status, body, headers = {}) {
    class FakeXhr {
      constructor() { this.upload = {}; this.status = 0; this.responseText = ''; }
      open() {}
      setRequestHeader() {}
      getResponseHeader(name) { return headers[String(name).toLowerCase()] ?? null; }
      send() {
        this.status = status;
        this.responseText = JSON.stringify(body);
        this.onload();
      }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXhr);
  }

  it('maps 419 and keeps the session', async () => {
    stubXhr(419, ORIGIN_MISMATCH);
    const { saveSession, isAuthenticated, uploadCompanyProfileDocument } = await import('../api');
    saveSession({ user: { id: 1 } });
    const err = await uploadCompanyProfileDocument(new FormData()).catch((e) => e);
    expect(err).toMatchObject({ status: 419, originRejected: true, requestId: 'req-419' });
    expect(isAuthenticated()).toBe(true);
  });

  it('reads Retry-After on 429', async () => {
    stubXhr(429, { message: 'Too Many Attempts.' }, { 'retry-after': '30' });
    const { uploadCompanyProfileDocument } = await import('../api');
    const err = await uploadCompanyProfileDocument(new FormData()).catch((e) => e);
    expect(err).toMatchObject({ status: 429, retryAfter: 30 });
  });
});
