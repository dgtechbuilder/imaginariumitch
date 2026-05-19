// Cache version — increment when deploying a new build to bust old caches
var CACHE_NAME = 'imaginarium-v3';
var API_HOST = 'imaginariumitch.onrender.com';
var BUILD_VERSION_KEY = 'sw_build_hash';

self.addEventListener('install', function(event) {
    event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(keys) {
            return Promise.all(
                keys.filter(function(k) { return k !== CACHE_NAME; })
                    .map(function(k) { return caches.delete(k); })
            );
        }).then(function() {
            return self.clients.claim();
        }).then(function() {
            // Check if a new backend build has been deployed; purge stale Build/ cache if so
            return fetch('https://' + API_HOST + '/api/build-version')
                .then(function(r) { return r.json(); })
                .then(function(data) {
                    var storedHash = self.__BUILD_HASH__;
                    if (storedHash && storedHash !== data.hash) {
                        return caches.open(CACHE_NAME).then(function(cache) {
                            return cache.keys().then(function(keys) {
                                return Promise.all(
                                    keys.filter(function(req) {
                                        return new URL(req.url).pathname.startsWith('/Build/');
                                    }).map(function(req) { return cache.delete(req); })
                                );
                            });
                        });
                    }
                    self.__BUILD_HASH__ = data.hash;
                })
                .catch(function() {});
        })
    );
});

self.addEventListener('fetch', function(event) {
    var url = new URL(event.request.url);

    // Stale-while-revalidate for leaderboard API — fast first paint, fresh in background
    if (url.hostname === API_HOST && url.pathname === '/api/leaderboard') {
        event.respondWith(
            caches.open(CACHE_NAME).then(function(cache) {
                return cache.match(event.request).then(function(cached) {
                    var networkFetch = fetch(event.request).then(function(response) {
                        if (response.ok) {
                            cache.put(event.request, response.clone()).catch(function() {});
                        }
                        return response;
                    }).catch(function() { return null; });

                    return cached || networkFetch;
                });
            })
        );
        return;
    }

    // Background sync for score submissions — queue offline, return optimistic response
    if (url.hostname === API_HOST && url.pathname === '/api/score' && event.request.method === 'POST') {
        event.respondWith(
            fetch(event.request.clone()).catch(function() {
                event.request.clone().text().then(function(body) {
                    var openReq = indexedDB.open('imaginarium-sync', 1);
                    openReq.onupgradeneeded = function(e) {
                        e.target.result.createObjectStore('pending-scores', { autoIncrement: true });
                    };
                    openReq.onsuccess = function(e) {
                        var tx = e.target.result.transaction('pending-scores', 'readwrite');
                        tx.objectStore('pending-scores').add({ url: event.request.url, body: body, ts: Date.now() });
                    };
                });
                return new Response(
                    JSON.stringify({ success: true, offline: true, rank: null }),
                    { headers: { 'Content-Type': 'application/json' } }
                );
            })
        );
        return;
    }

    // Cache-first for large stable assets: Unity build files + background images
    if (url.pathname.startsWith('/Build/') || url.pathname.startsWith('/TemplateData/bg-')) {
        event.respondWith(
            caches.open(CACHE_NAME).then(function(cache) {
                return cache.match(event.request).then(function(cached) {
                    if (cached) return cached;
                    return fetch(event.request).then(function(response) {
                        if (response.ok) {
                            cache.put(event.request, response.clone()).catch(function() {});
                        }
                        return response;
                    });
                });
            }).catch(function() {
                return fetch(event.request);
            })
        );
        return;
    }

    // Network-first for HTML — always get the latest entry point
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request).catch(function() {
                return caches.match('/index.html');
            })
        );
    }
});
