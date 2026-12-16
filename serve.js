// Tiny zero-dependency static server: `node serve.js` → http://127.0.0.1:8910
const http = require("http"), fs = require("fs"), path = require("path");
const root = __dirname, port = +process.env.PORT || 8910;
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".json": "application/json" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { fs.readFile(path.join(root, "404.html"), (e, d) => { res.writeHead(404, { "Content-Type": "text/html" }); res.end(d || "Not found"); }); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("Storefront on http://127.0.0.1:" + port));
