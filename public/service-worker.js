self.addEventListener("push", event => {
  let data = {};

  if (event.data) {
    data = event.data.json();
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title || "ایرانا سرویس",
      {
        body: data.body || "اعلان جدید دارید.",
        icon: "/logo192.png",
        data: data.data || {}
      }
    )
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow("/")
  );
});