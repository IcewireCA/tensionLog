/* tensionLog — service worker: precache the shell, serve the approved generation.
   Version-gated update model (F-5.8, F-5.10): only a higher BUILD_VERSION is offered. */
const CACHE = "tensionlog-v20";
const BUILD_VERSION = "0.55";   // release version — must equal APP_VERSION in index.html
const CACHE_PREFIX = "tensionlog-v";
const SHELL_DB = "tensionlog-shell";
const SHELL_DB_VERSION = 1;
const SHELL_STORE = "meta";
const APPROVED_VERSION_KEY = "approvedVersion";
const APPROVED_KEY = "approvedCache";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

/* ---------- version compare (numeric, dot-separated; F-5.10) ---------- */
function cmpVersions(a, b) {
  const pa = String(a || "").split(".");
  const pb = String(b || "").split(".");
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = Number(pa[i] || 0) || 0;
    const y = Number(pb[i] || 0) || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

/* ---------- approval record (IndexedDB tensionlog-shell → meta) ---------- */
let shellDbPromise = null;
function shellDb() {
  if (!shellDbPromise) {
    shellDbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(SHELL_DB, SHELL_DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SHELL_STORE)) db.createObjectStore(SHELL_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((err) => { shellDbPromise = null; throw err; });
  }
  return shellDbPromise;
}

function readApproval() {
  return shellDb().then((db) => new Promise((resolve) => {
    const out = { version: null, cache: null };
    let tx;
    try {
      tx = db.transaction(SHELL_STORE, "readonly");
      const store = tx.objectStore(SHELL_STORE);
      const rv = store.get(APPROVED_VERSION_KEY);
      const rc = store.get(APPROVED_KEY);
      rv.onsuccess = () => {
        out.version = (typeof rv.result === "string" && rv.result) ? rv.result : null;
      };
      rc.onsuccess = () => {
        out.cache = (typeof rc.result === "string" && rc.result) ? rc.result : null;
      };
      tx.oncomplete = () => resolve(out);
      tx.onerror = () => resolve({ version: null, cache: null });
      tx.onabort = () => resolve({ version: null, cache: null });
    } catch (e) {
      resolve({ version: null, cache: null });
    }
  })).catch(() => ({ version: null, cache: null }));
}

function writeApproval(version, cache) {
  return shellDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(SHELL_STORE, "readwrite");
    const store = tx.objectStore(SHELL_STORE);
    store.put(version, APPROVED_VERSION_KEY);
    store.put(cache, APPROVED_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

/* Delete every tensionlog-v* cache except the names in keep. */
function pruneCaches(keep) {
  return caches.keys().then((keys) => Promise.all(
    keys
      .filter((k) => k.indexOf(CACHE_PREFIX) === 0 && keep.indexOf(k) === -1)
      .map((k) => caches.delete(k))
  ));
}

/* ---------- lifecycle ---------- */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const rec = await readApproval();
    let approvedVersion = rec.version;
    let approvedCache = rec.cache;
    const hasCache = approvedCache ? await caches.has(approvedCache) : false;

    if (!approvedVersion || !approvedCache || !hasCache) {
      // first install (or lost approval cache): approve this build
      approvedVersion = BUILD_VERSION;
      approvedCache = CACHE;
      try { await writeApproval(BUILD_VERSION, CACHE); } catch (e) {}
      await pruneCaches([CACHE]);
    } else if (cmpVersions(BUILD_VERSION, approvedVersion) > 0) {
      // newer version staged as a pending update: keep approved + own
      await pruneCaches([approvedCache, CACHE]);
    } else {
      // same or older version: not an update — keep only the approved cache
      // (this also discards this worker's own cache when different)
      await pruneCaches([approvedCache]);
    }
    await self.clients.claim();
  })());
});

/* ---------- fetch: serve the approved generation only ---------- */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const rec = await readApproval();
    let approved = rec.cache;
    if (!approved || !(await caches.has(approved))) {
      approved = CACHE;
      try { await writeApproval(BUILD_VERSION, CACHE); } catch (e) {}
    }
    const cache = await caches.open(approved);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === "navigate") {
        const fallback = (await cache.match("./index.html")) || (await cache.match("./"));
        if (fallback) return fallback;
      }
      return new Response("Offline", { status: 503, statusText: "Offline" });
    }
  })());
});

/* ---------- messages: GET_STATUS / APPROVE (F-5.8, F-5.10) ---------- */
self.addEventListener("message", (event) => {
  const msg = event.data || {};
  const reply = (payload) => {
    if (event.source && event.source.postMessage) {
      event.source.postMessage(Object.assign({ id: msg.id }, payload));
    }
  };

  if (msg.type === "GET_STATUS") {
    event.waitUntil((async () => {
      const rec = await readApproval();
      const approvedVersion = rec.version || BUILD_VERSION;
      const approvedCache = rec.cache || CACHE;
      const pending = cmpVersions(BUILD_VERSION, approvedVersion) > 0;
      reply({
        type: "STATUS",
        own: CACHE,
        ownVersion: BUILD_VERSION,
        approved: approvedCache,
        approvedVersion,
        pending
      });
    })());
  } else if (msg.type === "APPROVE") {
    event.waitUntil((async () => {
      try {
        const rec = await readApproval();
        const approvedVersion = rec.version || BUILD_VERSION;
        if (!(await caches.has(CACHE)) || !(cmpVersions(BUILD_VERSION, approvedVersion) > 0)) {
          reply({ type: "APPROVED", ok: false });
          return;
        }
        await writeApproval(BUILD_VERSION, CACHE);
        await pruneCaches([CACHE]);
        reply({ type: "APPROVED", ok: true, approved: CACHE, approvedVersion: BUILD_VERSION });
      } catch (e) {
        reply({ type: "APPROVED", ok: false });
      }
    })());
  }
});
