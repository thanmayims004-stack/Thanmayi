const app = document.getElementById("app");
const menuToggle = document.getElementById("menuToggle");
const mobileMenu = document.getElementById("mobileMenu");
const routeLinks = document.querySelectorAll("[data-route-link]");
const STORAGE_KEY = "job-notification-tracker:saved-jobs";
const PREFS_KEY = "jobTrackerPreferences";
const STATUS_KEY_PREFIX = "jobTrackerStatus|";
const STATUS_UPDATES_KEY = "jobTrackerStatusUpdates";
const jobs = Array.isArray(window.JOBS_DATA) ? window.JOBS_DATA : [];
const DIGEST_PREFIX = "jobTrackerDigest_";
const TEST_STATUS_KEY = "jobTrackerTestStatus";

const ROUTES = {
  "/": { view: "landing", isNotFound: false },
  "/dashboard": { view: "dashboard", isNotFound: false },
  "/settings": { view: "settings", isNotFound: false },
  "/saved": { view: "saved", isNotFound: false },
  "/digest": { view: "digest", isNotFound: false },
  "/proof": { view: "proof", isNotFound: false },
  "/jt/07-test": { view: "test", isNotFound: false },
  "/jt/08-ship": { view: "ship", isNotFound: false },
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

function defaultPreferences() {
  return {
    roleKeywords: "",
    preferredLocations: [],
    preferredMode: [],
    experienceLevel: "",
    skills: "",
    minMatchScore: 40,
  };
}

function getPreferences() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    return {
      ...defaultPreferences(),
      ...parsed,
      preferredLocations: Array.isArray(parsed.preferredLocations) ? parsed.preferredLocations : [],
      preferredMode: Array.isArray(parsed.preferredMode) ? parsed.preferredMode : [],
      minMatchScore: Number.isFinite(Number(parsed.minMatchScore))
        ? Number(parsed.minMatchScore)
        : 40,
    };
  } catch (_err) {
    return defaultPreferences();
  }
}

function setPreferences(preferences) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
}

function getStatusMap() {
  const map = {};
  jobs.forEach((job) => {
    const value = localStorage.getItem(`${STATUS_KEY_PREFIX}${job.id}`);
    if (value) map[job.id] = value;
  });
  return map;
}

function getJobStatus(jobId) {
  const status = getStatusMap()[jobId];
  return status || "Not Applied";
}

function getStatusUpdates() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATUS_UPDATES_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (_err) {
    return [];
  }
}

function pushStatusUpdate(entry) {
  const updates = getStatusUpdates();
  const next = [entry, ...updates].slice(0, 30);
  localStorage.setItem(STATUS_UPDATES_KEY, JSON.stringify(next));
}

function setJobStatus(job, status) {
  localStorage.setItem(`${STATUS_KEY_PREFIX}${job.id}`, status);
  if (status !== "Not Applied") {
    pushStatusUpdate({
      jobId: job.id,
      title: job.title,
      company: job.company,
      status,
      changedAt: new Date().toISOString(),
    });
  }
}

function parseCommaValues(value) {
  return value
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function hasPreferenceSignals(preferences) {
  return (
    parseCommaValues(preferences.roleKeywords).length > 0 ||
    preferences.preferredLocations.length > 0 ||
    preferences.preferredMode.length > 0 ||
    Boolean(preferences.experienceLevel) ||
    parseCommaValues(preferences.skills).length > 0
  );
}

function computeMatchScore(job, preferences) {
  const roleKeywords = parseCommaValues(preferences.roleKeywords);
  const userSkills = parseCommaValues(preferences.skills);
  const title = job.title.toLowerCase();
  const description = job.description.toLowerCase();
  const jobSkills = job.skills.map((skill) => skill.toLowerCase());
  let score = 0;

  if (roleKeywords.some((keyword) => title.includes(keyword))) score += 25;
  if (roleKeywords.some((keyword) => description.includes(keyword))) score += 15;
  if (preferences.preferredLocations.includes(job.location)) score += 15;
  if (preferences.preferredMode.includes(job.mode)) score += 10;
  if (preferences.experienceLevel && preferences.experienceLevel === job.experience) score += 10;
  if (userSkills.some((skill) => jobSkills.includes(skill))) score += 15;
  if (job.postedDaysAgo <= 2) score += 5;
  if (job.source === "Linkedin") score += 5;

  return Math.min(score, 100);
}

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDigestStorageKey(dateKey) {
  return `${DIGEST_PREFIX}${dateKey}`;
}

function getDigestForDate(dateKey) {
  try {
    const parsed = JSON.parse(localStorage.getItem(getDigestStorageKey(dateKey)) || "null");
    return parsed && Array.isArray(parsed.jobs) ? parsed : null;
  } catch (_err) {
    return null;
  }
}

function setDigestForDate(dateKey, digestPayload) {
  localStorage.setItem(getDigestStorageKey(dateKey), JSON.stringify(digestPayload));
}

function generateDigestJobs(preferences) {
  const ranked = jobs
    .map((job) => ({ ...job, matchScore: computeMatchScore(job, preferences) }))
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.postedDaysAgo - b.postedDaysAgo;
    });
  return ranked.slice(0, 10);
}

function digestTextFromJobs(digestJobs, dateLabel) {
  const lines = [
    "Top 10 Jobs For You - 9AM Digest",
    dateLabel,
    "",
  ];
  digestJobs.forEach((job, index) => {
    lines.push(
      `${index + 1}. ${job.title} | ${job.company}`,
      `Location: ${job.location} | Experience: ${job.experience}`,
      `Match Score: ${job.matchScore}%`,
      `Apply: ${job.applyUrl}`,
      ""
    );
  });
  lines.push("This digest was generated based on your preferences.");
  return lines.join("\n");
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
  if (locations.includes("Bengaluru") && !locations.includes("Bangalore")) {
    locations.push("Bangalore");
    locations.sort();
  }
  const modes = [...new Set(jobs.map((job) => job.mode))];
  const experiences = ["Fresher", "0-1", "1-3", "3-5"];
  const sources = ["Linkedin", "Naukri", "Indeed"];
  const showMatchesToggle =
    sectionId === "dashboard"
      ? `<label class="toggle-row"><input type="checkbox" data-filter="${sectionId}-thresholdOnly" /> Show only jobs above my threshold</label>`
      : "";
  const statusFilter =
    sectionId === "dashboard"
      ? `
      <select class="field-input" data-filter="${sectionId}-status">
        <option value="">All statuses</option>
        <option value="Not Applied">Not Applied</option>
        <option value="Applied">Applied</option>
        <option value="Rejected">Rejected</option>
        <option value="Selected">Selected</option>
      </select>
    `
      : "";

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
        <option value="matchScore">Match Score</option>
        <option value="salary">Salary</option>
      </select>
      ${statusFilter}
      ${showMatchesToggle}
      <button class="btn-secondary filter-clear" type="button" data-action="clear-filters" data-section="${sectionId}">Clear All</button>
    </section>
  `;
}

function getScoreClass(score) {
  if (score >= 80) return "match--high";
  if (score >= 60) return "match--medium";
  if (score >= 40) return "match--neutral";
  return "match--low";
}

function getStatusClass(status) {
  if (status === "Applied") return "status--applied";
  if (status === "Rejected") return "status--rejected";
  if (status === "Selected") return "status--selected";
  return "status--not-applied";
}

function renderJobCard(job, preferences) {
  const postedText = job.postedDaysAgo === 0 ? "Today" : `${job.postedDaysAgo} days ago`;
  const saveText = isSaved(job.id) ? "Saved" : "Save";
  const matchScore = computeMatchScore(job, preferences);
  const status = getJobStatus(job.id);
  return `
    <article class="job-card" data-job-id="${job.id}">
      <div class="job-card__head">
        <h3 class="job-title">${job.title}</h3>
        <div class="job-badges">
          <span class="source-badge">${job.source}</span>
          <span class="match-badge ${getScoreClass(matchScore)}">${matchScore}% match</span>
          <span class="job-status-badge ${getStatusClass(status)}">${status}</span>
        </div>
      </div>
      <p class="job-meta">${job.company} · ${job.location} · ${job.mode}</p>
      <p class="job-meta">${job.experience} · ${job.salaryRange} · ${postedText}</p>
      <div class="job-actions">
        <button class="btn-secondary" type="button" data-action="view">View</button>
        <button class="btn-secondary" type="button" data-action="save">${saveText}</button>
        <a class="btn-primary" href="${job.applyUrl}" target="_blank" rel="noopener noreferrer">Apply</a>
      </div>
      <div class="status-controls" role="group" aria-label="Application status">
        <button class="btn-secondary status-button ${status === "Not Applied" ? "is-active" : ""}" type="button" data-action="status" data-status="Not Applied">Not Applied</button>
        <button class="btn-secondary status-button ${status === "Applied" ? "is-active" : ""}" type="button" data-action="status" data-status="Applied">Applied</button>
        <button class="btn-secondary status-button ${status === "Rejected" ? "is-active" : ""}" type="button" data-action="status" data-status="Rejected">Rejected</button>
        <button class="btn-secondary status-button ${status === "Selected" ? "is-active" : ""}" type="button" data-action="status" data-status="Selected">Selected</button>
      </div>
    </article>
  `;
}

function renderJobListMarkup(sectionId, heading, subtext, includeEmptyCopy) {
  const banner =
    sectionId === "dashboard"
      ? `<p id="preferencesBanner" class="status-banner hidden">Set your preferences to activate intelligent matching.</p>`
      : "";
  return `
    <section class="route-placeholder">
      <div class="text-block">
        <h1 class="route-title">${heading}</h1>
        <p class="route-subtext">${subtext}</p>
      </div>
      ${banner}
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
    const preferences = getPreferences();
    const locations = [...new Set(jobs.map((job) => job.location))].sort();
    const experienceOptions = ["Fresher", "0-1", "1-3", "3-5"];
    const locationOptions = locations
      .map((location) => {
        const selected = preferences.preferredLocations.includes(location) ? "selected" : "";
        return `<option value="${location}" ${selected}>${location}</option>`;
      })
      .join("");
    const experienceMarkup = experienceOptions
      .map((value) => {
        const selected = preferences.experienceLevel === value ? "selected" : "";
        return `<option value="${value}" ${selected}>${value}</option>`;
      })
      .join("");
    const modeChecked = (mode) => (preferences.preferredMode.includes(mode) ? "checked" : "");
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Settings</h1>
        <p class="route-subtext">Set your preferences to improve ranking and threshold filtering on Dashboard.</p>
        <div class="placeholder-panel">
          <label class="field-label" for="roleKeywords">Role keywords</label>
          <input id="roleKeywords" class="field-input" type="text" placeholder="e.g. React Developer, Data Analyst" value="${preferences.roleKeywords}" />
          <label class="field-label" for="preferredLocations">Preferred locations</label>
          <select id="preferredLocations" class="field-input" multiple>${locationOptions}</select>
          <label class="field-label">Preferred mode</label>
          <div class="checkbox-group">
            <label><input type="checkbox" name="preferredMode" value="Remote" ${modeChecked("Remote")} /> Remote</label>
            <label><input type="checkbox" name="preferredMode" value="Hybrid" ${modeChecked("Hybrid")} /> Hybrid</label>
            <label><input type="checkbox" name="preferredMode" value="Onsite" ${modeChecked("Onsite")} /> Onsite</label>
          </div>
          <label class="field-label" for="experienceLevel">Experience level</label>
          <select id="experienceLevel" class="field-input">
            <option value="">Any experience</option>
            ${experienceMarkup}
          </select>
          <label class="field-label" for="skills">Skills</label>
          <input id="skills" class="field-input" type="text" placeholder="e.g. React, SQL, AWS" value="${preferences.skills}" />
          <label class="field-label" for="minMatchScore">Minimum match score</label>
          <input id="minMatchScore" type="range" min="0" max="100" step="1" value="${preferences.minMatchScore}" />
          <p id="minMatchScoreValue" class="job-meta">${preferences.minMatchScore}</p>
          <button id="savePreferences" class="btn-primary" type="button">Save Preferences</button>
          <p id="preferencesStatus" class="job-meta"></p>
        </div>
      </section>
    `;
  }

  if (route.view === "dashboard") {
    return renderJobListMarkup(
      "dashboard",
      "Dashboard",
      "No jobs yet. In the next step, you will load a realistic dataset.",
      "No roles match your criteria. Adjust filters or lower threshold."
    );
  }

  if (route.view === "saved") {
    return renderJobListMarkup(
      "saved",
      "Saved",
      "Your bookmarked opportunities appear here for quick review.",
      "No roles match your criteria. Adjust filters or lower threshold."
    );
  }

  if (route.view === "digest") {
    return `
      <section class="route-placeholder">
        <div class="text-block">
          <h1 class="route-title">Digest</h1>
          <p class="route-subtext">Demo Mode: Daily 9AM trigger simulated manually.</p>
        </div>
        <div class="route-actions">
          <button id="generateDigest" class="btn-primary" type="button">Generate Today's 9AM Digest (Simulated)</button>
          <button id="copyDigest" class="btn-secondary" type="button">Copy Digest to Clipboard</button>
          <a id="emailDigest" class="btn-secondary" href="#">Create Email Draft</a>
        </div>
        <p id="digestBlockingMessage" class="status-banner hidden">Set preferences to generate a personalized digest.</p>
        <p id="digestNoMatchMessage" class="status-banner hidden">No matching roles today. Check again tomorrow.</p>
        <section id="digestCard" class="digest-card hidden" aria-live="polite"></section>
        <section id="digestUpdates" class="digest-updates"></section>
      </section>
    `;
  }

  if (route.view === "test") {
    return renderTestChecklist();
  }

  if (route.view === "ship") {
    return renderShipLock();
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
  const status = document.querySelector(`[data-filter="${sectionId}-status"]`)?.value || "";
  const thresholdOnly = Boolean(
    document.querySelector(`[data-filter="${sectionId}-thresholdOnly"]`)?.checked
  );
  const preferences = getPreferences();
  const threshold = Number(preferences.minMatchScore) || 40;
  const normalizeLocation = (value) =>
    String(value || "")
      .trim()
      .toLowerCase()
      .replace("bangalore", "bengaluru");

  const filtered = inputJobs.filter((job) => {
    const matchesKeyword =
      keyword.length === 0 ||
      job.title.toLowerCase().includes(keyword) ||
      job.company.toLowerCase().includes(keyword);
    const matchesLocation =
      !location || normalizeLocation(job.location) === normalizeLocation(location);
    const matchesMode = !mode || job.mode === mode;
    const matchesExperience = !experience || job.experience === experience;
    const matchesSource = !source || job.source === source;
    const matchesStatus = !status || getJobStatus(job.id) === status;
    const matchesThreshold =
      !thresholdOnly || computeMatchScore(job, preferences) >= threshold;
    return (
      matchesKeyword &&
      matchesLocation &&
      matchesMode &&
      matchesExperience &&
      matchesSource &&
      matchesStatus &&
      matchesThreshold
    );
  });

  if (sort === "matchScore") {
    filtered.sort(
      (a, b) => computeMatchScore(b, preferences) - computeMatchScore(a, preferences)
    );
  } else if (sort === "salary") {
    filtered.sort((a, b) => extractSalaryValue(b.salaryRange) - extractSalaryValue(a.salaryRange));
  } else {
    filtered.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
  }

  return filtered;
}

function extractSalaryValue(salaryRange) {
  const text = String(salaryRange || "").toLowerCase();
  const matches = text.match(/\d+(\.\d+)?/g);
  if (!matches || matches.length === 0) return 0;
  const max = Math.max(...matches.map(Number));
  if (text.includes("lpa")) return max * 100000;
  if (text.includes("k")) return max * 1000;
  return max;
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

  container.querySelectorAll("[data-action='status']").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest("[data-job-id]");
      const status = button.getAttribute("data-status") || "Not Applied";
      if (!card) return;
      const job = list.find((item) => item.id === card.dataset.jobId);
      if (!job) return;
      setJobStatus(job, status);
      if (status !== "Not Applied") {
        showToast(`Status updated: ${status}`);
      }
      const currentPath = normalizePath(window.location.pathname);
      if (currentPath === "/saved") {
        mountSaved();
      } else if (currentPath === "/dashboard") {
        mountDashboard();
      }
    });
  });
}

function mountList(sectionId, baseJobs) {
  const listContainer = document.getElementById(`${sectionId}-list`);
  const noResults = document.getElementById(`${sectionId}-no-results`);
  if (!listContainer || !noResults) return;
  const preferences = getPreferences();
  const banner = document.getElementById("preferencesBanner");
  if (banner) {
    banner.classList.toggle("hidden", hasPreferenceSignals(preferences));
  }
  let previousMarkup = "";

  const resetFilters = () => {
    app.querySelectorAll(`[data-filter^="${sectionId}-"]`).forEach((element) => {
      if (element instanceof HTMLInputElement && element.type === "checkbox") {
        element.checked = false;
      } else if (element instanceof HTMLSelectElement) {
        if (element.dataset.filter === `${sectionId}-sort`) {
          element.value = "latest";
        } else {
          element.value = "";
        }
      } else if (element instanceof HTMLInputElement) {
        element.value = "";
      }
    });
  };

  const render = () => {
    const livePreferences = getPreferences();
    const filtered = applyFilters(baseJobs, sectionId);
    if (filtered.length === 0) {
      if (previousMarkup !== "") {
        listContainer.innerHTML = "";
        previousMarkup = "";
      }
      noResults.classList.remove("hidden");
      return;
    }
    noResults.classList.add("hidden");
    const markup = filtered.map((job) => renderJobCard(job, livePreferences)).join("");
    if (markup !== previousMarkup) {
      listContainer.innerHTML = markup;
      previousMarkup = markup;
      wireJobCardActions(listContainer, filtered);
    }
  };

  app.querySelectorAll(`[data-filter^="${sectionId}-"]`).forEach((element) => {
    element.addEventListener("input", render);
    element.addEventListener("change", render);
  });

  app.querySelectorAll(`[data-action="clear-filters"][data-section="${sectionId}"]`).forEach((button) => {
    button.addEventListener("click", () => {
      resetFilters();
      showToast("Filters reset");
      render();
    });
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

function mountSettings() {
  const saveButton = document.getElementById("savePreferences");
  const status = document.getElementById("preferencesStatus");
  const slider = document.getElementById("minMatchScore");
  const sliderLabel = document.getElementById("minMatchScoreValue");
  if (!saveButton || !status || !slider || !sliderLabel) return;

  slider.addEventListener("input", () => {
    sliderLabel.textContent = slider.value;
  });

  saveButton.addEventListener("click", () => {
    const selectedLocations = Array.from(
      document.getElementById("preferredLocations")?.selectedOptions || []
    ).map((option) => option.value);
    const selectedModes = Array.from(
      document.querySelectorAll('input[name="preferredMode"]:checked')
    ).map((input) => input.value);

    const preferences = {
      roleKeywords: document.getElementById("roleKeywords")?.value || "",
      preferredLocations: selectedLocations,
      preferredMode: selectedModes,
      experienceLevel: document.getElementById("experienceLevel")?.value || "",
      skills: document.getElementById("skills")?.value || "",
      minMatchScore: Number(slider.value),
    };

    setPreferences(preferences);
    status.textContent = "Preferences saved.";
  });
}

function getTestStatus() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TEST_STATUS_KEY) || "{}");
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch (_err) {
    return {};
  }
}

function setTestStatus(testId, checked) {
  const status = getTestStatus();
  status[testId] = checked;
  localStorage.setItem(TEST_STATUS_KEY, JSON.stringify(status));
}

function getTestProgress() {
  const status = getTestStatus();
  const total = 10;
  const passed = Object.values(status).filter(Boolean).length;
  return { passed, total };
}

function renderTestChecklist() {
  const testStatus = getTestStatus();
  const { passed, total } = getTestProgress();
  
  const tests = [
    { id: "prefs-persist", label: "Preferences persist after refresh", tooltip: "Set preferences in Settings, refresh page, verify they remain" },
    { id: "match-score", label: "Match score calculates correctly", tooltip: "Check that scores appear and are reasonable (0-100)" },
    { id: "matches-toggle", label: "\"Show only matches\" toggle works", tooltip: "Toggle the switch and verify filtering behavior" },
    { id: "save-persist", label: "Save job persists after refresh", tooltip: "Save a job, refresh page, verify it remains saved" },
    { id: "apply-newtab", label: "Apply opens in new tab", tooltip: "Click Apply on any job, verify it opens in new tab" },
    { id: "status-persist", label: "Status update persists after refresh", tooltip: "Change job status, refresh page, verify it remains" },
    { id: "status-filter", label: "Status filter works correctly", tooltip: "Filter by status, verify correct jobs appear" },
    { id: "digest-top10", label: "Digest generates top 10 by score", tooltip: "Generate digest, verify it shows top 10 matches" },
    { id: "digest-persist", label: "Digest persists for the day", tooltip: "Generate digest, refresh page, verify it persists" },
    { id: "no-errors", label: "No console errors on main pages", tooltip: "Check browser console for errors on main pages" }
  ];

  const testItems = tests.map(test => `
    <li class="test-item">
      <label class="test-label">
        <input type="checkbox" 
               class="test-checkbox" 
               data-test-id="${test.id}" 
               ${testStatus[test.id] ? "checked" : ""}>
        <span class="test-text">${test.label}</span>
        <span class="test-tooltip" title="${test.tooltip}">ⓘ</span>
      </label>
    </li>
  `).join("");

  return `
    <section class="route-placeholder">
      <div class="text-block">
        <h1 class="route-title">Test Checklist</h1>
        <p class="route-subtext">Verify all functionality before shipping.</p>
      </div>
      
      <div class="test-summary">
        <div class="test-progress">
          <span class="test-count">Tests Passed: ${passed} / ${total}</span>
          ${passed < total ? '<span class="test-warning">Resolve all issues before shipping.</span>' : ''}
        </div>
      </div>

      <div class="route-actions">
        <button id="resetTests" class="btn-secondary" type="button">Reset Test Status</button>
      </div>

      <ul class="test-list">
        ${testItems}
      </ul>
    </section>
  `;
}

function renderShipLock() {
  const { passed, total } = getTestProgress();
  
  if (passed < total) {
    return `
      <section class="route-placeholder text-block">
        <h1 class="route-title">Ship Locked</h1>
        <p class="route-subtext">Complete all tests before shipping.</p>
        <div class="route-actions">
          <a href="/jt/07-test" class="btn-primary" data-route-link>Go to Test Checklist</a>
        </div>
      </section>
    `;
  }

  return `
    <section class="route-placeholder text-block">
      <h1 class="route-title">Ready to Ship</h1>
      <p class="route-subtext">All tests passed. You're good to go!</p>
      <div class="route-actions">
        <span class="success-badge">✓ All ${total} tests passed</span>
      </div>
    </section>
  `;
}

function mountTest() {
  const testCheckboxes = document.querySelectorAll(".test-checkbox");
  const resetButton = document.getElementById("resetTests");

  testCheckboxes.forEach(checkbox => {
    checkbox.addEventListener("change", (e) => {
      const testId = e.target.dataset.testId;
      setTestStatus(testId, e.target.checked);
      
      // Update the test summary live
      const { passed, total } = getTestProgress();
      const testCount = document.querySelector(".test-count");
      const testWarning = document.querySelector(".test-warning");
      
      if (testCount) {
        testCount.textContent = `Tests Passed: ${passed} / ${total}`;
      }
      
      if (testWarning) {
        if (passed < total) {
          if (!testWarning) {
            const testProgress = document.querySelector(".test-progress");
            testProgress.insertAdjacentHTML("beforeend", '<span class="test-warning">Resolve all issues before shipping.</span>');
          }
        } else {
          testWarning.remove();
        }
      }
    });
  });

  if (resetButton) {
    resetButton.addEventListener("click", () => {
      localStorage.removeItem(TEST_STATUS_KEY);
      location.reload();
    });
  }
}

function showToast(message) {
  const existing = document.getElementById("statusToast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.id = "statusToast";
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 2200);
}

function renderDigestCard(digestRecord) {
  const digestCard = document.getElementById("digestCard");
  if (!digestCard) return;
  const dateLabel = new Date(digestRecord.date).toDateString();
  const itemsMarkup = digestRecord.jobs
    .map(
      (job) => `
      <article class="digest-item">
        <h3 class="job-title">${job.title}</h3>
        <p class="job-meta">${job.company}</p>
        <p class="job-meta">${job.location} · ${job.experience}</p>
        <p class="job-meta">Match Score: ${job.matchScore}%</p>
        <a class="btn-primary" href="${job.applyUrl}" target="_blank" rel="noopener noreferrer">Apply</a>
      </article>
    `
    )
    .join("");

  digestCard.innerHTML = `
    <header class="digest-header">
      <h2 class="route-title digest-title">Top 10 Jobs For You - 9AM Digest</h2>
      <p class="route-subtext">${dateLabel}</p>
    </header>
    <div class="digest-list">${itemsMarkup}</div>
    <footer class="digest-footer">
      <p class="route-subtext">This digest was generated based on your preferences.</p>
    </footer>
  `;
  digestCard.classList.remove("hidden");
}

function mountDigest() {
  const generateButton = document.getElementById("generateDigest");
  const copyButton = document.getElementById("copyDigest");
  const emailLink = document.getElementById("emailDigest");
  const blocking = document.getElementById("digestBlockingMessage");
  const noMatch = document.getElementById("digestNoMatchMessage");
  const digestCard = document.getElementById("digestCard");
  const updatesContainer = document.getElementById("digestUpdates");
  if (!generateButton || !copyButton || !emailLink || !blocking || !noMatch || !digestCard || !updatesContainer) return;

  const preferences = getPreferences();
  const hasPrefs = hasPreferenceSignals(preferences);
  const todayKey = getTodayKey();
  const existingDigest = getDigestForDate(todayKey);

  const setEmptyState = (showBlocking, showNoMatch) => {
    blocking.classList.toggle("hidden", !showBlocking);
    noMatch.classList.toggle("hidden", !showNoMatch);
    digestCard.classList.add("hidden");
    digestCard.innerHTML = "";
    copyButton.setAttribute("aria-disabled", "true");
    emailLink.setAttribute("aria-disabled", "true");
    emailLink.href = "#";
  };

  const setDigestActions = (digestRecord) => {
    const dateLabel = new Date(digestRecord.date).toDateString();
    const plainText = digestTextFromJobs(digestRecord.jobs, dateLabel);
    copyButton.removeAttribute("aria-disabled");
    emailLink.removeAttribute("aria-disabled");
    emailLink.href = `mailto:?subject=${encodeURIComponent(
      "My 9AM Job Digest"
    )}&body=${encodeURIComponent(plainText)}`;
    copyButton.onclick = async () => {
      try {
        await navigator.clipboard.writeText(plainText);
      } catch (_err) {
        const textarea = document.createElement("textarea");
        textarea.value = plainText;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
    };
  };

  const renderUpdates = () => {
    const updates = getStatusUpdates().slice(0, 8);
    if (updates.length === 0) {
      updatesContainer.innerHTML = `
        <h3 class="job-title">Recent Status Updates</h3>
        <p class="route-subtext">No recent status updates.</p>
      `;
      return;
    }
    updatesContainer.innerHTML = `
      <h3 class="job-title">Recent Status Updates</h3>
      <div class="digest-updates-list">
        ${updates
          .map((update) => {
            const changedDate = new Date(update.changedAt).toLocaleDateString();
            return `
              <article class="digest-update-item">
                <p class="job-meta">${update.title}</p>
                <p class="job-meta">${update.company}</p>
                <p class="job-meta">${update.status} · ${changedDate}</p>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  };

  if (!hasPrefs) {
    setEmptyState(true, false);
  } else if (existingDigest && existingDigest.jobs.length > 0) {
    blocking.classList.add("hidden");
    noMatch.classList.add("hidden");
    renderDigestCard(existingDigest);
    setDigestActions(existingDigest);
  } else if (existingDigest && existingDigest.jobs.length === 0) {
    setEmptyState(false, true);
  } else {
    setEmptyState(false, false);
  }
  renderUpdates();

  generateButton.addEventListener("click", () => {
    const latestPreferences = getPreferences();
    if (!hasPreferenceSignals(latestPreferences)) {
      setEmptyState(true, false);
      return;
    }

    const today = getTodayKey();
    const alreadySaved = getDigestForDate(today);
    const digestJobs =
      alreadySaved?.jobs ||
      generateDigestJobs(latestPreferences).filter(
        (job) => job.matchScore >= Number(latestPreferences.minMatchScore || 40)
      );
    const record = alreadySaved || { date: today, jobs: digestJobs };
    if (!alreadySaved) {
      setDigestForDate(today, record);
    }

    if (record.jobs.length === 0) {
      setEmptyState(false, true);
      return;
    }

    blocking.classList.add("hidden");
    noMatch.classList.add("hidden");
    renderDigestCard(record);
    setDigestActions(record);
    renderUpdates();
  });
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
  if (route.view === "settings") mountSettings();
  if (route.view === "digest") mountDigest();
  if (route.view === "test") mountTest();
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

