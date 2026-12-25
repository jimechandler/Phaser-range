// serves the page with a local three.js in place of the CDN, for real-browser testing
const http = require('http'), fs = require('fs'), path = require('path');
const src = process.argv[2] || require('path').join(__dirname, '..', 'index.html'), port = Number(process.argv[3] || 8765);
http.createServer((req, res) => {
  if (req.url === '/three.min.js') { res.setHeader('content-type', 'application/javascript'); return fs.createReadStream(path.join(__dirname, 'node_modules/three/build/three.min.js')).pipe(res); }
  let html = fs.readFileSync(src, 'utf8');
  html = html.replace(/<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js"><\/script>/, '<script src="/three.min.js"></script>');
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(html);
}).listen(port, () => console.log('serving', src, 'on', port));
