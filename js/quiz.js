(function () {
  "use strict";

  var form = document.querySelector("[data-quiz-form]");
  var result = document.querySelector("[data-quiz-result]");
  var questions = window.CiberQuizQuestions || [];

  if (!form || !result) {
    return;
  }

  function setResult(title, message, percentage) {
    var heading = document.createElement("h2");
    var description = document.createElement("p");
    heading.textContent = title;
    description.textContent = message;

    result.replaceChildren();
    if (typeof percentage === "number") {
      var score = document.createElement("p");
      score.className = "score-number";
      score.textContent = percentage + "%";
      result.appendChild(score);
    }
    result.append(heading, description);
    result.hidden = false;
  }

  function showResult() {
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    result.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    result.focus({ preventScroll: true });
  }

  function isValidQuestion(item) {
    return item
      && typeof item.question === "string"
      && Array.isArray(item.options)
      && item.options.length > 1
      && Number.isInteger(item.answer)
      && item.answer >= 0
      && item.answer < item.options.length
      && typeof item.explanation === "string";
  }

  if (!questions.length || !questions.every(isValidQuestion)) {
    form.querySelectorAll("button").forEach(function (button) {
      button.disabled = true;
    });
    setResult(
      "Evaluación no disponible",
      "No fue posible cargar las preguntas. Puedes continuar repasando los módulos y volver a intentarlo."
    );
    return;
  }

  questions.forEach(function (item, questionIndex) {
    var card = document.createElement("fieldset");
    card.className = "activity quiz-question";
    card.dataset.questionIndex = questionIndex;

    var legend = document.createElement("legend");
    legend.textContent = (questionIndex + 1) + ". " + item.question;
    card.appendChild(legend);

    var options = document.createElement("div");
    options.className = "option-list";

    item.options.forEach(function (optionText, optionIndex) {
      var label = document.createElement("label");
      label.className = "option";

      var input = document.createElement("input");
      input.type = "radio";
      input.name = "question-" + questionIndex;
      input.value = optionIndex;

      var text = document.createElement("span");
      text.textContent = optionText;
      label.append(input, text);
      options.appendChild(label);
    });

    var feedback = document.createElement("p");
    feedback.id = "question-feedback-" + questionIndex;
    feedback.className = "feedback";
    feedback.dataset.questionFeedback = questionIndex;
    card.setAttribute("aria-describedby", feedback.id);
    card.append(options, feedback);
    form.insertBefore(card, form.querySelector("[data-quiz-actions]"));
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var firstUnanswered = null;
    var unansweredCount = 0;
    var score = 0;

    questions.forEach(function (item, index) {
      var questionCard = form.querySelector('[data-question-index="' + index + '"]');
      var selected = form.querySelector('input[name="question-' + index + '"]:checked');
      var feedback = form.querySelector('[data-question-feedback="' + index + '"]');

      if (!selected) {
        unansweredCount += 1;
        questionCard.setAttribute("aria-invalid", "true");
        feedback.textContent = "Esta pregunta aún no tiene respuesta.";
        feedback.className = "feedback is-visible is-notice";
        if (!firstUnanswered) {
          firstUnanswered = questionCard.querySelector("input");
        }
        return;
      }

      questionCard.removeAttribute("aria-invalid");
      var isCorrect = Number(selected.value) === item.answer;
      if (isCorrect) {
        score += 1;
      }
      feedback.textContent = (isCorrect ? "Correcto. " : "Revisa. ") + item.explanation;
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct" : "is-incorrect");
    });

    if (firstUnanswered) {
      setResult(
        "Faltan respuestas",
        "Completa " + unansweredCount + (unansweredCount === 1 ? " pregunta pendiente." : " preguntas pendientes.")
      );
      firstUnanswered.focus();
      firstUnanswered.scrollIntoView({ block: "center" });
      return;
    }

    var percentage = Math.round((score / questions.length) * 100);
    var message = percentage >= 80
      ? "Dominio sólido. Puedes aplicar un procedimiento seguro ante situaciones frecuentes."
      : percentage >= 60
        ? "Buen avance. Revisa las explicaciones de las respuestas incorrectas."
        : "Conviene repasar la ruta de aprendizaje y volver a intentarlo.";

    setResult("Resultado: " + score + " de " + questions.length, message, percentage);
    showResult();

    if (window.CiberProgress) {
      window.CiberProgress.saveQuizScore(percentage);
    }
  });

  form.addEventListener("reset", function () {
    window.setTimeout(function () {
      form.querySelectorAll("[data-question-feedback]").forEach(function (feedback) {
        feedback.className = "feedback";
        feedback.textContent = "";
      });
      form.querySelectorAll("[data-question-index]").forEach(function (questionCard) {
        questionCard.removeAttribute("aria-invalid");
      });
      result.hidden = true;
      result.replaceChildren();
    }, 0);
  });
})();
