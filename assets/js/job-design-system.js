const app = document.getElementById("app");
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");
const routeLinks = document.querySelectorAll("[data-route-link]");

const ROUTES = {
  "/": { title: "Landing", view: "landing", isNotFound: false },
  "/dashboard": { title: "Dashboard", view: "dashboard", isNotFound: false },
  "/settings": { title: "Settings", view: "settings", isNotFound: false },
  "/saved": { title: "Saved", view: "saved", isNotFound: false },
  "/digest": { title: "Digest", view: "digest", isNotFound: false },
  "/proof": { title: "Proof", view: "proof", isNotFound: false },
};

function normalizePath(pathname) {
  if (!pathname) return "/";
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

function renderTemplate(route) {
  if (route.isNotFound) {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Page Not Found</h1>
        <p class="route-subtext">The page you are looking for does not exist.</p>
      </section>
    `;
  }

  if (route.view === "landing") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Stop Missing The Right Jobs.</h1>
        <p class="route-subtext">Precision-matched job discovery delivered daily at 9AM.</p>
        <div class="route-actions">
          <a class="btn-primary" href="/settings" data-route-link>Start Tracking</a>
        </div>
      </section>
    `;
  }

  if (route.view === "settings") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Settings</h1>
        <p class="route-subtext">This section will be built in the next step.</p>
        <div class="placeholder-panel">
          <label class="field-label" for="roleKeywords">Role keywords</label>
          <input id="roleKeywords" class="field-input" type="text" placeholder="e.g. Product Manager, Data Analyst" />

          <label class="field-label" for="locations">Preferred locations</label>
          <input id="locations" class="field-input" type="text" placeholder="e.g. Bengaluru, Remote India" />

          <label class="field-label" for="mode">Mode (Remote / Hybrid / Onsite)</label>
          <select id="mode" class="field-input">
            <option>Remote</option>
            <option>Hybrid</option>
            <option>Onsite</option>
          </select>

          <label class="field-label" for="experience">Experience level</label>
          <input id="experience" class="field-input" type="text" placeholder="e.g. 3-5 years" />
        </div>
      </section>
    `;
  }

  if (route.view === "dashboard") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Dashboard</h1>
        <p class="route-subtext">No jobs yet. In the next step, you will load a realistic dataset.</p>
      </section>
    `;
  }

  if (route.view === "saved") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Saved</h1>
        <p class="route-subtext">Your saved jobs will appear here. This premium workspace will be built in the next step.</p>
      </section>
    `;
  }

  if (route.view === "digest") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Digest</h1>
        <p class="route-subtext">Your future daily summary will appear here once digest generation is added.</p>
      </section>
    `;
  }

  return `
    <section class="route-placeholder text-block">
      <h1 class="route-title">Proof</h1>
      <p class="route-subtext">Artifact collection placeholders will be built in the next step.</p>
    </section>
  `;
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
  app.innerHTML = renderTemplate(route);

  updateActiveLinks(route.isNotFound ? "" : route.path);
  closeMobileMenu();

  const dynamicLinks = app.querySelectorAll("[data-route-link]");
  dynamicLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(link.getAttribute("href"));
    });
  });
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

renderRoute(window.location.pathname);

