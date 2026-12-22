"use strict";
/* Service worker להתראות פוש — סידור משמרות.
   הקובץ חייב לשבת לצד index.html באותה תיקייה (shifts/ ב־GitHub Pages),
   כדי שה־scope שלו יכסה את האתר. השליחה נעשית משרת חיצוני עם מפתח
   ה־VAPID הפרטי; כאן רק מציגים את ההתראה ופותחים את האתר בלחיצה.
   מטען צפוי מהשרת (JSON): {title, body, url, tag} — כולם אופציונליים. */

self.addEventListener("install", function (event) {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", function (event) {
  var data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  var title = data.title || "סידור משמרות";
  var options = {
    body: data.body || "יש עדכון חדש בסידור המשמרות",
    lang: "he",
    dir: "rtl",
    tag: data.tag || "shift-scheduler",
    renotify: !!data.tag,
    data: { url: data.url || "./" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || "./";
  var url = new URL(target, self.registration.scope).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(function (clients) {
        for (var i = 0; i < clients.length; i++) {
          var client = clients[i];
          if (client.url.indexOf(self.registration.scope) === 0 && "focus" in client) {
            if ("navigate" in client && client.url !== url) {
              return client.navigate(url).then(function (c) {
                return c && c.focus();
              });
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});

/* כשהדפדפן מחליף מנוי, נרשמים מחדש עם אותם פרמטרים. שמירת המנוי החדש
   ב־Firestore נעשית בביקור הבא באתר (checkPushState מרענן את הרשומה). */
self.addEventListener("pushsubscriptionchange", function (event) {
  var options = event.oldSubscription && event.oldSubscription.options;
  if (!options) return;
  event.waitUntil(self.registration.pushManager.subscribe(options));
});
