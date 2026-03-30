const app = document.getElementById("app");
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");
const routeLinks = document.querySelectorAll("[data-route-link]");

const ROUTES = {
  "/dashboard": { title: "Dashboard", isNotFound: false },
  "/settings": { title: "Settings", isNotFound: false },
  "/saved": { title: "Saved", isNotFound: false },
  "/digest": { title: "Digest", isNotFound: false },
  "/proof": { title: "Proof", isNotFound: false },
};

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/dashboard";
  return pathname.endsWith("/") && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;
}

function getRoute(pathname) {
  const normalized = normalizePath(pathname);
  if (ROUTES[normalized]) {
    return { path: normalized, ...ROUTES[normalized] };
  }

  return {
    path: normalized,
    title: "Page Not Found",
    subtext: "The page you are looking for does not exist.",
    isNotFound: true,
  };
}

function closeMobileMenu() {
  if (!menuToggle || !mobileMenu) return;
  mobileMenu.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
}

function updateActiveLinks(activePath) {
  routeLinks.forEach((link) => {
    const href = link.getAttribute("href");
    const isActive = href === activePath;
    link.classList.toggle("active", isActive);
    link.setAttribute("aria-current", isActive ? "page" : "false");
  });
}

function renderRoute(pathname) {
  if (!app) return;
  const route = getRoute(pathname);
  const subtext = route.isNotFound
    ? route.subtext
    : "This section will be built in the next step.";

  app.innerHTML = `
    <section class="route-placeholder text-block">
      <h1 class="route-title">${route.title}</h1>
      <p class="route-subtext">${subtext}</p>
    </section>
  `;

  updateActiveLinks(route.isNotFound ? "" : route.path);
  closeMobileMenu();
}

function navigate(pathname) {
  const targetPath = normalizePath(pathname);
  if (targetPath === window.location.pathname) return;
  window.history.pushState({}, "", targetPath);
  renderRoute(targetPath);
}

routeLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    navigate(link.getAttribute("href"));
  });
});

if (menuToggle && mobileMenu) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mobileMenu.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });
}

window.addEventListener("popstate", () => {
  renderRoute(window.location.pathname);
});

if (window.location.pathname === "/") {
  window.history.replaceState({}, "", "/dashboard");
}

renderRoute(window.location.pathname);

