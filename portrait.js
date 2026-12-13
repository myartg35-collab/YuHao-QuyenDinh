const portraitScene = document.querySelector(".portrait-scene");
const portraitStage = portraitScene.querySelector(".portrait-stage");
const portraitCopy = portraitStage.querySelector(".hero-copy");
const scrollMotion = matchMedia("(prefers-reduced-motion: no-preference)");
const holdUnits = parseFloat(getComputedStyle(portraitScene).getPropertyValue("--portrait-hold-svh")) || 0;
const scrollPace = Number(getComputedStyle(document.documentElement).getPropertyValue("--wedding-scroll-pace")) || 1;
const clampProgress = (value) => Math.max(0, Math.min(1, value));
function easePhase(progress, start, end) {
  const phase = clampProgress((progress - start) / (end - start));
  return phase * phase * (3 - 2 * phase);
}

const scrollPages = Array.from(document.querySelectorAll("[data-scroll-page]"), (track) => ({
  track,
  calendar: track.hasAttribute("data-calendar-page"),
  venue: track.hasAttribute("data-venue-page"),
  attire: track.hasAttribute("data-attire-page"),
  viewport: track.querySelector(".wedding-page-viewport"),
  content: track.querySelector(".wedding-page"),
  height: 0,
  overflow: 0,
}));

function measureScrollPages() {
  for (const page of scrollPages) {
    page.height = page.viewport.clientHeight;
    page.overflow = Math.max(0, page.content.offsetHeight - page.height);
    page.track.style.setProperty("--page-overflow", page.overflow + "px");
  }
  queuePortrait();
}

const rsvpSection = document.querySelector("#rsvp");

function paintRsvp() {
  const top = rsvpSection.getBoundingClientRect().top;
  const entrance = easePhase(1 - top / window.innerHeight, .02, .32);
  rsvpSection.style.setProperty("--rsvp-opacity", entrance.toFixed(3));
}

function paintSections() {
  for (const { track, viewport, height, overflow, calendar, venue, attire } of scrollPages) {
    if (!height) continue;
    const scroll = -track.getBoundingClientRect().top;
    const duration = height * scrollPace;
    const phase = scroll / duration;
    const entrance = easePhase(phase, 0, .18);
    const staged = calendar || venue || attire;
    // Hold the fully revealed date for twice its former .06 phase, and venue/attire for twice .07.
    const hold = calendar ? .50 : staged ? .51 : 0;
    const exit = easePhase((scroll - overflow) / duration, .34 + hold, .56 + hold);
    const offset = Math.max(0, Math.min(overflow, scroll - duration * (staged ? .72 : .22)));
    const opacity = entrance * (1 - exit);
    viewport.style.setProperty("--section-opacity", opacity.toFixed(3));
    if (calendar) {
      const card = easePhase(phase, .21, .36);
      const heading = easePhase(phase, .38, .45);
      const date = easePhase(phase, .43, .50);
      const times = easePhase(phase, .48, .56);
      const grid = easePhase(phase, .57, .72);
      viewport.style.setProperty("--calendar-card-opacity", card.toFixed(3));
      viewport.style.setProperty("--calendar-heading-opacity", heading.toFixed(3));
      viewport.style.setProperty("--calendar-date-opacity", date.toFixed(3));
      viewport.style.setProperty("--calendar-times-opacity", times.toFixed(3));
      viewport.style.setProperty("--calendar-grid-opacity", grid.toFixed(3));
      viewport.style.setProperty("--calendar-grid-offset", (24 * (1 - grid)).toFixed(1) + "px");
    }
    if (venue || attire) {
      const reveal = easePhase(phase, .21, .39);
      const text = easePhase(phase, .41, .53);
      const detail = easePhase(phase, .55, .71);
      viewport.style.setProperty("--page-card-opacity", reveal.toFixed(3));
      viewport.style.setProperty("--page-text-opacity", text.toFixed(3));
      viewport.style.setProperty("--page-detail-opacity", detail.toFixed(3));
      viewport.style.setProperty("--page-detail-offset", (24 * (1 - detail)).toFixed(1) + "px");
    }
    viewport.style.setProperty("--page-offset", -offset + "px");
    viewport.toggleAttribute("data-visible", opacity > .1);
  }
}

let portraitFrame = 0;

function paintPortrait() {
  portraitFrame = 0;
  if (!scrollMotion.matches) {
    portraitStage.removeAttribute("style");
    portraitCopy.inert = false;
    return;
  }
  const distance = portraitScene.offsetHeight - portraitStage.offsetHeight;
  const scroll = -portraitScene.getBoundingClientRect().top;
  // Keep the original 100:65 entry and exit distances; add a separate hold.
  const unit = distance / (100 + holdUnits + 65);
  const entryDistance = unit * 100;
  const exitStart = unit * (100 + holdUnits);
  const exitDistance = unit * 65;
  const progress = entryDistance > 0 ? clampProgress(scroll / entryDistance) : 1;
  const exit = exitDistance > 0 ? (scroll - exitStart) / exitDistance : 0;
  const copyExit = easePhase(exit, 0, .39);
  const frameExit = easePhase(exit, .13, .53);
  const subtitleExit = easePhase(exit, .27, .66);
  const titleExit = easePhase(exit, .36, .75);
  const photoExit = easePhase(exit, .76, 1);
  const titleRise = easePhase(progress, .08, .69);
  const titleOpacity = easePhase(progress, .08, .32);
  const subtitleRise = easePhase(progress, .16, .74);
  const subtitleOpacity = easePhase(progress, .16, .40);
  const frame = easePhase(progress, .25, .55);
  const copy = easePhase(progress, .64, .95);
  portraitStage.style.setProperty("--title-rise", titleRise);
  portraitStage.style.setProperty("--title-opacity", titleOpacity * (1 - titleExit));
  portraitStage.style.setProperty("--subtitle-rise", subtitleRise);
  portraitStage.style.setProperty("--subtitle-opacity", subtitleOpacity * (1 - subtitleExit));
  portraitStage.style.setProperty("--title-exit-offset", (64 * titleExit) + "px");
  portraitStage.style.setProperty("--subtitle-exit-offset", (64 * subtitleExit) + "px");
  portraitStage.style.setProperty("--photo-opacity", 1 - photoExit);
  portraitStage.style.setProperty("--frame-opacity", frame * (1 - frameExit));
  portraitStage.style.setProperty("--frame-offset", (32 * (1 - frame) - 50 * frameExit) + "px");
  portraitStage.style.setProperty("--copy-opacity", copy * (1 - copyExit));
  portraitStage.style.setProperty("--copy-offset", (36 * (1 - copy) - 52 * copyExit) + "px");
  portraitCopy.inert = copy * (1 - copyExit) < .55;
  paintSections();
  paintRsvp();
  document.documentElement.classList.toggle("portrait-revealed", scroll >= distance + 72);
}

function queuePortrait() {
  if (!portraitFrame) portraitFrame = requestAnimationFrame(paintPortrait);
}

function configurePortrait() {
  document.documentElement.classList.toggle("portrait-motion", scrollMotion.matches);
  paintPortrait();
}

const polaroidFrame = portraitStage.querySelector(".portrait-frame");
const portraitTitles = portraitStage.querySelectorAll(".portrait-title-text");

function fitPortraitTitles() {
  // The frame's client width excludes both side borders.
  const availableWidth = polaroidFrame.clientWidth - 2;
  const [chinese, vietnamese] = portraitTitles;
  if (availableWidth <= 0 || !chinese.offsetWidth || !vietnamese.offsetWidth) return;

  const measure = (title) => {
    const scale = availableWidth / title.offsetWidth;
    const center = title.parentElement.offsetTop + title.offsetTop + title.offsetHeight / 2;
    return { scale, center, height: title.offsetHeight * scale };
  };
  const first = measure(chinese);
  const second = measure(vietnamese);
  const desiredGap = 12;
  const shift = Math.max(0, (first.height / 2 + second.height / 2 + desiredGap
    - (second.center - first.center)) / 2);

  chinese.style.setProperty("--portrait-title-scale", first.scale);
  vietnamese.style.setProperty("--portrait-title-scale", second.scale);
  chinese.style.setProperty("--portrait-title-shift", `-${shift}px`);
  vietnamese.style.setProperty("--portrait-title-shift", `${shift}px`);
}

const portraitTitleObserver = new ResizeObserver(fitPortraitTitles);
portraitTitleObserver.observe(polaroidFrame);
for (const title of portraitTitles) portraitTitleObserver.observe(title);
fitPortraitTitles();

const scrollPageObserver = new ResizeObserver(measureScrollPages);
for (const { viewport, content } of scrollPages) {
  scrollPageObserver.observe(viewport);
  scrollPageObserver.observe(content);
}
configurePortrait();
measureScrollPages();
scrollMotion.addEventListener("change", configurePortrait);
window.addEventListener("scroll", queuePortrait, { passive: true });
window.addEventListener("resize", queuePortrait);
