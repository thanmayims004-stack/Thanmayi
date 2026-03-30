const app = document.getElementById("app");
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");
const routeLinks = document.querySelectorAll("[data-route-link]");
const STORAGE_KEY = "job-notification-tracker:saved-jobs";
const jobs = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : JOBS_DATA;

const ROUTES = {
  "/": { view: "landing", isNotFound: false },
  "/dashboard": { view: "dashboard", isNotFound: false },
  "/settings": { view: "settings", isNotFound: false },
  "/saved": { view: "saved", isNotFound: false },
  "/digest": { view: "digest", isNotFound: false },
  "/proof": { view: "proof", isNotFound: false },
};

function normalizePath(pathname) {
  if (!pathname) return "/";
  return pathname.endsWith("/") && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
}

function getRoute(pathname) {
  const normalized = normalizePath(pathname);
  if (ROUTES[normalized]) return { path: normalized, ...ROUTES[normalized] };
  return { path: normalized, view: "not-found", isNotFound: true };
}

function getSavedIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_err) {
    return [];
  }
}

function setSavedIds(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function isSaved(id) {
  return getSavedIds().includes(id);
}

function toggleSaved(id) {
  const ids = getSavedIds();
  if (ids.includes(id)) {
    setSavedIds(ids.filter((savedId) => savedId !== id));
    return false;
  }
  setSavedIds([...ids, id]);
  return true;
}

function optionsMarkup(values) {
  return values.map((value) => `<option value="${value}">${value}</option>`).join("");
}

function renderFilters(sectionId) {
  const locations = [...new Set(jobs.map((job) => job.location))].sort();
  const modes = [...new Set(jobs.map((job) => job.mode))];
  const experiences = ["Fresher", "0-1", "1-3", "3-5"];
  const sources = ["Linkedin", "Naukri", "Indeed"];

  return `
    <section class="filter-bar" aria-label="Filter jobs">
      <input class="field-input" data-filter="${sectionId}-keyword" type="text" placeholder="Search title or company" />
      <select class="field-input" data-filter="${sectionId}-location">
        <option value="">All locations</option>
        ${optionsMarkup(locations)}
      </select>
      <select class="field-input" data-filter="${sectionId}-mode">
        <option value="">All modes</option>
        ${optionsMarkup(modes)}
      </select>
      <select class="field-input" data-filter="${sectionId}-experience">
        <option value="">All experience</option>
        ${optionsMarkup(experiences)}
      </select>
      <select class="field-input" data-filter="${sectionId}-source">
        <option value="">All sources</option>
        ${optionsMarkup(sources)}
      </select>
      <select class="field-input" data-filter="${sectionId}-sort">
        <option value="latest">Latest</option>
        <option value="oldest">Oldest</option>
      </select>
    </section>
  `;
}

function renderJobCard(job) {
  const postedText = job.postedDaysAgo === 0 ? "Today" : `${job.postedDaysAgo} days ago`;
  const saveText = isSaved(job.id) ? "Saved" : "Save";
  return `
    <article class="job-card" data-job-id="${job.id}">
      <div class="job-card__head">
        <h3 class="job-title">${job.title}</h3>
        <span class="source-badge">${job.source}</span>
      </div>
      <p class="job-meta">${job.company} · ${job.location} · ${job.mode}</p>
      <p class="job-meta">${job.experience} · ${job.salaryRange} · ${postedText}</p>
      <div class="job-actions">
        <button class="btn-secondary" type="button" data-action="view">View</button>
        <button class="btn-secondary" type="button" data-action="save">${saveText}</button>
        <a class="btn-primary" href="${job.applyUrl}" target="_blank" rel="noopener noreferrer">Apply</a>
      </div>
    </article>
  `;
}

function renderJobListMarkup(sectionId, heading, subtext, includeEmptyCopy) {
  return `
    <section class="route-placeholder">
      <div class="text-block">
        <h1 class="route-title">${heading}</h1>
        <p class="route-subtext">${subtext}</p>
      </div>
      ${renderFilters(sectionId)}
      <section id="${sectionId}-list" class="job-list" aria-live="polite"></section>
      <p id="${sectionId}-no-results" class="route-subtext hidden">${includeEmptyCopy}</p>
    </section>
  `;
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
          <input id="roleKeywords" class="field-input" type="text" placeholder="e.g. React Developer, Data Analyst" />
          <label class="field-label" for="locations">Preferred locations</label>
          <input id="locations" class="field-input" type="text" placeholder="e.g. Bengaluru, Remote India" />
          <label class="field-label" for="mode">Mode (Remote / Hybrid / Onsite)</label>
          <select id="mode" class="field-input"><option>Remote</option><option>Hybrid</option><option>Onsite</option></select>
          <label class="field-label" for="experience">Experience level</label>
          <input id="experience" class="field-input" type="text" placeholder="e.g. 1-3 years" />
        </div>
      </section>
    `;
  }

  if (route.view === "dashboard") {
    return renderJobListMarkup(
      "dashboard",
      "Dashboard",
      "No jobs yet. In the next step, you will load a realistic dataset.",
      "No jobs match your search."
    );
  }

  if (route.view === "saved") {
    return renderJobListMarkup(
      "saved",
      "Saved",
      "Your bookmarked opportunities appear here for quick review.",
      "No jobs match your search."
    );
  }

  if (route.view === "digest") {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Digest</h1>
        <p class="route-subtext">Your daily premium summary will appear here in the next step.</p>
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

function applyFilters(inputJobs, sectionId) {
  const keyword = (document.querySelector(`[data-filter="${sectionId}-keyword"]`)?.value || "").trim().toLowerCase();
  const location = document.querySelector(`[data-filter="${sectionId}-location"]`)?.value || "";
  const mode = document.querySelector(`[data-filter="${sectionId}-mode"]`)?.value || "";
  const experience = document.querySelector(`[data-filter="${sectionId}-experience"]`)?.value || "";
  const source = document.querySelector(`[data-filter="${sectionId}-source"]`)?.value || "";
  const sort = document.querySelector(`[data-filter="${sectionId}-sort"]`)?.value || "latest";

  const filtered = inputJobs.filter((job) => {
    const matchesKeyword =
      keyword.length === 0 ||
      job.title.toLowerCase().includes(keyword) ||
      job.company.toLowerCase().includes(keyword);
    const matchesLocation = !location || job.location === location;
    const matchesMode = !mode || job.mode === mode;
    const matchesExperience = !experience || job.experience === experience;
    const matchesSource = !source || job.source === source;
    return matchesKeyword && matchesLocation && matchesMode && matchesExperience && matchesSource;
  });

  filtered.sort((a, b) => (sort === "oldest" ? b.postedDaysAgo - a.postedDaysAgo : a.postedDaysAgo - b.postedDaysAgo));
  return filtered;
}

function wireJobCardActions(container, list) {
  container.querySelectorAll("[data-action='view']").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest("[data-job-id]");
      const job = list.find((item) => item.id === card?.dataset.jobId);
      if (job) openModal(job);
    });
  });

  container.querySelectorAll("[data-action='save']").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest("[data-job-id]");
      if (!card) return;
      const currentlySaved = toggleSaved(card.dataset.jobId);
      button.textContent = currentlySaved ? "Saved" : "Save";
      if (normalizePath(window.location.pathname) === "/saved") {
        mountSaved();
      }
    });
  });
}

function mountList(sectionId, baseJobs) {
  const listContainer = document.getElementById(`${sectionId}-list`);
  const noResults = document.getElementById(`${sectionId}-no-results`);
  if (!listContainer || !noResults) return;

  const render = () => {
    const filtered = applyFilters(baseJobs, sectionId);
    if (filtered.length === 0) {
      listContainer.innerHTML = "";
      noResults.classList.remove("hidden");
      return;
    }
    noResults.classList.add("hidden");
    listContainer.innerHTML = filtered.map(renderJobCard).join("");
    wireJobCardActions(listContainer, filtered);
  };

  app.querySelectorAll(`[data-filter^="${sectionId}-"]`).forEach((element) => {
    element.addEventListener("input", render);
    element.addEventListener("change", render);
  });

  render();
}

function mountDashboard() {
  mountList("dashboard", jobs);
}

function mountSaved() {
  const savedIds = getSavedIds();
  const savedJobs = jobs.filter((job) => savedIds.includes(job.id));
  const listContainer = document.getElementById("saved-list");
  const noResults = document.getElementById("saved-no-results");
  if (!listContainer || !noResults) return;

  if (savedJobs.length === 0) {
    listContainer.innerHTML = `
      <section class="text-block">
        <h2 class="empty-title">No saved jobs yet</h2>
        <p class="route-subtext">Save roles from Dashboard and they will appear here after reloads.</p>
      </section>
    `;
    noResults.classList.add("hidden");
    app.querySelectorAll(`[data-filter^="saved-"]`).forEach((element) => {
      element.disabled = true;
    });
    return;
  }

  app.querySelectorAll(`[data-filter^="saved-"]`).forEach((element) => {
    element.disabled = false;
  });
  mountList("saved", savedJobs);
}

function openModal(job) {
  const existing = document.getElementById("jobModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "jobModal";
  modal.className = "modal-overlay";
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Job details">
      <h2 class="route-title modal-title">${job.title}</h2>
      <p class="job-meta">${job.company} · ${job.location} · ${job.mode}</p>
      <p class="job-meta">${job.experience} · ${job.salaryRange} · ${job.source}</p>
      <p class="modal-description">${job.description.replace(/\n/g, "<br />")}</p>
      <p class="job-meta">Skills: ${job.skills.join(", ")}</p>
      <div class="job-actions">
        <a class="btn-primary" href="${job.applyUrl}" target="_blank" rel="noopener noreferrer">Apply</a>
        <button id="closeModal" class="btn-secondary" type="button">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("#closeModal")?.addEventListener("click", () => modal.remove());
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

function wireDynamicLinks() {
  app.querySelectorAll("[data-route-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(link.getAttribute("href"));
    });
  });
}

function renderRoute(pathname) {
  if (!app) return;
  const route = getRoute(pathname);
  app.innerHTML = renderTemplate(route);
  updateActiveLinks(route.isNotFound ? "" : route.path);
  closeMobileMenu();
  wireDynamicLinks();

  if (route.view === "dashboard") mountDashboard();
  if (route.view === "saved") mountSaved();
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

