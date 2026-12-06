// Локальный CONNECT-прокси, форсирующий IPv4 для исходящих соединений.
// Используется при сборке на сетях, где TLS-соединения к crates.io
// через некоторые маршруты повреждаются.
//
// Запуск: node tools/cargo-ipv4-proxy.mjs
// Затем:  $env:CARGO_HTTP_PROXY = 'http://127.0.0.1:8765'

import http from 'node:http';
import net from 'node:net';

const PORT = Number(process.env.PROXY_PORT) || 8765;

const server = http.createServer((_req, res) => {
  res.statusCode = 405;
  res.end('CONNECT only');
});

server.on('connect', (req, clientSocket, head) => {
  const [host, rawPort] = (req.url || '').split(':');
  const port = Number(rawPort) || 443;
  const upstream = net.connect({ host, port, family: 4 }, () => {
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head && head.length > 0) upstream.write(head);
    upstream.pipe(clientSocket);
    clientSocket.pipe(upstream);
  });
  upstream.on('error', () => clientSocket.destroy());
  clientSocket.on('error', () => upstream.destroy());
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`cargo IPv4 proxy listening on http://127.0.0.1:${PORT}`);
});
