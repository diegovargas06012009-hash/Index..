(function () {
  "use strict";

  var search = document.querySelector("[data-term-search]");
  var category = document.querySelector("[data-term-category]");
  var cards = Array.from(document.querySelectorAll("[data-term]"));
  var count = document.querySelector("[data-term-count]");
  var emptyState = document.querySelector("[data-empty-terms]");

  if (!search || !category) {
    return;
  }

  function normalize(value) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function filterTerms() {
    var query = normalize(search.value.trim());
    var selectedCategory = category.value;
    var visible = 0;

    cards.forEach(function (card) {
      var matchesText = normalize(card.textContent).indexOf(query) !== -1;
      var matchesCategory = selectedCategory === "all" || card.dataset.category === selectedCategory;
      card.hidden = !(matchesText && matchesCategory);
      if (!card.hidden) {
        visible += 1;
      }
    });

    count.textContent = visible + (visible === 1 ? " término" : " términos");
    emptyState.hidden = visible !== 0;
  }

  search.addEventListener("input", filterTerms);
  category.addEventListener("change", filterTerms);
  filterTerms();
})();
