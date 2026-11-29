const errorStatus = {
  INVALID_ENVELOPE: 400,
  INVALID_CONTEXT: 400,
  UNKNOWN_COMMAND: 404,
  INTERNAL_ERROR: 500
};

function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  response.end(body);
}

function fail(response, status, code, message, headers) {
  send(response, status, JSON.stringify({ ok: false, error: { code, message } }), headers);
}

export function createHttpHandler(surface, {
  resolveCaller,
  path = '/command',
  maxBodyBytes = 64 * 1024
}) {
  if (typeof resolveCaller !== 'function') throw new TypeError('resolveCaller is required');
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1) {
    throw new TypeError('maxBodyBytes must be a positive safe integer');
  }

  return async (request, response) => {
    try {
      if (request.url?.split('?', 1)[0] !== path) {
        return fail(response, 404, 'NOT_FOUND', 'Route unavailable.');
      }
      if (request.method !== 'POST') {
        return fail(response, 405, 'METHOD_NOT_ALLOWED', 'Use POST.', { Allow: 'POST' });
      }
      const mediaType = request.headers['content-type']?.split(';', 1)[0].trim().toLowerCase();
      if (mediaType !== 'application/json') {
        return fail(response, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Send application/json.');
      }

      const caller = await resolveCaller(request);
      if (caller == null) return fail(response, 401, 'UNAUTHENTICATED', 'Caller unavailable.');

      const chunks = [];
      let bytes = 0;
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length;
        if (bytes > maxBodyBytes) {
          return fail(response, 413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds the byte limit.', {
            Connection: 'close'
          });
        }
        chunks.push(chunk);
      }

      let envelope;
      try {
        const body = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
        envelope = JSON.parse(body);
      } catch {
        return fail(response, 400, 'INVALID_JSON', 'Send valid UTF-8 JSON.');
      }

      const result = await surface.execute(envelope, caller);
      send(response, result.ok ? 200 : errorStatus[result.error.code], JSON.stringify(result));
    } catch {
      if (!response.destroyed && !response.headersSent) {
        fail(response, 500, 'INTERNAL_ERROR', 'Request failed.');
      }
    }
  };
}
