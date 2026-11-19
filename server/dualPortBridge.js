import http from 'http';

function createProxy(fromPort, targetPort) {
  const server = http.createServer((req, res) => {
    const options = {
      hostname: '127.0.0.1',
      port: targetPort,
      path: req.url,
      method: req.method,
      headers: req.headers
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    });

    proxyReq.on('error', () => {
      // If target server is still booting up, redirect browser cleanly
      res.writeHead(302, { Location: `http://localhost:${targetPort}${req.url}` });
      res.end();
    });

    req.pipe(proxyReq, { end: true });
  });

  server.on('error', (err) => {
    // Port may already be in use
    console.log(`Port ${fromPort} bridge notice: ${err.message}`);
  });

  server.listen(fromPort, '0.0.0.0', () => {
    console.log(`✅ Dual-port bridge active: http://localhost:${fromPort} -> http://localhost:${targetPort}`);
  });

  return server;
}

// Bridge port 3001 -> 3000
createProxy(3001, 3000);
// Bridge default Vite port 5173 -> 3000
createProxy(5173, 3000);
