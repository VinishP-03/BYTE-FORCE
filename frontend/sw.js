// StudyMate Service Worker - PWA Offline Support
const CACHE_NAME = 'studymate-v1.0.0';
const STATIC_CACHE = 'studymate-static-v1';
const DYNAMIC_CACHE = 'studymate-dynamic-v1';

// Files to cache for offline use
const STATIC_FILES = [
  '/',
  '/home.html',
  '/features.html',
  '/manifest.json',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap'
];

// API endpoints that should work offline
const API_ENDPOINTS = [
  '/api/chatbot/message',
  '/api/auth/login',
  '/api/auth/signup'
];

// Install event - cache static files
self.addEventListener('install', event => {
  console.log('StudyMate Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('StudyMate Service Worker: Caching static files');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('StudyMate Service Worker: Static files cached successfully');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('StudyMate Service Worker: Error caching static files:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('StudyMate Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('StudyMate Service Worker: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('StudyMate Service Worker: Activated successfully');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  
  // Handle API requests
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleAPIRequest(request));
    return;
  }
  
  // Handle static files
  event.respondWith(
    caches.match(request)
      .then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }
        
        // If not in cache, fetch from network and cache dynamically
        return fetch(request)
          .then(response => {
            // Only cache successful responses
            if (response.status === 200) {
              const responseClone = response.clone();
              caches.open(DYNAMIC_CACHE)
                .then(cache => {
                  cache.put(request, responseClone);
                });
            }
            return response;
          })
          .catch(() => {
            // Return offline page for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/home.html');
            }
            
            // Return a basic offline response for other requests
            return new Response('Offline - StudyMate content not available', {
              status: 503,
              statusText: 'Service Unavailable',
              headers: new Headers({
                'Content-Type': 'text/plain'
              })
            });
          });
      })
  );
});

// Handle API requests with offline fallback
async function handleAPIRequest(request) {
  const url = new URL(request.url);
  
  try {
    // Try to fetch from network first
    const response = await fetch(request);
    
    // Cache successful responses
    if (response.status === 200) {
      const responseClone = response.clone();
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, responseClone);
    }
    
    return response;
  } catch (error) {
    console.log('StudyMate Service Worker: Network request failed, trying cache');
    
    // Try to get from cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return offline response for specific endpoints
    if (url.pathname === '/api/chatbot/message') {
      return new Response(JSON.stringify({
        success: true,
        response: "I'm currently offline, but I'll be back soon! In the meantime, you can still browse your uploaded PDFs and use the offline features of StudyMate.",
        offline: true
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Generic offline response
    return new Response(JSON.stringify({
      success: false,
      error: 'This feature requires an internet connection. Please check your connection and try again.',
      offline: true
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Background sync for when connection is restored
self.addEventListener('sync', event => {
  console.log('StudyMate Service Worker: Background sync triggered');
  
  if (event.tag === 'studymate-sync') {
    event.waitUntil(syncOfflineData());
  }
});

// Sync offline data when connection is restored
async function syncOfflineData() {
  try {
    // Get offline data from IndexedDB or localStorage
    const offlineData = await getOfflineData();
    
    if (offlineData.length > 0) {
      console.log('StudyMate Service Worker: Syncing offline data...');
      
      for (const data of offlineData) {
        try {
          await fetch(data.url, {
            method: data.method,
            headers: data.headers,
            body: data.body
          });
          
          // Remove synced data
          await removeOfflineData(data.id);
        } catch (error) {
          console.error('StudyMate Service Worker: Failed to sync data:', error);
        }
      }
      
      console.log('StudyMate Service Worker: Offline data synced successfully');
    }
  } catch (error) {
    console.error('StudyMate Service Worker: Error syncing offline data:', error);
  }
}

// Placeholder functions for offline data management
async function getOfflineData() {
  // In a real implementation, this would get data from IndexedDB
  return [];
}

async function removeOfflineData(id) {
  // In a real implementation, this would remove data from IndexedDB
  console.log('Removing offline data:', id);
}

// Push notification handling
self.addEventListener('push', event => {
  console.log('StudyMate Service Worker: Push notification received');
  
  const options = {
    body: event.data ? event.data.text() : 'New update from StudyMate!',
    icon: '/manifest.json',
    badge: '/manifest.json',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Open StudyMate',
        icon: '/manifest.json'
      },
      {
        action: 'close',
        title: 'Close',
        icon: '/manifest.json'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('StudyMate', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', event => {
  console.log('StudyMate Service Worker: Notification clicked');
  
  event.notification.close();
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Handle messages from main thread
self.addEventListener('message', event => {
  console.log('StudyMate Service Worker: Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

console.log('StudyMate Service Worker: Loaded successfully');
