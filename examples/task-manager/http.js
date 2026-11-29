import { createServer } from 'node:http';
import { createHttpHandler } from '../../src/adapters/http.js';
import { createTaskSurface } from './surface.js';

const host = '127.0.0.1';
const port = 3000;
const authority = `${host}:${port}`;
const handler = createHttpHandler(createTaskSurface(), {
  resolveCaller: request => request.headers.host === authority && request.headers.origin === undefined
    ? { role: 'editor' }
    : null
});

createServer(handler).listen(port, host, () => {
  console.log(`Task manager listening at http://${authority}/command`);
});
