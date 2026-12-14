const projects = [...document.querySelectorAll("[data-id]")];
const stage = document.querySelector(".stage");
const preview = document.querySelector("#preview");
const dialog = document.querySelector("dialog");
const bench = document.querySelector("#bench");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const initial = projects.find(button => button.getAttribute("aria-pressed") === "true");
const counter = document.querySelector("#counter");
const slides = projects.flatMap(project => {
  const ids = [project.dataset.id, ...(project.dataset.extra?.split(" ") || [])];
  return ids.map((id, index) => ({
    project, media: document.getElementById(id), index, count: ids.length
  }));
});
let current;
let pinned = null;

function updatePlayback() {
  if (current.media.id === "bench" && !reducedMotion.matches && !document.hidden) {
    bench.play().catch(() => {}); // Keep the poster if playback is blocked.
  } else {
    bench.pause();
  }
}

function show(project, slide = slides.find(item => item.project === project)) {
  current = slide;
  for (const button of projects) {
    button.setAttribute("aria-pressed", button === project);
  }
  for (const item of slides) {
    item.media.classList.toggle("visible", item === slide);
    item.media.setAttribute("aria-hidden", item !== slide);
  }
  const { media, index, count } = slide;
  const description = media.alt || media.getAttribute("aria-label");
  preview.setAttribute("aria-label", (dialog.open ? "Close" : "Enlarge") + " — " + description);
  counter.hidden = count === 1;
  counter.textContent = (index + 1) + " / " + count;
  counter.setAttribute("aria-label", "Photo " + (index + 1) + " of " + count + ". Show next photo");
  updatePlayback();
}

function step(direction) {
  const next = slides[(slides.indexOf(current) + direction + slides.length) % slides.length];
  pinned = next.project;
  if (projects.includes(document.activeElement)) pinned.focus();
  show(pinned, next);
}

counter.addEventListener("click", () => {
  step(current.index + 1 === current.count ? -current.index : 1);
});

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
  dialog.append(preview, counter);
  dialog.showModal();
  show(current.project, current);
});

document.querySelector("#close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  stage.append(preview, counter);
  show(current.project, current);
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
