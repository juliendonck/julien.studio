const projects = [...document.querySelectorAll("[data-id]")];
const stage = document.querySelector(".stage");
const preview = document.querySelector("#preview");
const dialog = document.querySelector("dialog");
const bench = document.querySelector("#bench");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const controls = document.querySelector("#controls");
const pause = document.querySelector("#pause");
const counter = document.querySelector("#counter");
const progress = document.querySelector("#progress");
const slides = projects.flatMap(project => {
  const ids = [project.dataset.id, ...(project.dataset.extra?.split(" ") || [])];
  return ids.map((id, index) => ({
    project, media: document.getElementById(id), index, count: ids.length
  }));
});
let current;
let pinned = null;

let timer;
let progressFrame;
let paused = reducedMotion.matches;

function positionProgress() {
  if (progress.hidden || !current) return;
  const { media } = current;
  // The enlarged view uses object-fit: contain. Exclude its letterboxing.
  const ratio = media.naturalWidth / media.naturalHeight || media.videoWidth / media.videoHeight;
  const height = ratio ? Math.min(media.clientHeight, media.clientWidth / ratio) : media.clientHeight;
  let bottom = (preview.clientHeight - height) / 2 + 14;
  if (!controls.hidden && controls.offsetLeft < (preview.clientWidth + progress.offsetWidth) / 2) {
    bottom = Math.max(bottom, preview.clientHeight - controls.offsetTop + 10);
  }
  progress.style.bottom = bottom + "px";
}

const sizes = new ResizeObserver(positionProgress);
sizes.observe(preview);
sizes.observe(controls);
preview.addEventListener("load", positionProgress, true);
bench.addEventListener("loadedmetadata", positionProgress);

function showProgress(duration) {
  progress.hidden = false;
  positionProgress();
  const start = performance.now();
  function draw(now) {
    const elapsed = Math.max(0, now - start);
    let remaining = duration - elapsed;
    let fraction = elapsed / duration;
    if (current.media === bench && Number.isFinite(bench.duration) && bench.duration > 0) {
      remaining = Math.min(remaining, (bench.duration - bench.currentTime) * 1000);
      fraction = Math.max(fraction, bench.currentTime / bench.duration);
    }
    progress.style.setProperty("--fill", Math.min(1, fraction));
    progress.style.opacity = Math.min(1, elapsed / 220, Math.max(0, remaining) / 220);
    progressFrame = requestAnimationFrame(draw);
  }
  draw(start);
}

function advance() {
  if (!current) return;
  const offset = current.index + 1 === current.count ? -current.index : 1;
  show(current.project, slides[slides.indexOf(current) + offset]);
}

function updatePlayback() {
  clearTimeout(timer);
  cancelAnimationFrame(progressFrame);
  progress.hidden = true;
  bench.pause();
  pause.textContent = paused ? "Play" : "Pause";
  if (!current || paused || document.hidden) return;
  const duration = current.media === bench ? 7000 : 4000;
  if (current.media === bench) {
    // Advance even if the video cannot load or playback is blocked.
    bench.play().catch(() => {});
  }
  if (current.count > 1) {
    timer = setTimeout(advance, duration);
    if (!reducedMotion.matches) showProgress(duration);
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
