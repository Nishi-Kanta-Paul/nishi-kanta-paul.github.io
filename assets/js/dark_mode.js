document.addEventListener('DOMContentLoaded', function() {
    const mode_toggle = document.getElementById("light-toggle");
    // The toggle is commented out in the navbar; without this guard the listener threw on every page.
    if (!mode_toggle) return;

    mode_toggle.addEventListener("click", function() {
        toggleTheme(localStorage.getItem("theme"));
    });
});
