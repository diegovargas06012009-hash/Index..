(function () {
  "use strict";

  var game = document.querySelector("[data-runner-game]");
  if (!game) {
    return;
  }

  var section = game.closest("[data-game-section]") || document;
  var rounds = window.CiberGamesData && window.CiberGamesData.runner && window.CiberGamesData.runner.rounds;
  var feedback = game.querySelector(".feedback[data-feedback]");
  var animatedPanel = game.querySelector("[data-runner-animated]");
  var turnPanel = game.querySelector("[data-runner-turn]");
  var eventLabel = game.querySelector("[data-runner-event]");
  var statusLabel = game.querySelector("[data-runner-status]");
  var startButton = game.querySelector("[data-runner-start]");
  var pauseButton = game.querySelector("[data-runner-pause]");
  var resetButton = game.querySelector("[data-runner-reset]");
  var motionNote = game.querySelector("[data-runner-motion-note]");
  var canvas = animatedPanel && animatedPanel.querySelector("canvas");
  var roundLabel = section.querySelector("[data-runner-round]");
  var livesLabel = section.querySelector("[data-runner-lives]");
  var scoreLabel = section.querySelector("[data-runner-score]");
  var modeInputs = Array.prototype.slice.call(game.querySelectorAll('input[name="runner-mode"]'));
  var animatedInput = game.querySelector('input[name="runner-mode"][value="animated"]');
  var turnInput = game.querySelector('input[name="runner-mode"][value="turn"]');
  var laneButtons = Array.prototype.slice.call(game.querySelectorAll("[data-runner-lane]"));
  var touchControls = game.querySelector("[data-runner-touch]");
  var moveButtons = Array.prototype.slice.call(game.querySelectorAll("[data-runner-move]"));

  function showLoadError(message) {
    game.querySelectorAll("button, input").forEach(function (control) {
      control.disabled = true;
    });
    if (feedback) {
      feedback.textContent = message;
      feedback.className = "feedback is-visible is-notice";
    }
  }

  function isValidRound(round) {
    var typeCounts = { hazard: 0, shield: 0, empty: 0 };
    if (!Array.isArray(round) || round.length !== 3) {
      return false;
    }

    var isValid = round.every(function (item) {
      if (item === null) {
        typeCounts.empty += 1;
        return true;
      }
      if (!item || (item.type !== "hazard" && item.type !== "shield") || typeof item.label !== "string" || !item.label.trim()) {
        return false;
      }
      typeCounts[item.type] += 1;
      return true;
    });

    return isValid && typeCounts.hazard === 1 && typeCounts.shield === 1 && typeCounts.empty === 1;
  }

  var hasRequiredDom = feedback
    && animatedPanel
    && turnPanel
    && eventLabel
    && statusLabel
    && startButton
    && pauseButton
    && resetButton
    && motionNote
    && canvas
    && roundLabel
    && livesLabel
    && scoreLabel
    && animatedInput
    && turnInput
    && touchControls
    && modeInputs.length === 2
    && laneButtons.length === 3
    && laneButtons.every(function (button, index) {
      return Number(button.dataset.runnerLane) === index;
    })
    && moveButtons.length === 2;

  if (!hasRequiredDom) {
    showLoadError("La misión no pudo iniciar porque faltan controles del juego. Puedes continuar con otra misión.");
    return;
  }

  if (!Array.isArray(rounds) || rounds.length !== 12 || !rounds.every(isValidRound)) {
    showLoadError("La misión no pudo cargar sus doce encuentros. Puedes continuar con otro juego.");
    return;
  }

  var context = null;
  try {
    context = canvas.getContext("2d");
  } catch (error) {
    context = null;
  }

  var supportsAnimation = Boolean(
    context
    && typeof window.requestAnimationFrame === "function"
    && typeof window.cancelAnimationFrame === "function"
  );
  var motionQuery = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  var reducedMotion = Boolean(motionQuery && motionQuery.matches);
  var laneNames = ["izquierdo", "central", "derecho"];
  var state = "idle";
  var currentRound = 0;
  var lastResolvedRound = 0;
  var lives = 3;
  var score = 0;
  var playerLane = 1;
  var encounterElapsed = 0;
  var lastFrameTime = null;
  var animationFrame = 0;
  var feedbackTimer = 0;
  var pendingFeedback = null;
  var lastFeedbackTime = 0;
  var encounterDuration = 2400;

  function selectedMode() {
    if (reducedMotion || !supportsAnimation) {
      return "turn";
    }
    return animatedInput.checked ? "animated" : "turn";
  }

  function commitFeedback(message, feedbackState) {
    feedback.textContent = message;
    feedback.className = "feedback is-visible " + feedbackState;
    lastFeedbackTime = Date.now();
    pendingFeedback = null;
    feedbackTimer = 0;
  }

  function announce(message, feedbackState, immediate) {
    var wait = 550 - (Date.now() - lastFeedbackTime);
    pendingFeedback = { message: message, state: feedbackState };

    if (feedbackTimer) {
      window.clearTimeout(feedbackTimer);
      feedbackTimer = 0;
    }

    if (immediate || wait <= 0) {
      commitFeedback(message, feedbackState);
      return;
    }

    feedbackTimer = window.setTimeout(function () {
      if (pendingFeedback) {
        commitFeedback(pendingFeedback.message, pendingFeedback.state);
      }
    }, wait);
  }

  function clearFeedback() {
    if (feedbackTimer) {
      window.clearTimeout(feedbackTimer);
    }
    feedbackTimer = 0;
    pendingFeedback = null;
    lastFeedbackTime = 0;
    feedback.textContent = "";
    feedback.className = "feedback";
  }

  function stopAnimation() {
    if (animationFrame) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
    lastFrameTime = null;
  }

  function canAnimate() {
    return state === "running"
      && selectedMode() === "animated"
      && !reducedMotion
      && supportsAnimation
      && !document.hidden;
  }

  function updateScoreboard() {
    var displayedRound = 0;
    if (state === "won") {
      displayedRound = rounds.length;
    } else if (state === "lost") {
      displayedRound = lastResolvedRound;
    } else if (state !== "idle") {
      displayedRound = Math.min(currentRound + 1, rounds.length);
    }
    roundLabel.textContent = "Encuentro " + displayedRound + " de " + rounds.length;
    livesLabel.textContent = String(lives);
    scoreLabel.textContent = String(score);
  }

  function updateControls() {
    var mode = selectedMode();
    startButton.disabled = state !== "idle";
    pauseButton.disabled = state !== "running" && state !== "paused";
    pauseButton.textContent = state === "paused" ? "Reanudar" : "Pausar";
    laneButtons.forEach(function (button) {
      button.disabled = state !== "running" || mode !== "turn";
    });
    moveButtons.forEach(function (button) {
      button.disabled = state !== "running" || mode !== "animated";
    });
  }

  function describeItem(item) {
    if (item === null) {
      return "carril libre";
    }
    return (item.type === "hazard" ? "riesgo, " : "protección, ") + item.label;
  }

  function renderTurnEncounter() {
    if (state === "idle") {
      eventLabel.textContent = "Inicia la misión para conocer el primer encuentro.";
      return;
    }
    if (state === "won") {
      eventLabel.textContent = "Superaste los doce encuentros con al menos una vida.";
      return;
    }
    if (state === "lost") {
      eventLabel.textContent = "La misión terminó en el encuentro " + lastResolvedRound + ". Reinicia para intentarlo otra vez.";
      return;
    }

    var round = rounds[currentRound];
    eventLabel.textContent = "Encuentro " + (currentRound + 1) + " de " + rounds.length
      + ". Izquierdo: " + describeItem(round[0])
      + ". Central: " + describeItem(round[1])
      + ". Derecho: " + describeItem(round[2]) + ".";
  }

  function drawWrappedText(text, centerX, startY, maxWidth, lineHeight) {
    var words = text.split(" ");
    var line = "";
    var lines = [];
    words.forEach(function (word) {
      var testLine = line ? line + " " + word : word;
      if (line && context.measureText(testLine).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    });
    if (line) {
      lines.push(line);
    }
    lines.slice(0, 2).forEach(function (textLine, index) {
      context.fillText(textLine, centerX, startY + (index * lineHeight));
    });
  }

  function drawCanvas(progress) {
    if (!context) {
      return;
    }

    var width = canvas.width;
    var height = canvas.height;
    var laneWidth = width / 3;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#10283a";
    context.fillRect(0, 0, width, height);

    for (var lane = 0; lane < 3; lane += 1) {
      context.fillStyle = lane % 2 === 0 ? "#173b50" : "#1d465c";
      context.fillRect(lane * laneWidth, 52, laneWidth, height - 52);
      if (lane > 0) {
        context.strokeStyle = "#7fb5c5";
        context.lineWidth = 3;
        context.setLineDash([12, 12]);
        context.beginPath();
        context.moveTo(lane * laneWidth, 52);
        context.lineTo(lane * laneWidth, height);
        context.stroke();
        context.setLineDash([]);
      }
    }

    context.fillStyle = "#f7fafc";
    context.font = "700 20px Trebuchet MS, sans-serif";
    context.textAlign = "left";
    var canvasHeading = state === "idle"
      ? "CYBER-RUNNER · PREPARADO"
      : state === "won"
        ? "MISIÓN COMPLETADA"
        : state === "lost"
          ? "MISIÓN FINALIZADA"
          : "ENCUENTRO " + (currentRound + 1) + " DE " + rounds.length;
    context.fillText(canvasHeading, 22, 33);

    if (state !== "idle" && state !== "won" && state !== "lost") {
      var round = rounds[currentRound];
      var itemY = 74 + (Math.max(0, Math.min(progress, 1)) * 210);
      round.forEach(function (item, index) {
        var centerX = (index * laneWidth) + (laneWidth / 2);
        var color = item === null ? "#d9e6ec" : item.type === "hazard" ? "#f28b82" : "#77d5bd";
        var heading = item === null ? "RUTA SEGURA" : item.type === "hazard" ? "RIESGO" : "PROTECCIÓN";
        var label = item === null ? "Carril libre" : item.label;
        context.fillStyle = color;
        context.fillRect(centerX - 112, itemY, 224, 64);
        context.fillStyle = "#10283a";
        context.textAlign = "center";
        context.font = "800 14px Segoe UI, sans-serif";
        context.fillText(heading, centerX, itemY + 20);
        context.font = "700 17px Segoe UI, sans-serif";
        drawWrappedText(label, centerX, itemY + 43, 204, 18);
      });
    }

    var playerX = (playerLane * laneWidth) + (laneWidth / 2);
    context.fillStyle = "#f4bd25";
    context.fillRect(playerX - 48, height - 76, 96, 50);
    context.fillStyle = "#10283a";
    context.textAlign = "center";
    context.font = "900 18px Trebuchet MS, sans-serif";
    context.fillText("TÚ", playerX, height - 44);
    context.fillStyle = "#f7fafc";
    context.font = "700 14px Segoe UI, sans-serif";
    context.fillText("IZQUIERDO", laneWidth / 2, height - 8);
    context.fillText("CENTRAL", laneWidth + (laneWidth / 2), height - 8);
    context.fillText("DERECHO", (laneWidth * 2) + (laneWidth / 2), height - 8);
  }

  function renderMode() {
    var mode = selectedMode();
    animatedPanel.hidden = mode !== "animated";
    touchControls.hidden = mode !== "animated";
    turnPanel.hidden = mode !== "turn";
    renderTurnEncounter();
    updateControls();
    updateScoreboard();
    if (mode === "animated") {
      drawCanvas(encounterElapsed / encounterDuration);
    }
  }

  function finishMission(won, encounterMessage) {
    stopAnimation();
    state = won ? "won" : "lost";
    updateScoreboard();
    updateControls();
    renderTurnEncounter();

    if (!won) {
      statusLabel.textContent = "Estado: sin vidas; misión no completada.";
      announce(encounterMessage + " Te quedaste sin vidas. Reinicia la misión para volver a intentarlo.", "is-incorrect", true);
      drawCanvas(1);
      return;
    }

    var wasSaved = false;
    if (window.CiberGames && typeof window.CiberGames.complete === "function") {
      try {
        wasSaved = window.CiberGames.complete("juego-cyber-runner") === true;
      } catch (error) {
        wasSaved = false;
      }
    }
    var completionWording = wasSaved
      ? "La finalización quedó guardada en este navegador."
      : "La misión quedó completada en esta sesión; no fue posible guardar el avance.";
    statusLabel.textContent = "Estado: misión completada; sobreviviste los doce encuentros.";
    announce(encounterMessage + " Sobreviviste los doce encuentros. " + completionWording, "is-correct feedback-celebration", true);
    drawCanvas(1);
  }

  function resolveLane(lane) {
    if (state !== "running" || lane < 0 || lane > 2) {
      return;
    }

    playerLane = lane;
    var encounterNumber = currentRound + 1;
    var item = rounds[currentRound][lane];
    var message;
    if (item && item.type === "hazard") {
      lives -= 1;
      message = "Encuentro " + encounterNumber + ": chocaste con “" + item.label + "” y perdiste una vida.";
    } else if (item && item.type === "shield") {
      score += 20;
      message = "Encuentro " + encounterNumber + ": recogiste “" + item.label + "” y ganaste 20 puntos.";
    } else {
      score += 10;
      message = "Encuentro " + encounterNumber + ": elegiste un carril libre y ganaste 10 puntos seguros.";
    }

    currentRound += 1;
    lastResolvedRound = encounterNumber;
    encounterElapsed = 0;
    lastFrameTime = null;
    updateScoreboard();

    if (lives <= 0) {
      finishMission(false, message);
      return;
    }
    if (currentRound >= rounds.length) {
      finishMission(true, message);
      return;
    }

    statusLabel.textContent = "Estado: " + message + " Próximo encuentro preparado.";
    announce(message, item && item.type === "hazard" ? "is-incorrect" : "is-correct", false);
    renderTurnEncounter();
    drawCanvas(0);
  }

  function animationStep(timestamp) {
    animationFrame = 0;
    if (!canAnimate()) {
      return;
    }
    if (lastFrameTime === null) {
      lastFrameTime = timestamp;
    } else {
      encounterElapsed += Math.min(timestamp - lastFrameTime, 100);
      lastFrameTime = timestamp;
    }

    var progress = encounterElapsed / encounterDuration;
    drawCanvas(progress);
    if (progress >= 1) {
      resolveLane(playerLane);
    }
    scheduleAnimation();
  }

  function scheduleAnimation() {
    if (canAnimate() && !animationFrame) {
      animationFrame = window.requestAnimationFrame(animationStep);
    }
  }

  function setModeAvailability() {
    var mustUseTurns = reducedMotion || !supportsAnimation;
    animatedInput.disabled = mustUseTurns;
    motionNote.hidden = !mustUseTurns;
    if (reducedMotion) {
      motionNote.textContent = "Tu sistema prefiere movimiento reducido; se utilizará el modo por turnos.";
    } else if (!supportsAnimation) {
      motionNote.textContent = "El modo animado no está disponible; se utilizará el modo por turnos.";
    }
    if (mustUseTurns) {
      animatedInput.checked = false;
      turnInput.checked = true;
    }
  }

  function startMission() {
    if (state !== "idle") {
      return;
    }
    setModeAvailability();
    state = "running";
    currentRound = 0;
    lastResolvedRound = 0;
    encounterElapsed = 0;
    lastFrameTime = null;
    statusLabel.textContent = selectedMode() === "animated"
      ? "Estado: misión en curso; usa flecha izquierda, flecha derecha, A o D para cambiar de carril."
      : "Estado: misión en curso; elige un carril para resolver el encuentro.";
    announce("Misión iniciada. Encuentro 1 de " + rounds.length + ".", "is-notice", true);
    renderMode();
    if (selectedMode() === "animated") {
      canvas.focus();
      scheduleAnimation();
    } else {
      laneButtons[0].focus();
    }
  }

  function pauseMission(message) {
    if (state !== "running") {
      return;
    }
    state = "paused";
    stopAnimation();
    statusLabel.textContent = "Estado: misión pausada.";
    announce(message || "Misión pausada. Pulsa Reanudar cuando quieras continuar.", "is-notice", true);
    updateControls();
    drawCanvas(encounterElapsed / encounterDuration);
  }

  function resumeMission() {
    if (state !== "paused") {
      return;
    }
    setModeAvailability();
    state = "running";
    lastFrameTime = null;
    statusLabel.textContent = selectedMode() === "animated"
      ? "Estado: misión reanudada; cambia de carril con izquierda, derecha, A o D."
      : "Estado: misión reanudada; elige un carril.";
    announce("Misión reanudada.", "is-notice", true);
    renderMode();
    if (selectedMode() === "animated") {
      canvas.focus();
      scheduleAnimation();
    }
  }

  function resetMission() {
    stopAnimation();
    state = "idle";
    currentRound = 0;
    lastResolvedRound = 0;
    lives = 3;
    score = 0;
    playerLane = 1;
    encounterElapsed = 0;
    lastFrameTime = null;
    setModeAvailability();
    clearFeedback();
    statusLabel.textContent = "Estado: misión preparada.";
    renderMode();
  }

  function handleModeChange(event) {
    if (!event.target.checked) {
      return;
    }
    if (event.target.value === "animated" && (reducedMotion || !supportsAnimation)) {
      setModeAvailability();
      renderMode();
      announce(reducedMotion
        ? "El movimiento reducido está activo; el modo animado no se ejecutará."
        : "El modo animado no está disponible; utiliza el modo por turnos.", "is-notice", true);
      return;
    }

    stopAnimation();
    encounterElapsed = 0;
    lastFrameTime = null;
    renderMode();
    if (state === "running") {
      statusLabel.textContent = selectedMode() === "animated"
        ? "Estado: modo animado activo; el encuentro actual comenzó de nuevo."
        : "Estado: modo por turnos activo; elige un carril para el encuentro actual.";
      announce(selectedMode() === "animated" ? "Modo animado activado." : "Modo por turnos activado.", "is-notice", true);
      if (selectedMode() === "animated") {
        canvas.focus();
        scheduleAnimation();
      } else {
        laneButtons[0].focus();
      }
    }
  }

  function handleMotionChange(event) {
    reducedMotion = event.matches;
    var wasAnimated = animatedInput.checked;
    if (reducedMotion && wasAnimated) {
      stopAnimation();
      encounterElapsed = 0;
      lastFrameTime = null;
    }
    setModeAvailability();
    renderMode();
    if (reducedMotion && wasAnimated) {
      statusLabel.textContent = state === "running"
        ? "Estado: modo por turnos activo por la preferencia de movimiento reducido."
        : "Estado: modo por turnos preparado por la preferencia de movimiento reducido.";
      announce("Se activó el movimiento reducido. Continúa en el modo por turnos.", "is-notice", true);
      if (state === "running") {
        laneButtons[0].focus();
      }
    }
  }

  function handleRunnerKey(event) {
    if (state !== "running" || selectedMode() !== "animated" || reducedMotion || !game.contains(event.target)) {
      return;
    }
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.target.matches("input, textarea, select, [contenteditable='true']")) {
      return;
    }

    var direction = 0;
    var key = typeof event.key === "string" ? event.key.toLowerCase() : "";
    if (key === "arrowleft" || key === "a") {
      direction = -1;
    } else if (key === "arrowright" || key === "d") {
      direction = 1;
    } else {
      return;
    }

    event.preventDefault();
    moveRunner(direction);
  }

  function moveRunner(direction) {
    if (state !== "running" || selectedMode() !== "animated") {
      return;
    }
    var nextLane = Math.max(0, Math.min(2, playerLane + direction));
    if (nextLane === playerLane) {
      return;
    }
    playerLane = nextLane;
    statusLabel.textContent = "Estado: corredor en el carril " + laneNames[playerLane] + ".";
    announce("Carril " + laneNames[playerLane] + ".", "is-notice", false);
    drawCanvas(encounterElapsed / encounterDuration);
  }

  canvas.tabIndex = 0;
  modeInputs.forEach(function (input) {
    input.addEventListener("change", handleModeChange);
  });
  laneButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      resolveLane(Number(button.dataset.runnerLane));
    });
  });
  moveButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      moveRunner(Number(button.dataset.runnerMove));
    });
  });
  startButton.addEventListener("click", startMission);
  pauseButton.addEventListener("click", function () {
    if (state === "running") {
      pauseMission();
    } else if (state === "paused") {
      resumeMission();
    }
  });
  resetButton.addEventListener("click", function () {
    resetMission();
    startButton.focus();
  });
  document.addEventListener("keydown", handleRunnerKey);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && state === "running") {
      pauseMission("La misión se pausó porque la página quedó oculta. Pulsa Reanudar para continuar.");
    }
  });
  if (motionQuery) {
    if (typeof motionQuery.addEventListener === "function") {
      motionQuery.addEventListener("change", handleMotionChange);
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(handleMotionChange);
    }
  }

  resetMission();
})();
