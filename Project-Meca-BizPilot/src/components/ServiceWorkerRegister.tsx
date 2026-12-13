"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let updateInterval: ReturnType<typeof setInterval> | undefined;
    let refreshing = false;
    // Only reload on controller change if this page was already controlled
    // when it loaded; on first install clients.claim() would otherwise
    // discard unsaved form state via an immediate reload.
    const hadController = Boolean(navigator.serviceWorker.controller);

    function onControllerChange() {
      if (refreshing || !hadController) return;
      refreshing = true;
      window.location.reload();
    }

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange
    );

    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        const checkForUpdates = () => {
          registration.update().catch(() => {
            /* Ignore update check failures */
          });
        };

        // Check on load and then every hour
        checkForUpdates();
        updateInterval = setInterval(checkForUpdates, 60 * 60 * 1000);
      })
      .catch(() => {
        /* Offline support is progressive enhancement — ignore failures. */
      });

    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange
      );
      if (updateInterval) clearInterval(updateInterval);
    };
  }, []);

  return null;
}
