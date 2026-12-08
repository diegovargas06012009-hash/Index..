(function () {
  "use strict";

  var game = document.querySelector("[data-firewall-game]");
  if (!game) {
    return;
  }

  var section = game.closest("[data-game-section]") || game.parentElement;
  var data = window.CiberGamesData && window.CiberGamesData.firewall;
  var tutorialForm = game.querySelector("[data-firewall-tutorial]");
  var mission = game.querySelector("[data-firewall-mission]");
  var tutorialQuestion = tutorialForm && tutorialForm.querySelector("[data-firewall-question]");
  var tutorialOptions = tutorialForm && tutorialForm.querySelector("[data-firewall-options]");
  var tutorialFeedback = tutorialForm && tutorialForm.querySelector(".feedback[data-feedback]");
  var tutorialSubmit = tutorialForm && tutorialForm.querySelector('button[type="submit"]');
  var tutorialFieldset = tutorialForm && tutorialForm.querySelector("fieldset");
  var defensesContainer = mission && mission.querySelector("[data-firewall-defenses]");
  var slotsContainer = mission && mission.querySelector("[data-firewall-slots]");
  var threatsContainer = mission && mission.querySelector("[data-firewall-threats]");
  var statusLabel = mission && mission.querySelector("[data-firewall-status]");
  var resolveButton = mission && mission.querySelector("[data-firewall-resolve]");
  var resetButton = mission && mission.querySelector("[data-firewall-reset]");
  var missionFeedback = mission && mission.querySelector(".feedback[data-feedback]");
  var waveLabel = section && section.querySelector("[data-firewall-wave]");
  var healthLabel = section && section.querySelector("[data-firewall-health]");
  var scoreLabel = section && section.querySelector("[data-firewall-score]");
  var canvasFrame = mission && mission.querySelector("[data-firewall-canvas-frame]");
  var canvas = canvasFrame && canvasFrame.querySelector("canvas");
  var context = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var animatedMode = mission && mission.querySelector('input[name="firewall-mode"][value="animated"]');
  var turnMode = mission && mission.querySelector('input[name="firewall-mode"][value="turn"]');
  var motionNote = mission && mission.querySelector("[data-firewall-motion-note]");
  var motionQuery = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  var tutorialIndex = 0;
  var tutorialReadyForNext = false;
  var selectedDefenseId = null;
  var placements = [];
  var currentWave = 0;
  var health = 6;
  var score = 0;
  var awaitingNextWave = false;
  var resolving = false;
  var gameEnded = false;
  var animationFrame = null;
  var animationWave = -1;

  function isText(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function isValidData(candidate) {
    if (!candidate || !Array.isArray(candidate.tutorial) || !candidate.tutorial.length
        || !Array.isArray(candidate.defenses) || !candidate.defenses.length
        || !Array.isArray(candidate.channels) || candidate.channels.length !== 3
        || !Array.isArray(candidate.waves) || candidate.waves.length !== 3) {
      return false;
    }

    var defenseIds = [];
    var defensesAreValid = candidate.defenses.every(function (defense) {
      if (!defense || !isText(defense.id) || !isText(defense.name)
          || !isText(defense.short) || !isText(defense.description)
          || defenseIds.indexOf(defense.id) !== -1) {
        return false;
      }
      defenseIds.push(defense.id);
      return true;
    });

    var tutorialIsValid = candidate.tutorial.every(function (item) {
      return item && isText(item.question) && isText(item.explanation)
        && Array.isArray(item.options) && item.options.length >= 2
        && item.options.every(isText) && Number.isInteger(item.answer)
        && item.answer >= 0 && item.answer < item.options.length;
    });

    var channelsAreValid = candidate.channels.every(isText);
    var wavesAreValid = candidate.waves.every(function (wave) {
      return Array.isArray(wave) && wave.length === candidate.channels.length
        && wave.every(function (threat) {
          return threat && isText(threat.name) && isText(threat.explanation)
            && defenseIds.indexOf(threat.defense) !== -1;
        });
    });

    return defensesAreValid && tutorialIsValid && channelsAreValid && wavesAreValid;
  }

  function clearFeedback(feedback) {
    if (!feedback) {
      return;
    }
    feedback.replaceChildren();
    feedback.className = "feedback";
  }

  function setFeedback(feedback, title, message, state) {
    if (!feedback) {
      return;
    }
    var heading = document.createElement("strong");
    var detail = document.createElement("p");
    heading.className = "feedback-title";
    heading.textContent = title;
    detail.className = "feedback-detail";
    detail.textContent = message;
    feedback.replaceChildren(heading, detail);
    feedback.className = "feedback is-visible " + state;
  }

  function failGracefully(message) {
    game.querySelectorAll("button, input").forEach(function (control) {
      control.disabled = true;
    });
    if (statusLabel) {
      statusLabel.textContent = "Estado: la misión no está disponible.";
    }
    setFeedback(tutorialFeedback || missionFeedback, "No se pudo iniciar", message, "is-notice");
  }

  var requiredElements = [
    section,
    tutorialForm,
    mission,
    tutorialQuestion,
    tutorialOptions,
    tutorialFeedback,
    tutorialSubmit,
    tutorialFieldset,
    defensesContainer,
    slotsContainer,
    threatsContainer,
    statusLabel,
    resolveButton,
    resetButton,
    missionFeedback,
    waveLabel,
    healthLabel,
    scoreLabel
  ];

  if (requiredElements.some(function (element) { return !element; })) {
    failGracefully("Faltan controles necesarios en la página. Puedes continuar con otro juego.");
    return;
  }

  if (!isValidData(data)) {
    failGracefully("Los datos del tutorial o de las oleadas no son válidos. Puedes continuar con otro juego.");
    return;
  }

  tutorialFeedback.id = tutorialFeedback.id || "firewall-tutorial-feedback";
  missionFeedback.id = missionFeedback.id || "firewall-mission-feedback";
  tutorialFieldset.setAttribute("aria-describedby", tutorialFeedback.id);
  resolveButton.setAttribute("aria-describedby", missionFeedback.id);

  function getDefense(defenseId) {
    return data.defenses.find(function (defense) {
      return defense.id === defenseId;
    }) || null;
  }

  function prefersReducedMotion() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function isAnimatedMode() {
    return Boolean(animatedMode && animatedMode.checked && !prefersReducedMotion());
  }

  function cancelAnimation() {
    if (animationFrame !== null) {
      if (typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(animationFrame);
      }
      animationFrame = null;
    }
    animationWave = -1;
  }

  function updateCanvasDescription() {
    if (!canvas) {
      return;
    }
    var placementText = data.channels.map(function (channel, index) {
      var defense = getDefense(placements[index]);
      return channel + ": " + (defense ? defense.name : "sin defensa");
    }).join("; ");
    var threatText = currentWave < data.waves.length
      ? data.waves[currentWave].map(function (threat, index) {
        return data.channels[index] + ": " + threat.name;
      }).join("; ")
      : "sin amenazas pendientes";
    canvas.setAttribute("aria-label", "Canales del servidor. Defensas: " + placementText
      + ". Próxima oleada: " + threatText + ".");
  }

  function drawCanvas(waveIndex, progress, outcomes) {
    if (!context || !canvas) {
      return;
    }

    var width = canvas.width;
    var height = canvas.height;
    var laneGap = height / data.channels.length;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#f4fbfa";
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#123c3a";
    context.font = "700 18px Segoe UI, sans-serif";
    context.fillText("AMENAZAS", 24, 28);
    context.fillText("DEFENSAS", 600, 28);
    context.fillText("SERVIDOR", 815, 28);

    context.fillStyle = "#123c3a";
    context.fillRect(820, 55, 112, height - 86);
    context.fillStyle = "#ffffff";
    context.font = "700 16px Segoe UI, sans-serif";
    context.fillText("ESCUELA", 838, height / 2);

    data.channels.forEach(function (channel, index) {
      var centerY = laneGap * index + laneGap / 2 + 14;
      var defense = getDefense(placements[index]);
      var threat = waveIndex >= 0 && data.waves[waveIndex]
        ? data.waves[waveIndex][index]
        : null;
      var outcome = outcomes && outcomes[index];
      var targetX = outcome && !outcome.blocked ? 638 : 410;
      var threatX = 26 + (targetX - 26) * progress;

      context.strokeStyle = "#9bc9c4";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(26, centerY);
      context.lineTo(820, centerY);
      context.stroke();

      context.fillStyle = "#ffffff";
      context.strokeStyle = defense ? "#0f766e" : "#8aa4a1";
      context.lineWidth = 3;
      context.fillRect(590, centerY - 32, 145, 64);
      context.strokeRect(590, centerY - 32, 145, 64);
      context.fillStyle = "#123c3a";
      context.font = "700 14px Segoe UI, sans-serif";
      context.fillText(channel, 600, centerY - 8, 125);
      context.font = "13px Segoe UI, sans-serif";
      context.fillText(defense ? defense.short : "SIN DEFENSA", 600, centerY + 15, 125);

      if (threat) {
        context.fillStyle = outcome && outcome.blocked ? "#0f766e" : "#b42318";
        context.fillRect(threatX, centerY - 26, 170, 52);
        context.fillStyle = "#ffffff";
        context.font = "700 13px Segoe UI, sans-serif";
        context.fillText(threat.name, threatX + 10, centerY + 5, 150);
      }
    });
  }

  function drawUpcomingWave() {
    updateCanvasDescription();
    drawCanvas(currentWave < data.waves.length ? currentWave : -1, 0, null);
  }

  function startWaveAnimation(waveIndex, outcomes) {
    cancelAnimation();
    if (!isAnimatedMode() || document.hidden || !context
        || typeof window.requestAnimationFrame !== "function"
        || typeof window.cancelAnimationFrame !== "function") {
      drawUpcomingWave();
      return;
    }

    var duration = 700;
    var startTime = null;
    animationWave = waveIndex;

    function animate(timestamp) {
      if (animationWave !== waveIndex || document.hidden) {
        cancelAnimation();
        return;
      }
      if (startTime === null) {
        startTime = timestamp;
      }
      var progress = Math.min(1, (timestamp - startTime) / duration);
      drawCanvas(waveIndex, progress, outcomes);
      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(animate);
      } else {
        animationFrame = null;
        animationWave = -1;
        drawUpcomingWave();
      }
    }

    drawCanvas(waveIndex, 0, outcomes);
    animationFrame = window.requestAnimationFrame(animate);
  }

  function updateMode() {
    var reduced = prefersReducedMotion();
    if (animatedMode) {
      animatedMode.disabled = reduced;
    }
    if (reduced && turnMode) {
      turnMode.checked = true;
    }
    if (motionNote) {
      motionNote.hidden = !reduced;
    }
    if (canvasFrame) {
      canvasFrame.hidden = !isAnimatedMode();
    }
    if (!isAnimatedMode()) {
      cancelAnimation();
      drawUpcomingWave();
    }
  }

  function resetMode() {
    if (prefersReducedMotion()) {
      if (turnMode) {
        turnMode.checked = true;
      }
    } else if (animatedMode) {
      animatedMode.checked = true;
    }
    updateMode();
  }

  function renderTutorialQuestion() {
    var item = data.tutorial[tutorialIndex];
    tutorialReadyForNext = false;
    tutorialQuestion.textContent = item.question;
    tutorialOptions.replaceChildren();
    tutorialSubmit.disabled = false;
    tutorialSubmit.textContent = "Comprobar decisión";
    tutorialFieldset.removeAttribute("aria-invalid");
    clearFeedback(tutorialFeedback);

    item.options.forEach(function (option, index) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      var text = document.createElement("span");
      label.className = "option";
      input.type = "radio";
      input.name = "firewall-tutorial-answer";
      input.value = String(index);
      text.textContent = option;
      label.append(input, text);
      tutorialOptions.appendChild(label);
    });
  }

  function updateDefenseSelection() {
    defensesContainer.querySelectorAll("button").forEach(function (button) {
      var isSelected = button.dataset.firewallDefense === selectedDefenseId;
      button.setAttribute("aria-pressed", String(isSelected));
    });
  }

  function updateSlotButtons() {
    slotsContainer.querySelectorAll("button").forEach(function (button, index) {
      var defense = getDefense(placements[index]);
      button.textContent = data.channels[index] + ": " + (defense ? defense.name : "sin defensa");
      button.setAttribute(
        "aria-label",
        "Canal " + data.channels[index] + ". Defensa actual: "
          + (defense ? defense.name : "ninguna") + ". Activar para colocar la defensa seleccionada."
      );
    });
    updateCanvasDescription();
  }

  function buildDefenseControls() {
    defensesContainer.replaceChildren();
    data.defenses.forEach(function (defense) {
      var button = document.createElement("button");
      var name = document.createElement("strong");
      var description = document.createElement("span");
      button.type = "button";
      button.dataset.firewallDefense = defense.id;
      button.setAttribute("aria-pressed", "false");
      name.textContent = defense.name;
      description.textContent = defense.description;
      button.append(name, description);
      button.addEventListener("click", function () {
        if (gameEnded) {
          return;
        }
        selectedDefenseId = defense.id;
        updateDefenseSelection();
        statusLabel.textContent = "Estado: " + defense.name
          + " seleccionada. Elige el canal donde quieres colocarla.";
      });
      defensesContainer.appendChild(button);
    });

    slotsContainer.replaceChildren();
    data.channels.forEach(function (channel, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.firewallSlot = String(index);
      button.addEventListener("click", function () {
        if (gameEnded) {
          return;
        }
        if (!selectedDefenseId) {
          setFeedback(
            missionFeedback,
            "Falta seleccionar una defensa",
            "Elige primero una defensa y después activa el canal " + channel + ".",
            "is-notice"
          );
          var firstDefense = defensesContainer.querySelector("button");
          if (firstDefense) {
            firstDefense.focus();
          }
          return;
        }
        placements[index] = selectedDefenseId;
        cancelAnimation();
        updateSlotButtons();
        drawUpcomingWave();
        statusLabel.textContent = "Estado: " + getDefense(selectedDefenseId).name
          + " colocada en el canal " + channel + ".";
      });
      slotsContainer.appendChild(button);
    });
    updateSlotButtons();
  }

  function renderThreats() {
    threatsContainer.replaceChildren();
    if (currentWave >= data.waves.length) {
      var emptyItem = document.createElement("li");
      emptyItem.textContent = "No quedan amenazas pendientes.";
      threatsContainer.appendChild(emptyItem);
      return;
    }

    data.waves[currentWave].forEach(function (threat, index) {
      var item = document.createElement("li");
      var channel = document.createElement("strong");
      channel.textContent = data.channels[index] + ": ";
      item.append(channel, document.createTextNode(threat.name));
      threatsContainer.appendChild(item);
    });
  }

  function updateScoreboard() {
    healthLabel.textContent = String(health);
    scoreLabel.textContent = String(score);
    if (gameEnded && health > 0) {
      waveLabel.textContent = "Misión completada";
    } else if (gameEnded) {
      waveLabel.textContent = "Servidor comprometido";
    } else if (mission.hidden) {
      waveLabel.textContent = "Tutorial";
    } else {
      waveLabel.textContent = "Oleada " + (currentWave + 1) + " de " + data.waves.length;
    }
  }

  function setActionControlsDisabled(disabled) {
    defensesContainer.querySelectorAll("button").forEach(function (button) {
      button.disabled = disabled;
    });
    slotsContainer.querySelectorAll("button").forEach(function (button) {
      button.disabled = disabled;
    });
    resolveButton.disabled = disabled;
  }

  function revealMission(lastExplanation) {
    tutorialForm.hidden = true;
    mission.hidden = false;
    updateScoreboard();
    renderThreats();
    updateMode();
    drawUpcomingWave();
    statusLabel.textContent = "Estado: tutorial completado. Elige una defensa para comenzar.";
    setFeedback(
      missionFeedback,
      "Tutorial completado",
      lastExplanation + " Ahora selecciona una defensa y colócala en cada canal.",
      "is-correct"
    );
    var firstDefense = defensesContainer.querySelector("button");
    if (firstDefense) {
      firstDefense.focus();
    }
  }

  function renderWaveResults(waveIndex, outcomes) {
    var heading = document.createElement("strong");
    var list = document.createElement("ul");
    var allBlocked = outcomes.every(function (outcome) { return outcome.blocked; });
    heading.className = "feedback-title";
    heading.textContent = allBlocked ? "Oleada bloqueada" : "Resultado de la oleada";
    list.className = "feedback-answer-list";

    outcomes.forEach(function (outcome, index) {
      var item = document.createElement("li");
      var title = document.createElement("strong");
      var threat = data.waves[waveIndex][index];
      var requiredDefense = getDefense(threat.defense);
      var placedDefense = getDefense(placements[index]);
      if (outcome.blocked) {
        title.textContent = data.channels[index] + ": amenaza bloqueada. ";
        item.append(title, document.createTextNode(threat.explanation));
      } else {
        title.textContent = data.channels[index] + ": impacto recibido. ";
        item.append(
          title,
          document.createTextNode(
            threat.name + " requería " + requiredDefense.name + ". Se había colocado "
              + (placedDefense ? placedDefense.name : "ninguna defensa") + ". "
              + requiredDefense.description
          )
        );
      }
      list.appendChild(item);
    });

    missionFeedback.replaceChildren(heading, list);
    missionFeedback.className = "feedback is-visible " + (allBlocked ? "is-correct" : "is-incorrect");
  }

  function appendCompletionMessage(wasSaved) {
    var message = document.createElement("p");
    message.className = "feedback-recommendation";
    message.textContent = wasSaved
      ? "Misión completada. El avance quedó registrado en este navegador."
      : "Misión completada en esta sesión; el navegador no permitió registrar el avance.";
    missionFeedback.appendChild(message);
    missionFeedback.classList.add("feedback-celebration");
  }

  function appendRestartMessage() {
    var message = document.createElement("p");
    message.className = "feedback-recommendation";
    message.textContent = "La integridad llegó a 0 y la misión no se completó. Pulsa Reiniciar misión para volver al tutorial.";
    missionFeedback.appendChild(message);
  }

  function resolveWave() {
    if (resolving || gameEnded) {
      return;
    }

    if (awaitingNextWave) {
      awaitingNextWave = false;
      resolveButton.textContent = "Resolver oleada";
      statusLabel.textContent = "Estado: oleada preparada. Ajusta las defensas o resuélvela cuando estés listo.";
      var firstDefense = defensesContainer.querySelector("button");
      if (firstDefense) {
        firstDefense.focus();
      }
      return;
    }

    var emptySlot = placements.indexOf(null);
    if (emptySlot !== -1) {
      setFeedback(
        missionFeedback,
        "Faltan defensas",
        "Coloca una defensa en el canal " + data.channels[emptySlot] + " antes de resolver la oleada.",
        "is-notice"
      );
      slotsContainer.querySelectorAll("button")[emptySlot].focus();
      return;
    }

    resolving = true;
    resolveButton.disabled = true;
    cancelAnimation();
    var resolvedWave = currentWave;
    var outcomes = data.waves[resolvedWave].map(function (threat, index) {
      var blocked = placements[index] === threat.defense;
      if (blocked) {
        score += 100;
      } else {
        health = Math.max(0, health - 1);
      }
      return { blocked: blocked };
    });

    currentWave += 1;
    renderWaveResults(resolvedWave, outcomes);
    renderThreats();
    updateScoreboard();
    startWaveAnimation(resolvedWave, outcomes);
    resolving = false;

    if (health === 0) {
      gameEnded = true;
      setActionControlsDisabled(true);
      statusLabel.textContent = "Estado: el servidor perdió toda su integridad. La misión no fue completada.";
      updateScoreboard();
      appendRestartMessage();
      resetButton.focus();
      return;
    }

    if (currentWave === data.waves.length) {
      gameEnded = true;
      setActionControlsDisabled(true);
      statusLabel.textContent = "Estado: las tres oleadas fueron resueltas. Servidor protegido.";
      updateScoreboard();
      var wasSaved = false;
      if (window.CiberGames && typeof window.CiberGames.complete === "function") {
        wasSaved = window.CiberGames.complete("juego-firewall-defender");
      }
      appendCompletionMessage(wasSaved);
      resetButton.focus();
      return;
    }

    awaitingNextWave = true;
    resolveButton.disabled = false;
    resolveButton.textContent = "Preparar oleada " + (currentWave + 1);
    statusLabel.textContent = "Estado: oleada resuelta. Revisa el resultado y ajusta las defensas para la siguiente.";
  }

  function resetGame(shouldFocus) {
    cancelAnimation();
    tutorialIndex = 0;
    tutorialReadyForNext = false;
    selectedDefenseId = null;
    placements = data.channels.map(function () { return null; });
    currentWave = 0;
    health = 6;
    score = 0;
    awaitingNextWave = false;
    resolving = false;
    gameEnded = false;
    tutorialForm.hidden = false;
    mission.hidden = true;
    tutorialForm.reset();
    clearFeedback(tutorialFeedback);
    clearFeedback(missionFeedback);
    setActionControlsDisabled(false);
    resolveButton.textContent = "Resolver oleada";
    statusLabel.textContent = "Estado: elige defensas para los tres canales.";
    updateDefenseSelection();
    updateSlotButtons();
    renderThreats();
    updateScoreboard();
    resetMode();
    renderTutorialQuestion();
    drawUpcomingWave();
    if (shouldFocus) {
      var firstOption = tutorialOptions.querySelector("input");
      if (firstOption) {
        firstOption.focus();
      }
    }
  }

  tutorialForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (tutorialReadyForNext) {
      tutorialIndex += 1;
      renderTutorialQuestion();
      var nextOption = tutorialOptions.querySelector("input");
      if (nextOption) {
        nextOption.focus();
      }
      return;
    }

    var selected = tutorialForm.querySelector('input[name="firewall-tutorial-answer"]:checked');
    if (!selected) {
      tutorialFieldset.setAttribute("aria-invalid", "true");
      setFeedback(
        tutorialFeedback,
        "Falta una respuesta",
        "Selecciona una opción antes de comprobar la decisión.",
        "is-notice"
      );
      var firstOption = tutorialOptions.querySelector("input");
      if (firstOption) {
        firstOption.focus();
      }
      return;
    }

    var item = data.tutorial[tutorialIndex];
    var isCorrect = Number(selected.value) === item.answer;
    tutorialFieldset.setAttribute("aria-invalid", String(!isCorrect));
    if (!isCorrect) {
      setFeedback(
        tutorialFeedback,
        "Decisión incorrecta",
        item.explanation + " Revisa las opciones e inténtalo de nuevo.",
        "is-incorrect"
      );
      return;
    }

    setFeedback(tutorialFeedback, "Decisión correcta", item.explanation, "is-correct");
    if (tutorialIndex === data.tutorial.length - 1) {
      revealMission(item.explanation);
      return;
    }

    tutorialReadyForNext = true;
    tutorialOptions.querySelectorAll("input").forEach(function (input) {
      input.disabled = true;
    });
    tutorialSubmit.textContent = "Siguiente pregunta";
    tutorialSubmit.focus();
  });

  resolveButton.addEventListener("click", resolveWave);
  resetButton.addEventListener("click", function () {
    resetGame(true);
  });

  if (animatedMode) {
    animatedMode.addEventListener("change", updateMode);
  }
  if (turnMode) {
    turnMode.addEventListener("change", updateMode);
  }
  if (motionQuery) {
    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", updateMode);
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(updateMode);
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      cancelAnimation();
    }
  });

  buildDefenseControls();
  resetGame(false);
})();
