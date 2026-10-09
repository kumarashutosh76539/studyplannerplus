/* Web push handling for StudyPlanner+ daily routine reminders.
   Imported into the generated Workbox service worker via workbox.importScripts. */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "StudyPlanner+", body: event.data ? event.data.text() : "" };
  }

  const notification = data.notification || {};
  const link = data.fcm_options?.link || data.fcmOptions?.link || data.data?.url || data.url || "/today";
  const title = notification.title || data.title || "StudyPlanner+";
  const options = {
    body: notification.body || data.body || "Open the app to mark today's study routine.",
    icon: "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    tag: data.data?.tag || data.tag || "daily-routine-reminder",
    renotify: true,
    data: { url: link },
    actions: [{ action: "open", title: "Open" }],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/today";

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientList) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            try { await client.navigate(target); } catch { /* ignore */ }
          }
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    })()
  );
});
