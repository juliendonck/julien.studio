const projects = [...document.querySelectorAll("[data-id]")];
const stage = document.querySelector(".stage");
const preview = document.querySelector("#preview");
const dialog = document.querySelector("dialog");
const bench = document.querySelector("#bench");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const initial = projects.find(button => button.getAttribute("aria-pressed") === "true");
let current = initial;
let pinned = null;

function updatePlayback() {
  if (current.dataset.id === "bench" && !reducedMotion.matches && !document.hidden) {
    bench.play().catch(() => {}); // Keep the poster if playback is blocked.
  } else {
    bench.pause();
  }
}

function show(project) {
  current = project;
  for (const button of projects) {
    const active = button === project;
    button.setAttribute("aria-pressed", active);
    const media = document.getElementById(button.dataset.id);
    media.classList.toggle("visible", active);
    media.setAttribute("aria-hidden", !active);
    if (active) {
      const description = media.alt || media.getAttribute("aria-label");
      preview.setAttribute("aria-label", (dialog.open ? "Close" : "Enlarge") + " — " + description);
    }
  }
  updatePlayback();
}

function step(direction) {
  const index = (projects.indexOf(current) + direction + projects.length) % projects.length;
  pinned = projects[index];
  show(pinned);
  if (projects.includes(document.activeElement)) pinned.focus();
}

for (const project of projects) {
  project.addEventListener("pointerenter", event => {
    if (!pinned && event.pointerType === "mouse") show(project);
  });
  project.addEventListener("focus", () => {
    if (project.matches(":focus-visible")) show(project);
  });
  project.addEventListener("click", () => {
    pinned = pinned === project ? null : project;
    show(pinned || initial);
  });
}

document.querySelector("ol").addEventListener("pointerleave", () => {
  if (!pinned && !document.querySelector("ol :focus-visible")) show(initial);
});

preview.addEventListener("click", () => {
  if (dialog.open) return dialog.close();
  dialog.append(preview);
  dialog.showModal();
  show(current);
});

document.querySelector("#close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  stage.append(preview);
  show(current);
  preview.focus({ preventScroll: true });
});

document.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === "Escape" && !dialog.open) {
    pinned = null;
    show(initial);
  }
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }
});

let start;
preview.addEventListener("touchstart", event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });

preview.addEventListener("touchend", event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) {
    if (event.cancelable) event.preventDefault();
    step(dx < 0 ? 1 : -1);
  }
  start = null;
});

reducedMotion.addEventListener("change", updatePlayback);
document.addEventListener("visibilitychange", updatePlayback);
show(initial);
