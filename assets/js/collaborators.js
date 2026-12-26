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
  var visible = false;
  var hovering = false;
  var timer;

  controls.hidden = false;

  function stopTimer() {
    window.clearInterval(timer);
  }

  function refresh() {
    stopTimer();
    toggle.setAttribute("aria-label", playing ? "Pause automatic scrolling" : "Start automatic scrolling");
    toggle.querySelector("[data-pause]").toggleAttribute("hidden", !playing);
    toggle.querySelector("[data-play]").toggleAttribute("hidden", playing);
    if (playing && visible && !hovering && !section.contains(document.activeElement) && !document.hidden) {
      timer = window.setInterval(function () { move(1, false); }, 4500);
    }
  }

  function move(direction, manual) {
    var max = track.scrollWidth - track.clientWidth;
    var step = cards[1].offsetLeft - cards[0].offsetLeft;
    var target = track.scrollLeft + direction * step;
    if (direction > 0 && track.scrollLeft >= max - 2) target = 0;
    if (direction < 0 && track.scrollLeft <= 2) target = max;
    target = Math.max(0, Math.min(max, target));
    var wrapping = (direction > 0 && target === 0) || (direction < 0 && target === max);
    track.scrollTo({ left: target, behavior: motion.matches || wrapping ? "instant" : "smooth" });
    if (manual) {
      playing = false;
      var index = Math.min(cards.length - 1, Math.round(target / step));
      status.textContent = "Showing " + cards[index].querySelector(".collaborator-name").textContent.trim();
      refresh();
    }
  }

  document.getElementById("collaborators-prev").addEventListener("click", function () { move(-1, true); });
  document.getElementById("collaborators-next").addEventListener("click", function () { move(1, true); });
  toggle.addEventListener("click", function () { playing = !playing; refresh(); });
  track.addEventListener("keydown", function (event) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1, true);
    }
  });
  // Touch, wheel, or keyboard navigation gives the visitor control of the list.
  function takeControl() { playing = false; refresh(); }
  track.addEventListener("pointerdown", takeControl, { passive: true });
  track.addEventListener("wheel", takeControl, { passive: true });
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
  refresh();
})();
