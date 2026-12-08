(function () {
  "use strict";

  document.querySelectorAll("[data-situation]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var selected = form.querySelector("input:checked");
      var feedback = form.querySelector(".feedback[data-feedback]");

      if (!selected) {
        feedback.textContent = "Primero analiza el caso y elige una acción.";
        feedback.className = "feedback is-visible is-notice";
        return;
      }

      var isCorrect = selected.dataset.correct === "true";
      feedback.textContent = selected.dataset.feedback;
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct" : "is-incorrect");

      if (isCorrect && window.CiberProgress) {
        window.CiberProgress.completeActivity(form.dataset.situation);
      }
    });
  });
})();
