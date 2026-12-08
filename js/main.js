(function () {
  "use strict";

  document.body.classList.add("js-enabled");

  var menuButton = document.querySelector("[data-menu-toggle]");
  var navigation = document.querySelector("[data-navigation]");

  if (menuButton && navigation) {
    var menuLabel = menuButton.querySelector(".visually-hidden");
    var siteHeader = menuButton.closest(".site-header");

    function setMenuState(isOpen, returnFocus) {
      navigation.classList.toggle("is-open", isOpen);
      menuButton.setAttribute("aria-expanded", String(isOpen));
      if (menuLabel) {
        menuLabel.textContent = isOpen ? "Cerrar menú" : "Abrir menú";
      }
      if (!isOpen && returnFocus) {
        menuButton.focus();
      }
    }

    menuButton.addEventListener("click", function () {
      setMenuState(!navigation.classList.contains("is-open"), false);
    });

    navigation.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        setMenuState(false, false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navigation.classList.contains("is-open")) {
        setMenuState(false, true);
      }
    });

    document.addEventListener("focusin", function (event) {
      if (navigation.classList.contains("is-open") && siteHeader && !siteHeader.contains(event.target)) {
        setMenuState(false, false);
      }
    });

    document.addEventListener("click", function (event) {
      if (navigation.classList.contains("is-open") && siteHeader && !siteHeader.contains(event.target)) {
        setMenuState(false, false);
      }
    });

    var desktopQuery = window.matchMedia("(min-width: 72rem)");
    desktopQuery.addEventListener("change", function () {
      setMenuState(false, false);
    });
  }

  document.querySelectorAll(".feedback[data-feedback], [data-complete-message], [data-reset-message]").forEach(function (region) {
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "true");
  });

  var currentPage = document.body.dataset.page;
  var currentLink = document.querySelector('[data-nav="' + currentPage + '"]');
  if (currentLink) {
    currentLink.setAttribute("aria-current", "page");
  }

  document.querySelectorAll("[data-current-year]").forEach(function (element) {
    element.textContent = new Date().getFullYear();
  });
})();
