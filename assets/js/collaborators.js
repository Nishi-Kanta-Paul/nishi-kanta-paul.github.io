(function () {
  "use strict";

  var section = document.getElementById("collaborators");
  if (!section) return;
  var track = document.getElementById("collaborators-track");
  var controls = section.querySelector(".collaborators-controls");
  var toggle = document.getElementById("collaborators-play");
  var status = document.getElementById("collaborators-status");
  var cards = Array.from(track.children);
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var playing = !motion.matches;
  var visible = !("IntersectionObserver" in window);
  var hovering = false;
  var frame;
  var lastTime;
  var position = 0;
  var cycleWidth = 0;
  var settleTimer;
  var speed = 28; // Pixels per second, independent of the display refresh rate.

  // A visual copy lets the final institution flow directly into the first.
  // Keep the accessible list and keyboard tab order limited to the originals.
  cards.forEach(function (card) {
    var copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("data-loop-copy", "");
    copy.querySelectorAll("a").forEach(function (link) { link.tabIndex = -1; });
    copy.querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
    track.appendChild(copy);
  });
  track.setAttribute("data-loop", "");
  controls.hidden = false;

  function measure() {
    cycleWidth = track.children[cards.length].offsetLeft - cards[0].offsetLeft;
    normalize();
    position = track.scrollLeft;
  }

  function normalize() {
    if (cycleWidth > 0 && track.scrollLeft >= cycleWidth) {
      track.scrollLeft -= cycleWidth;
    }
  }

  function stopAnimation() {
    window.cancelAnimationFrame(frame);
    frame = null;
    lastTime = null;
  }

  function animate(time) {
    if (lastTime !== null) {
      // Cap elapsed time so a suspended tab cannot produce a visible jump.
      position += Math.min(time - lastTime, 64) * speed / 1000;
      if (cycleWidth > 0) position %= cycleWidth;
      track.scrollLeft = position;
    }
    lastTime = time;
    frame = window.requestAnimationFrame(animate);
  }

  function refresh() {
    stopAnimation();
    toggle.setAttribute("aria-label", playing ? "Pause automatic scrolling" : "Start automatic scrolling");
    toggle.querySelector("[data-pause]").toggleAttribute("hidden", !playing);
    toggle.querySelector("[data-play]").toggleAttribute("hidden", playing);
    if (playing && visible && !hovering && !section.contains(document.activeElement) && !document.hidden) {
      normalize();
      position = track.scrollLeft;
      frame = window.requestAnimationFrame(animate);
    }
  }

  function takeControl() { playing = false; refresh(); }

  function move(direction) {
    takeControl();
    normalize();
    var step = cards[1].offsetLeft - cards[0].offsetLeft;
    var target = track.scrollLeft + direction * step;
    if (target < 0) {
      // The same visible cards occur one full cycle later, so reposition first.
      track.scrollLeft += cycleWidth;
      target += cycleWidth;
    }
    track.scrollTo({ left: target, behavior: motion.matches ? "instant" : "smooth" });
    var index = Math.round(target / step) % cards.length;
    status.textContent = "Showing " + cards[index].querySelector(".collaborator-name").textContent.trim();
  }

  document.getElementById("collaborators-prev").addEventListener("click", function () { move(-1); });
  document.getElementById("collaborators-next").addEventListener("click", function () { move(1); });
  toggle.addEventListener("click", function () { playing = !playing; refresh(); });
  track.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  track.addEventListener("scroll", function () {
    window.clearTimeout(settleTimer);
    if (frame === null) {
      settleTimer = window.setTimeout(normalize, 120);
    }
  }, { passive: true });
  track.addEventListener("pointerdown", takeControl, { passive: true });
  track.addEventListener("wheel", function (event) {
    if (event.deltaX || event.shiftKey) takeControl();
  }, { passive: true });
  track.addEventListener("focusin", takeControl);
  section.addEventListener("mouseenter", function () { hovering = true; refresh(); });
  section.addEventListener("mouseleave", function () { hovering = false; refresh(); });
  section.addEventListener("focusin", refresh);
  section.addEventListener("focusout", function () { window.setTimeout(refresh, 0); });
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", function () { if (motion.matches) playing = false; refresh(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      refresh();
    }, { threshold: .25 }).observe(section);
  }
  if ("ResizeObserver" in window) {
    new ResizeObserver(measure).observe(track);
  } else {
    window.addEventListener("resize", measure);
  }
  measure();
  refresh();
})();
