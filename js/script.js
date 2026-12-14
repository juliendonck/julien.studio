const projects = [...document.querySelectorAll("[data-id]")];
const stage = document.querySelector(".stage");
const preview = document.querySelector("#preview");
const dialog = document.querySelector("dialog");
const bench = document.querySelector("#bench");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const controls = document.querySelector("#controls");
const pause = document.querySelector("#pause");
const counter = document.querySelector("#counter");
const slides = projects.flatMap(project => {
  const ids = [project.dataset.id, ...(project.dataset.extra?.split(" ") || [])];
  return ids.map((id, index) => ({
    project, media: document.getElementById(id), index, count: ids.length
  }));
});
let current;
let pinned = null;

let timer;
let paused = reducedMotion.matches;

function advance() {
  if (!current) return;
  const offset = current.index + 1 === current.count ? -current.index : 1;
  show(current.project, slides[slides.indexOf(current) + offset]);
}

function updatePlayback() {
  clearTimeout(timer);
  bench.pause();
  pause.textContent = paused ? "Play" : "Pause";
  if (!current || paused || document.hidden) return;
  if (current.media === bench) {
    // Advance even if the video cannot load or playback is blocked.
    timer = setTimeout(advance, 7000);
    bench.play().catch(() => {});
  } else if (current.count > 1) {
    timer = setTimeout(advance, 4000);
  }
}

bench.addEventListener("ended", () => {
  if (current?.media === bench && !paused) advance();
});
pause.addEventListener("click", () => {
  paused = !paused;
  updatePlayback();
});
counter.addEventListener("click", advance);

function show(project, slide = slides.find(item => item.project === project)) {
  if (slide?.media === bench && current?.media !== bench && bench.readyState) {
    bench.currentTime = 0;
  }
  current = slide;
  preview.hidden = !slide;
  controls.hidden = !slide || slide.count < 2 || !pinned;
  for (const button of projects) {
    button.setAttribute("aria-pressed", button === project);
  }
  for (const item of slides) {
    item.media.classList.toggle("visible", item === slide);
    item.media.setAttribute("aria-hidden", item !== slide);
  }
  if (!slide) return updatePlayback();
  const { media, index, count } = slide;
  const description = media.alt || media.getAttribute("aria-label");
  preview.setAttribute("aria-label", (dialog.open ? "Close" : "Enlarge") + " — " + description);
  counter.textContent = (index + 1) + " / " + count;
  counter.setAttribute("aria-label", "View " + (index + 1) + " of " + count + ". Show next view");
  updatePlayback();
}

function step(direction) {
  const next = slides[(slides.indexOf(current) + direction + slides.length) % slides.length];
  pinned = next.project;
  if (projects.includes(document.activeElement)) pinned.focus();
  show(pinned, next);
}

for (const project of projects) {
  project.addEventListener("pointerenter", event => {
    if (!pinned && event.pointerType === "mouse") show(project);
  });
  project.addEventListener("pointerleave", event => {
    if (!pinned && event.pointerType === "mouse" && !project.matches(":focus-visible")) show(null);
  });
  project.addEventListener("focus", () => {
    if (!pinned && project.matches(":focus-visible")) show(project);
  });
  project.addEventListener("blur", () => {
    if (!pinned && current?.project === project) show(null);
  });
  project.addEventListener("click", () => {
    pinned = pinned === project ? null : project;
    show(pinned, pinned === current?.project ? current : undefined);
  });
}

document.addEventListener("click", event => {
  if (!dialog.open && !event.target.closest("button")) {
    pinned = null;
    show(null);
  }
});

preview.addEventListener("click", () => {
  if (dialog.open) return dialog.close();
  dialog.append(preview, controls);
  dialog.showModal();
  show(current.project, current);
});

document.querySelector("#close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => {
  stage.append(preview, controls);
  show(current.project, current);
  preview.focus({ preventScroll: true });
});

document.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === "Escape" && !dialog.open) {
    pinned = null;
    show(null);
  }
  if (current && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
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

reducedMotion.addEventListener("change", () => {
  paused = reducedMotion.matches;
  updatePlayback();
});
document.addEventListener("visibilitychange", updatePlayback);
show(null);
