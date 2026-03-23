const greetForm = document.getElementById("greetForm");
const nameInput = document.getElementById("nameInput");
const greetingOutput = document.getElementById("greetingOutput");
const burstLayer = document.getElementById("burstLayer");

const animationModes = ["anim-pop", "anim-slide", "anim-jelly"];

function sanitizeName(value) {
  return value.replace(/\s+/g, " ").trim();
}

function chooseRandomAnimation() {
  const randomIndex = Math.floor(Math.random() * animationModes.length);
  return animationModes[randomIndex];
}

function clearGreetingAnimations() {
  animationModes.forEach((mode) => greetingOutput.classList.remove(mode));
}

function spawnBurst() {
  const particleCount = 14;
  const spread = 120;

  for (let i = 0; i < particleCount; i += 1) {
    const particle = document.createElement("span");
    particle.className = "burst";

    const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.35;
    const distance = spread * (0.4 + Math.random() * 0.8);
    const dx = `${Math.cos(angle) * distance}px`;
    const dy = `${Math.sin(angle) * distance}px`;

    const startX = 48 + (Math.random() * 8 - 4);
    const startY = 52 + (Math.random() * 8 - 4);

    particle.style.setProperty("--dx", dx);
    particle.style.setProperty("--dy", dy);
    particle.style.setProperty("--x", `${startX}%`);
    particle.style.setProperty("--y", `${startY}%`);

    burstLayer.appendChild(particle);

    setTimeout(() => particle.remove(), 820);
  }
}

function renderGreeting(name) {
  const safeName = sanitizeName(name);
  greetingOutput.textContent = safeName ? `Hello ${safeName}` : "Hello";

  clearGreetingAnimations();
  greetingOutput.classList.remove("visible");

  // Reflow so repeated clicks can replay the animation.
  // eslint-disable-next-line no-unused-expressions
  greetingOutput.offsetHeight;

  greetingOutput.classList.add("visible", chooseRandomAnimation());
}

greetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  renderGreeting(nameInput.value);
  spawnBurst();
});
