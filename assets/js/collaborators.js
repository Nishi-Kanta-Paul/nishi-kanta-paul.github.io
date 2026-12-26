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
  var interacting = false;
  var interactionTimer;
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
      // Decreasing scrollLeft moves the visible logos from left to right.
      position -= Math.min(time - lastTime, 64) * speed / 1000;
      if (cycleWidth > 0) position = (position + cycleWidth) % cycleWidth;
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
    var keyboardFocus = track.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    if (playing && visible && !interacting && !keyboardFocus && !document.hidden) {
      normalize();
      position = track.scrollLeft;
      frame = window.requestAnimationFrame(animate);
    }
  }

  // Manual gestures pause briefly, then the visitor's chosen play state resumes.
  function suspendInteraction() {
    window.clearTimeout(interactionTimer);
    interacting = true;
    refresh();
  }

  function resumeInteraction() {
    window.clearTimeout(interactionTimer);
    interactionTimer = window.setTimeout(function () {
      interacting = false;
      refresh();
    }, 900);
  }

  function move(direction) {
    suspendInteraction();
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
    resumeInteraction();
  }

  document.getElementById("collaborators-prev").addEventListener("click", function () { move(-1); });
  document.getElementById("collaborators-next").addEventListener("click", function () { move(1); });
  toggle.addEventListener("click", function () {
    playing = !playing;
    interacting = false;
    window.clearTimeout(interactionTimer);
    refresh();
  });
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
  track.addEventListener("pointerdown", suspendInteraction, { passive: true });
  window.addEventListener("pointerup", function () { if (interacting) resumeInteraction(); }, { passive: true });
  window.addEventListener("pointercancel", function () { if (interacting) resumeInteraction(); }, { passive: true });
  track.addEventListener("wheel", function (event) {
    if (event.deltaX || event.shiftKey) {
      suspendInteraction();
      resumeInteraction();
    }
  }, { passive: true });
  track.addEventListener("focusin", refresh);
  track.addEventListener("focusout", function () { window.setTimeout(refresh, 0); });
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", function () { if (motion.matches) playing = false; refresh(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      refresh();
    }, { threshold: 0 }).observe(section);
  }
  if ("ResizeObserver" in window) {
    new ResizeObserver(measure).observe(track);
  } else {
    window.addEventListener("resize", measure);
  }
  measure();
  refresh();
})();
