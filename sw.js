const C='flm-v5-1',F=["./", "index.html", "styles.css", "manifest.webmanifest", "src/templates.js", "src/core/bin.js", "src/core/zip.js", "src/audio/wav-dwp.js", "src/audio/recovery.js", "src/flp/reader.js", "src/model/notes.js", "src/model/song.js", "src/model/rules.js", "src/flm/writer.js", "src/core/convert.js", "src/downgrade/flp-downgrader.js", "src/ui/i18n.js", "src/ui/app.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
