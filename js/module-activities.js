(function () {
  "use strict";

  document.querySelectorAll("[data-module-activity]").forEach(function (form) {
    var feedback = form.querySelector(".feedback[data-feedback]");
    var fieldset = form.querySelector("fieldset");
    var feedbackId = form.dataset.moduleActivity + "-feedback";

    feedback.id = feedbackId;
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    feedback.setAttribute("aria-atomic", "true");
    fieldset.setAttribute("aria-describedby", feedbackId);

    function appendFeedbackLine(className, label, text) {
      var line = document.createElement("span");
      line.className = className;
      if (label) {
        var strong = document.createElement("strong");
        strong.textContent = label + " ";
        line.appendChild(strong);
      }
      line.appendChild(document.createTextNode(text));
      feedback.appendChild(line);
    }

    function findCorrectOption() {
      return Array.from(form.querySelectorAll('input[type="radio"]')).find(function (option) {
        return option.value === form.dataset.correct;
      });
    }

    function showAnswerFeedback(selected, isCorrect) {
      var correctOption = findCorrectOption();
      var selectedText = selected.closest(".option").textContent.trim();
      var correctText = correctOption.closest(".option").textContent.trim();
      var justification = form.dataset.correctMessage.replace(/^Correcto\.\s*/i, "");

      feedback.className = "feedback";
      feedback.replaceChildren();
      fieldset.setAttribute("aria-invalid", String(!isCorrect));

      var title = document.createElement("strong");
      title.className = "feedback-title";
      var icon = document.createElement("span");
      icon.className = "feedback-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = isCorrect ? "✓" : "!";
      title.append(icon, document.createTextNode(isCorrect ? "¡Respuesta correcta!" : "Respuesta incorrecta"));
      feedback.appendChild(title);

      if (isCorrect) {
        appendFeedbackLine("feedback-detail", "Tu elección:", selectedText + ".");
        appendFeedbackLine("feedback-detail", "Justificación:", justification);
      } else {
        appendFeedbackLine("feedback-detail", "Qué ocurrió:", selected.dataset.feedback || "La opción elegida no reduce el riesgo principal.");
        appendFeedbackLine(
          "feedback-recommendation",
          "Recomendación:",
          form.dataset.recommendation || "Vuelve a identificar qué información o acción produce el mayor riesgo antes de intentarlo nuevamente."
        );
        appendFeedbackLine("feedback-detail", "Respuesta correcta:", correctText + ". " + justification);
      }

      // Reinicia la animación cuando el estudiante vuelve a comprobar.
      void feedback.offsetWidth;
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct feedback-celebration" : "is-incorrect feedback-error");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var selected = form.querySelector("input:checked");

      if (!selected) {
        fieldset.setAttribute("aria-invalid", "true");
        feedback.textContent = "Selecciona una respuesta antes de comprobar.";
        feedback.className = "feedback is-visible is-notice";
        return;
      }

      var isCorrect = selected.value === form.dataset.correct;
      showAnswerFeedback(selected, isCorrect);

      if (isCorrect && window.CiberProgress) {
        window.CiberProgress.completeActivity(form.dataset.moduleActivity);
      }
    });
  });
})();
