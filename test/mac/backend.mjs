/** Stands in for the backend on the port the app uses in development. Keeps what it was sent. */
import crypto from 'node:crypto';
import http from 'node:http';

const DAY = 86_400_000;
const QUARTER = 4_000; // samples, at the 16 kHz the app sends
const MIC_CHECK_SENTENCE = 'Hello, we can start the interview now.';

export async function startBackend({ question, answer }) {
  // `sockets` are the interview's; the microphone check's are kept apart in `checks`.
  const state = { sockets: [], checks: [], images: 0, suggestionsAsked: 0 };
  const account = {
    _id: 'sample',
    username: 'Emma Sato',
    email: 'emma@example.com',
    role: 'user',
    status: 'active',
    credits: 9999,
    interview_config: {
      full_name: 'Emma Sato',
      profile_data: 'Product manager, 7 years.',
      context: 'Senior Product Manager at Northwind Travel.',
    },
    onboarding_completed: true,
    created_at: 1,
    updated_at: 1,
  };
  const ping = {
    credits: 9999,
    free_credits: 9999,
    provided_llm_model: 'max',
    user_role: 'user',
    credits_per_minute: 10,
    subscribed: true,
    subscription_plan: 'quarterly',
    subscription_expires_at: Date.now() + 80 * DAY,
  };

  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk.toString('latin1');
    const json = (value, status = 200) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    const url = req.url.split('?')[0];
    if (url.endsWith('/ping')) return json('pong');
    if (url.endsWith('/ping-client')) return json(ping);
    if (url.endsWith('/subscription-plans')) return json([]);
    if (url.startsWith('/api/users/me')) return json(account);
    // How the app finds out that the backend has mock interviews.
    if (url.includes('/api/mock-interview/')) return json({}, 405);
    if (url.endsWith('/upload-image')) return json(`shot-${state.images++}.png`);
    if (url.endsWith('/live-suggestion')) {
      state.suggestionsAsked++;
      res.writeHead(200, { 'content-type': 'text/plain' });
      return res.end(body.includes(question) ? answer : 'NO_SUGGESTION_NEEDED');
    }
    return json({ detail: 'Not found' }, 404);
  });

  server.on('upgrade', (req, socket) => {
    const accept = crypto
      .createHash('sha1')
      .update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
      .digest('base64');
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
    );
    const channel = {
      open: true,
      samples: [],
      /** Loudness of each quarter-second received since the last `reset`, in dB. */
      levels() {
        const parts = [];
        for (let at = 0; at + QUARTER <= channel.samples.length; at += QUARTER) {
          let sum = 0;
          for (let i = at; i < at + QUARTER; i++) sum += channel.samples[i] ** 2;
          parts.push(Math.round(10 * Math.log10(sum / QUARTER + 1e-10)));
        }
        return parts;
      },
      reset: () => (channel.samples = []),
      send(message) {
        const data = Buffer.from(JSON.stringify(message));
        const head =
          data.length < 126
            ? Buffer.from([0x81, data.length])
            : Buffer.from([0x81, 126, data.length >> 8, data.length & 255]);
        socket.write(Buffer.concat([head, data]));
      },
    };
    // The check passes on hearing its sentence, which a person would read; this one hears it at once.
    if (req.url.includes('kind=mic-check')) {
      state.checks.push(channel);
      setTimeout(() => {
        if (channel.open) channel.send({ type: 'final', content: MIC_CHECK_SENTENCE });
      }, 800);
    } else {
      state.sockets.push(channel);
    }

    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      for (;;) {
        if (buffer.length < 2) return;
        let length = buffer[1] & 127;
        let at = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          at = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          length = Number(buffer.readBigUInt64BE(2));
          at = 10;
        }
        if (buffer.length < at + 4 + length) return;
        const opcode = buffer[0] & 15;
        const mask = buffer.subarray(at, at + 4);
        const data = Buffer.from(buffer.subarray(at + 4, at + 4 + length));
        buffer = buffer.subarray(at + 4 + length);
        if (opcode === 8) {
          channel.open = false;
          socket.end(Buffer.from([0x88, 0]));
          return;
        }
        if (opcode !== 2) continue;
        for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
        for (let i = 0; i + 1 < data.length; i += 2) {
          channel.samples.push(data.readInt16LE(i) / 32768);
        }
      }
    });
    socket.on('error', () => {});
    socket.on('close', () => (channel.open = false));
  });

  await new Promise((resolve) => server.listen(8080, resolve));
  return state;
}
