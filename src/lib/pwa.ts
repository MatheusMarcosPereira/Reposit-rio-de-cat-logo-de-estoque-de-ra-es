const PREVIEW_HOST_PATTERN = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;

function isPreviewOrDevelopmentHost(hostname: string): boolean {
  const firstLabel = hostname.split(".")[0] ?? "";
  const lovableLikeHost =
    hostname.endsWith(".lovable.app") ||
    hostname.endsWith(".gpt-eng.com") ||
    hostname.endsWith(".gptengineer.run");
  return (
    (lovableLikeHost && PREVIEW_HOST_PATTERN.test(firstLabel)) ||
    (lovableLikeHost && /^project--.+-dev$/.test(firstLabel)) ||
    hostname === "lovableproject.com" ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "lovableproject-dev.com" ||
    hostname.endsWith(".lovableproject-dev.com") ||
    hostname === "beta.lovable.dev" ||
    hostname.endsWith(".beta.lovable.dev")
  );
}

function shouldRefuseRegistration(): boolean {
  if (!import.meta.env.PROD) return true;
  if (window.self !== window.top) return true;
  const hostname = window.location.hostname.toLowerCase();
  if (isPreviewOrDevelopmentHost(hostname)) return true;
  return new URLSearchParams(window.location.search).get("sw") === "off";
}

async function unregisterAppServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((registration) =>
        [registration.active, registration.waiting, registration.installing].some((worker) =>
          worker?.scriptURL.endsWith("/sw.js"),
        ),
      )
      .map((registration) => registration.unregister()),
  );
}

async function cacheCurrentPage(registration: ServiceWorkerRegistration): Promise<void> {
  if (!("caches" in window)) return;
  const cacheName = `workbox-runtime-${registration.scope}`;
  const cache = await caches.open(cacheName);
  const path = window.location.pathname;
  if (!(await cache.match(path))) {
    await cache.add(path);
  }
}

export async function registerAppSw(): Promise<void> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (shouldRefuseRegistration()) {
    await unregisterAppServiceWorker();
    return;
  }

  try {
    const { registerSW } = await import("virtual:pwa-register");
    registerSW({
      immediate: true,
      onRegisteredSW: (_swUrl, registration) => {
        if (registration) {
          void cacheCurrentPage(registration).catch(() => undefined);
        }
      },
    });
  } catch {
    // O app continua funcionando mesmo se o navegador bloquear o service worker.
  }
}
