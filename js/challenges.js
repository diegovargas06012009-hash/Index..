(function () {
  "use strict";

  document.querySelectorAll("[data-classification]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var options = Array.from(form.querySelectorAll('input[type="checkbox"]'));
      var feedback = form.querySelector(".feedback[data-feedback]");
      var fieldset = form.querySelector("fieldset");
      var isCorrect = options.every(function (option) {
        return option.checked === (option.dataset.safe === "true");
      });

      feedback.className = "feedback";
      feedback.replaceChildren();
      fieldset.setAttribute("aria-invalid", String(!isCorrect));

      options.forEach(function (option) {
        var label = option.closest(".option");
        var previousBadge = label.querySelector(".option-result");
        label.classList.remove("is-answer-correct", "is-answer-wrong", "is-answer-missed");
        if (previousBadge) {
          previousBadge.remove();
        }

        var isSafe = option.dataset.safe === "true";
        if (isSafe || option.checked) {
          var badge = document.createElement("span");
          badge.className = "option-result";
          if (isSafe && option.checked) {
            label.classList.add("is-answer-correct");
            badge.textContent = "Selección segura";
          } else if (isSafe) {
            label.classList.add("is-answer-missed");
            badge.textContent = "Faltó seleccionar";
          } else {
            label.classList.add("is-answer-wrong");
            badge.textContent = "Conducta insegura";
          }
          label.appendChild(badge);
        }
      });

      var title = document.createElement("strong");
      title.className = "feedback-title";
      var icon = document.createElement("span");
      icon.className = "feedback-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = isCorrect ? "✓" : "!";
      title.append(icon, document.createTextNode(isCorrect ? "¡Clasificación correcta!" : "Clasificación incorrecta"));
      feedback.appendChild(title);

      var introduction = document.createElement("p");
      introduction.textContent = isCorrect
        ? "Seleccionaste las tres conductas que ayudan a reducir el riesgo."
        : "Revisa cuáles acciones protegen la información y cuáles aumentan el riesgo.";
      feedback.appendChild(introduction);

      if (!isCorrect) {
        var recommendation = document.createElement("p");
        recommendation.className = "feedback-recommendation";
        var recommendationTitle = document.createElement("strong");
        recommendationTitle.textContent = "Recomendación: ";
        recommendation.append(
          recommendationTitle,
          document.createTextNode("Selecciona acciones que verifican, limitan el acceso a datos o buscan apoyo. No selecciones acciones que entregan secretos o repiten una vulnerabilidad.")
        );
        feedback.appendChild(recommendation);
      }

      var safeHeading = document.createElement("strong");
      safeHeading.className = "feedback-section-title";
      safeHeading.textContent = "Opciones correctas y justificación:";
      feedback.appendChild(safeHeading);

      var safeList = document.createElement("ul");
      safeList.className = "feedback-answer-list";
      options.filter(function (option) {
        return option.dataset.safe === "true";
      }).forEach(function (option) {
        var item = document.createElement("li");
        var itemTitle = document.createElement("strong");
        itemTitle.textContent = option.closest(".option").querySelector("span").textContent.trim() + ": ";
        item.append(itemTitle, document.createTextNode(option.dataset.justification));
        safeList.appendChild(item);
      });
      feedback.appendChild(safeList);

      if (!isCorrect) {
        var unsafeHeading = document.createElement("strong");
        unsafeHeading.className = "feedback-section-title";
        unsafeHeading.textContent = "Conductas que debes evitar:";
        feedback.appendChild(unsafeHeading);

        var unsafeList = document.createElement("ul");
        unsafeList.className = "feedback-answer-list";
        options.filter(function (option) {
          return option.dataset.safe === "false";
        }).forEach(function (option) {
          var item = document.createElement("li");
          var itemTitle = document.createElement("strong");
          itemTitle.textContent = option.closest(".option").querySelector("span").textContent.trim() + ": ";
          item.append(itemTitle, document.createTextNode(option.dataset.justification));
          unsafeList.appendChild(item);
        });
        feedback.appendChild(unsafeList);
      }

      void feedback.offsetWidth;
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct feedback-celebration" : "is-incorrect feedback-error");

      if (isCorrect && window.CiberProgress) {
        window.CiberProgress.completeActivity(form.dataset.classification);
      }
    });
  });

  document.querySelectorAll("[data-order-challenge]").forEach(function (challenge) {
    var list = challenge.querySelector("[data-order-list]");
    var feedback = challenge.querySelector(".feedback[data-feedback]");
    var moveStatus = challenge.querySelector("[data-order-status]");

    function updatePositions() {
      var items = Array.from(list.children);
      items.forEach(function (item, index) {
        var itemLabel = item.children[1].textContent.trim();
        var upButton = item.querySelector('[data-move="up"]');
        var downButton = item.querySelector('[data-move="down"]');
        item.querySelector("[data-position]").textContent = index + 1;
        upButton.disabled = index === 0;
        downButton.disabled = index === items.length - 1;
        upButton.setAttribute("aria-label", "Subir " + itemLabel + ", posición " + (index + 1) + " de " + items.length);
        downButton.setAttribute("aria-label", "Bajar " + itemLabel + ", posición " + (index + 1) + " de " + items.length);
      });
    }

    function capturePositions() {
      var positions = new Map();
      Array.from(list.children).forEach(function (item) {
        positions.set(item, item.getBoundingClientRect().top);
      });
      return positions;
    }

    function animateMovement(previousPositions, movedItem) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      Array.from(list.children).forEach(function (item) {
        var previousTop = previousPositions.get(item);
        var currentTop = item.getBoundingClientRect().top;
        var distance = previousTop - currentTop;
        if (distance && typeof item.animate === "function") {
          item.animate(
            [
              { transform: "translateY(" + distance + "px)" },
              { transform: "translateY(0)" }
            ],
            { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      });

      if (typeof movedItem.animate === "function") {
        movedItem.animate(
          [
            { boxShadow: "0 0 0 0 rgba(15, 118, 110, 0)", borderColor: "#0f766e" },
            { boxShadow: "0 0 0 5px rgba(15, 118, 110, 0.2)", borderColor: "#0f766e", offset: 0.45 },
            { boxShadow: "0 0 0 0 rgba(15, 118, 110, 0)", borderColor: "#cbd5e1" }
          ],
          { duration: 620, easing: "ease-out" }
        );
      }
    }

    list.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-move]");
      if (!button) {
        return;
      }

      var item = button.closest("li");
      var itemLabel = item.children[1].textContent.trim();
      var moved = false;
      var previousPositions = capturePositions();
      if (button.dataset.move === "up" && item.previousElementSibling) {
        list.insertBefore(item, item.previousElementSibling);
        moved = true;
      }
      if (button.dataset.move === "down" && item.nextElementSibling) {
        list.insertBefore(item.nextElementSibling, item);
        moved = true;
      }
      updatePositions();
      if (moved) {
        animateMovement(previousPositions, item);
      }
      if (moved && moveStatus) {
        var newPosition = Array.from(list.children).indexOf(item) + 1;
        moveStatus.textContent = itemLabel + " está ahora en la posición " + newPosition + " de " + list.children.length + ".";
      }
      if (button.disabled) {
        item.querySelector('[data-move="' + (button.dataset.move === "up" ? "down" : "up") + '"]').focus();
      } else {
        button.focus();
      }
    });

    challenge.querySelector("[data-check-order]").addEventListener("click", function () {
      var currentOrder = Array.from(list.children).map(function (item) {
        return item.dataset.step;
      }).join(",");
      var isCorrect = currentOrder === challenge.dataset.correctOrder;

      feedback.textContent = isCorrect
        ? "Secuencia correcta. Detenerse antes de actuar permite analizar y reducir el riesgo."
        : "La secuencia aún no es lógica. Primero detente y analiza; después verifica, reporta y protege.";
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct" : "is-incorrect");

      if (isCorrect && window.CiberProgress) {
        window.CiberProgress.completeActivity(challenge.dataset.orderChallenge);
      }
    });

    updatePositions();
  });
})();
