(function () {
  "use strict";

  var gameIds = [
    "juego-detective-phishing",
    "juego-memoria-cibersegura",
    "juego-cyber-runner",
    "juego-firewall-defender",
    "juego-terminal-ctf"
  ];

  function getCompletedActivities() {
    if (!window.CiberProgress || typeof window.CiberProgress.getState !== "function") {
      return [];
    }
    return window.CiberProgress.getState().completedActivities;
  }

  function refreshStatuses() {
    var completed = getCompletedActivities();
    document.querySelectorAll("[data-game-status]").forEach(function (status) {
      var isCompleted = completed.indexOf(status.dataset.gameStatus) !== -1;
      status.textContent = isCompleted ? "Completado" : "Pendiente";
      status.classList.toggle("is-complete", isCompleted);
    });
  }

  function completeGame(gameId) {
    if (gameIds.indexOf(gameId) === -1 || !window.CiberProgress) {
      return false;
    }
    var wasSaved = window.CiberProgress.completeActivity(gameId);
    refreshStatuses();
    return wasSaved;
  }

  window.CiberGames = {
    complete: completeGame,
    refreshStatuses: refreshStatuses
  };

  refreshStatuses();

  function setSimpleFeedback(feedback, message, state) {
    feedback.replaceChildren();
    feedback.textContent = message;
    feedback.className = "feedback is-visible " + state;
  }

  function appendFeedbackHeading(feedback, text, isCorrect) {
    var heading = document.createElement("strong");
    var icon = document.createElement("span");
    heading.className = "feedback-title";
    icon.className = "feedback-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = isCorrect ? "✓" : "!";
    heading.append(icon, document.createTextNode(text));
    feedback.appendChild(heading);
  }

  function initializePhishingGame() {
    var game = document.querySelector("[data-phishing-game]");
    var cases = window.CiberGamesData && window.CiberGamesData.phishingCases;
    if (!game) {
      return;
    }

    var form = game.querySelector("[data-phishing-form]");
    var feedback = game.querySelector(".feedback[data-feedback]");
    var signalsContainer = game.querySelector("[data-phishing-signals]");
    var signalFieldset = game.querySelector("[data-phishing-fieldset]");
    var decisionFieldset = form.querySelectorAll("fieldset")[1];
    var submitButton = form.querySelector('button[type="submit"]');
    var resetButton = game.querySelector("[data-phishing-reset]");
    var progressLabel = document.querySelector("[data-phishing-progress]");
    var scoreLabel = document.querySelector("[data-phishing-score]");
    var currentIndex = 0;
    var score = 100;
    var awaitingNext = false;

    feedback.id = "phishing-feedback";
    signalFieldset.setAttribute("aria-describedby", feedback.id);
    decisionFieldset.setAttribute("aria-describedby", feedback.id);

    function isValidCase(item) {
      return item
        && typeof item.sender === "string"
        && typeof item.address === "string"
        && typeof item.subject === "string"
        && typeof item.body === "string"
        && (item.decision === "legitimo" || item.decision === "sospechoso")
        && Array.isArray(item.signals)
        && item.signals.every(function (signal) {
          return signal && typeof signal.label === "string" && typeof signal.suspicious === "boolean" && typeof signal.explanation === "string";
        });
    }

    if (!Array.isArray(cases) || !cases.length || !cases.every(isValidCase)) {
      form.querySelectorAll("button, input").forEach(function (control) {
        control.disabled = true;
      });
      setSimpleFeedback(feedback, "La misión no pudo cargar sus casos. Puedes continuar con otro juego.", "is-notice");
      return;
    }

    function clearOptionStates() {
      form.querySelectorAll(".option").forEach(function (label) {
        label.classList.remove("is-answer-correct", "is-answer-wrong", "is-answer-missed");
        var badge = label.querySelector(".option-result");
        if (badge) {
          badge.remove();
        }
      });
    }

    function renderCase() {
      var item = cases[currentIndex];
      form.reset();
      clearOptionStates();
      signalFieldset.removeAttribute("aria-invalid");
      decisionFieldset.removeAttribute("aria-invalid");
      feedback.className = "feedback";
      feedback.replaceChildren();
      awaitingNext = false;
      submitButton.disabled = false;
      submitButton.textContent = "Comprobar análisis";

      game.querySelector("[data-phishing-sender]").textContent = item.sender;
      game.querySelector("[data-phishing-address]").textContent = item.address;
      game.querySelector("[data-phishing-subject]").textContent = item.subject;
      game.querySelector("[data-phishing-body]").textContent = item.body;
      progressLabel.textContent = "Mensaje " + (currentIndex + 1) + " de " + cases.length;
      scoreLabel.textContent = score + " puntos";
      signalsContainer.replaceChildren();

      item.signals.forEach(function (signal, index) {
        var label = document.createElement("label");
        var input = document.createElement("input");
        var text = document.createElement("span");
        label.className = "option";
        input.type = "checkbox";
        input.name = "phishing-signal";
        input.value = String(index);
        input.dataset.signalIndex = index;
        text.textContent = signal.label;
        label.append(input, text);
        signalsContainer.appendChild(label);
      });
    }

    function markAnswers(item) {
      form.querySelectorAll("[data-signal-index]").forEach(function (input) {
        var signal = item.signals[Number(input.dataset.signalIndex)];
        var label = input.closest(".option");
        var badge = document.createElement("span");
        badge.className = "option-result";
        if (signal.suspicious && input.checked) {
          label.classList.add("is-answer-correct");
          badge.textContent = "Señal detectada";
        } else if (signal.suspicious) {
          label.classList.add("is-answer-missed");
          badge.textContent = "Faltó detectar";
        } else if (input.checked) {
          label.classList.add("is-answer-wrong");
          badge.textContent = "No es decisiva";
        } else {
          return;
        }
        label.appendChild(badge);
      });
    }

    function renderAnalysis(item, isCorrect) {
      feedback.replaceChildren();
      appendFeedbackHeading(feedback, isCorrect ? "Análisis correcto" : "Revisa las señales", isCorrect);
      var summary = document.createElement("p");
      summary.textContent = item.explanation;
      feedback.appendChild(summary);

      var heading = document.createElement("strong");
      heading.className = "feedback-section-title";
      heading.textContent = "Señales que requieren precaución:";
      feedback.appendChild(heading);

      var list = document.createElement("ul");
      list.className = "feedback-answer-list";
      var suspiciousSignals = item.signals.filter(function (signal) {
        return signal.suspicious;
      });
      if (!suspiciousSignals.length) {
        var safeItem = document.createElement("li");
        safeItem.textContent = "Ninguna señal del caso exige clasificarlo como engaño.";
        list.appendChild(safeItem);
      } else {
        suspiciousSignals.forEach(function (signal) {
          var listItem = document.createElement("li");
          var title = document.createElement("strong");
          title.textContent = signal.label + ": ";
          listItem.append(title, document.createTextNode(signal.explanation));
          list.appendChild(listItem);
        });
      }
      feedback.appendChild(list);
      feedback.className = "feedback is-visible " + (isCorrect ? "is-correct feedback-celebration" : "is-incorrect feedback-error");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (awaitingNext) {
        currentIndex += 1;
        renderCase();
        game.querySelector("[data-phishing-signals] input").focus();
        return;
      }

      var item = cases[currentIndex];
      var selectedDecision = form.querySelector('input[name="phishing-decision"]:checked');
      if (!selectedDecision) {
        decisionFieldset.setAttribute("aria-invalid", "true");
        setSimpleFeedback(feedback, "Selecciona una decisión final antes de comprobar el análisis.", "is-notice");
        form.querySelector('input[name="phishing-decision"]').focus();
        return;
      }

      clearOptionStates();
      decisionFieldset.removeAttribute("aria-invalid");
      var signalsAreCorrect = item.signals.every(function (signal, index) {
        return form.querySelector('[data-signal-index="' + index + '"]').checked === signal.suspicious;
      });
      var decisionIsCorrect = selectedDecision.value === item.decision;
      var isCorrect = signalsAreCorrect && decisionIsCorrect;
      signalFieldset.setAttribute("aria-invalid", String(!signalsAreCorrect));
      decisionFieldset.setAttribute("aria-invalid", String(!decisionIsCorrect));
      markAnswers(item);
      renderAnalysis(item, isCorrect);

      if (!isCorrect) {
        score = Math.max(40, score - 10);
        scoreLabel.textContent = score + " puntos";
        return;
      }

      if (currentIndex === cases.length - 1) {
        var wasSaved = completeGame("juego-detective-phishing");
        submitButton.disabled = true;
        progressLabel.textContent = "Misión completada";
        var completion = document.createElement("p");
        completion.className = "feedback-recommendation";
        completion.textContent = wasSaved
          ? "La misión quedó registrada en este navegador."
          : "La misión quedó completada en esta sesión; el navegador no permitió guardar el avance.";
        feedback.appendChild(completion);
      } else {
        awaitingNext = true;
        submitButton.textContent = "Siguiente mensaje";
        submitButton.focus();
      }
    });

    resetButton.addEventListener("click", function () {
      currentIndex = 0;
      score = 100;
      renderCase();
      game.querySelector("[data-phishing-signals] input").focus();
    });

    renderCase();
  }

  function initializeCyberMatch() {
    var game = document.querySelector("[data-match-game]");
    var config = window.CiberGamesData && window.CiberGamesData.cyberMatch;
    if (!game) {
      return;
    }

    var boardElement = game.querySelector("[data-match-board]");
    var feedback = game.querySelector(".feedback[data-feedback]");
    var statusLabel = game.querySelector("[data-match-status]");
    var targetsElement = game.querySelector("[data-match-targets]");
    var titleLabel = game.querySelector("[data-match-title]");
    var lessonLabel = game.querySelector("[data-match-lesson]");
    var hintButton = game.querySelector("[data-match-hint]");
    var nextButton = game.querySelector("[data-match-next]");
    var resetButton = game.querySelector("[data-match-reset]");
    var section = game.closest("[data-game-section]");
    var stageLabel = section && section.querySelector("[data-match-stage]");
    var scoreLabel = section && section.querySelector("[data-match-score]");
    var comboLabel = section && section.querySelector("[data-match-combo]");
    var tileMap = {};
    var size = config && config.size;
    var board = [];
    var boardButtons = [];
    var selectedIndex = null;
    var hintedIndices = [];
    var clearingIndices = new Set();
    var focusedIndex = 0;
    var stageIndex = 0;
    var collected = {};
    var score = 0;
    var bestCombo = 1;
    var resolving = false;
    var stageComplete = false;
    var missionComplete = false;
    var sessionToken = 0;
    var motionQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    function isText(value) {
      return typeof value === "string" && value.trim().length > 0;
    }

    function isValidConfig(value) {
      if (!value || !Number.isInteger(value.size) || value.size < 4 || value.size > 8
          || !Array.isArray(value.tiles) || value.tiles.length < 5
          || !Array.isArray(value.stages) || !value.stages.length) {
        return false;
      }
      var ids = [];
      var validTiles = value.tiles.every(function (tile) {
        if (!tile || !isText(tile.id) || !isText(tile.code) || !isText(tile.label) || !isText(tile.lesson)
            || ids.indexOf(tile.id) !== -1) {
          return false;
        }
        ids.push(tile.id);
        return true;
      });
      return validTiles && value.stages.every(function (stage) {
        if (!stage || !isText(stage.title) || !isText(stage.lesson)
            || !stage.targets || typeof stage.targets !== "object" || Array.isArray(stage.targets)) {
          return false;
        }
        var targetIds = Object.keys(stage.targets);
        return targetIds.length > 0 && targetIds.every(function (id) {
          return ids.indexOf(id) !== -1 && Number.isInteger(stage.targets[id]) && stage.targets[id] > 0;
        });
      });
    }

    var requiredElements = [
      boardElement, feedback, statusLabel, targetsElement, titleLabel, lessonLabel,
      hintButton, nextButton, resetButton, section, stageLabel, scoreLabel, comboLabel
    ];
    if (!isValidConfig(config) || requiredElements.some(function (element) { return !element; })) {
      game.querySelectorAll("button").forEach(function (button) {
        button.disabled = true;
      });
      if (feedback) {
        setSimpleFeedback(feedback, "Cyber Match no pudo cargar el tablero. Puedes continuar con otra misión.", "is-notice");
      }
      return;
    }

    config.tiles.forEach(function (tile) {
      tileMap[tile.id] = tile;
    });
    boardElement.style.setProperty("--match-size", size);

    function prefersReducedMotion() {
      return Boolean(motionQuery && motionQuery.matches);
    }

    function waitForAnimation(milliseconds) {
      return new Promise(function (resolve) {
        window.setTimeout(resolve, prefersReducedMotion() ? 0 : milliseconds);
      });
    }

    function currentStage() {
      return config.stages[stageIndex];
    }

    function positionText(index) {
      return "fila " + (Math.floor(index / size) + 1) + ", columna " + ((index % size) + 1);
    }

    function swap(values, firstIndex, secondIndex) {
      var temporary = values[firstIndex];
      values[firstIndex] = values[secondIndex];
      values[secondIndex] = temporary;
    }

    function findMatchGroups(values) {
      var groups = [];
      var row;
      var column;
      for (row = 0; row < size; row += 1) {
        var runStart = 0;
        for (column = 1; column <= size; column += 1) {
          var currentIndex = (row * size) + column;
          var previousIndex = currentIndex - 1;
          if (column < size && values[currentIndex] && values[currentIndex] === values[previousIndex]) {
            continue;
          }
          var runLength = column - runStart;
          if (values[previousIndex] && runLength >= 3) {
            var horizontal = [];
            for (var horizontalOffset = runStart; horizontalOffset < column; horizontalOffset += 1) {
              horizontal.push((row * size) + horizontalOffset);
            }
            groups.push({ indices: horizontal, direction: "row", type: values[previousIndex] });
          }
          runStart = column;
        }
      }

      for (column = 0; column < size; column += 1) {
        var verticalStart = 0;
        for (row = 1; row <= size; row += 1) {
          var verticalIndex = (row * size) + column;
          var previousVerticalIndex = verticalIndex - size;
          if (row < size && values[verticalIndex] && values[verticalIndex] === values[previousVerticalIndex]) {
            continue;
          }
          var verticalLength = row - verticalStart;
          if (values[previousVerticalIndex] && verticalLength >= 3) {
            var vertical = [];
            for (var verticalOffset = verticalStart; verticalOffset < row; verticalOffset += 1) {
              vertical.push((verticalOffset * size) + column);
            }
            groups.push({ indices: vertical, direction: "column", type: values[previousVerticalIndex] });
          }
          verticalStart = row;
        }
      }
      return groups;
    }

    function findValidMoves(values) {
      var moves = [];
      for (var index = 0; index < values.length; index += 1) {
        var row = Math.floor(index / size);
        var column = index % size;
        var neighbors = [];
        if (column < size - 1) {
          neighbors.push(index + 1);
        }
        if (row < size - 1) {
          neighbors.push(index + size);
        }
        neighbors.forEach(function (neighbor) {
          swap(values, index, neighbor);
          var createsMatch = findMatchGroups(values).length > 0;
          swap(values, index, neighbor);
          if (createsMatch) {
            moves.push([index, neighbor]);
          }
        });
      }
      return moves;
    }

    function weightedTileIds() {
      var ids = config.tiles.map(function (tile) { return tile.id; });
      Object.keys(currentStage().targets).forEach(function (id) {
        ids.push(id, id);
      });
      return ids;
    }

    function randomTileId(values, index) {
      var candidates = weightedTileIds().filter(function (id) {
        var column = index % size;
        var avoidsHorizontal = column < 2 || values[index - 1] !== id || values[index - 2] !== id;
        var avoidsVertical = index < size * 2 || values[index - size] !== id || values[index - (size * 2)] !== id;
        return avoidsHorizontal && avoidsVertical;
      });
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    function createSolvableBoard() {
      for (var attempt = 0; attempt < 200; attempt += 1) {
        var values = [];
        for (var index = 0; index < size * size; index += 1) {
          values.push(randomTileId(values, index));
        }
        if (findValidMoves(values).length > 0) {
          return values;
        }
      }
      var fallback = [];
      for (var fallbackIndex = 0; fallbackIndex < size * size; fallbackIndex += 1) {
        fallback.push(config.tiles[(fallbackIndex + Math.floor(fallbackIndex / size)) % config.tiles.length].id);
      }
      fallback[0] = config.tiles[0].id;
      fallback[1] = config.tiles[1].id;
      fallback[2] = config.tiles[0].id;
      fallback[size] = config.tiles[2].id;
      fallback[size + 1] = config.tiles[0].id;
      fallback[size + 2] = config.tiles[3].id;
      return fallback;
    }

    function expandMatches(groups, values) {
      var matched = new Set();
      var bonuses = [];
      groups.forEach(function (group) {
        group.indices.forEach(function (index) { matched.add(index); });
        if (group.indices.length >= 5) {
          values.forEach(function (type, index) {
            if (type === group.type) {
              matched.add(index);
            }
          });
          bonuses.push("Superescudo: se reunieron todas las piezas " + tileMap[group.type].label + ".");
        } else if (group.indices.length === 4) {
          if (group.direction === "row") {
            var row = Math.floor(group.indices[0] / size);
            for (var column = 0; column < size; column += 1) {
              matched.add((row * size) + column);
            }
          } else {
            var matchedColumn = group.indices[0] % size;
            for (var matchedRow = 0; matchedRow < size; matchedRow += 1) {
              matched.add((matchedRow * size) + matchedColumn);
            }
          }
          bonuses.push("Firewall activado: una línea completa quedó protegida.");
        }
      });
      return { indices: Array.from(matched), bonuses: bonuses };
    }

    function refillBoard() {
      for (var column = 0; column < size; column += 1) {
        var writeRow = size - 1;
        for (var row = size - 1; row >= 0; row -= 1) {
          var readIndex = (row * size) + column;
          if (board[readIndex]) {
            board[(writeRow * size) + column] = board[readIndex];
            if (writeRow !== row) {
              board[readIndex] = null;
            }
            writeRow -= 1;
          }
        }
        while (writeRow >= 0) {
          var pool = weightedTileIds();
          board[(writeRow * size) + column] = pool[Math.floor(Math.random() * pool.length)];
          writeRow -= 1;
        }
      }
    }

    function targetsAreComplete() {
      return Object.keys(currentStage().targets).every(function (id) {
        return (collected[id] || 0) >= currentStage().targets[id];
      });
    }

    function updateTargets() {
      targetsElement.replaceChildren();
      Object.keys(currentStage().targets).forEach(function (id) {
        var tile = tileMap[id];
        var target = currentStage().targets[id];
        var amount = Math.min(collected[id] || 0, target);
        var item = document.createElement("div");
        var name = document.createElement("strong");
        var progress = document.createElement("span");
        item.className = "match-target";
        item.classList.toggle("is-complete", amount >= target);
        name.textContent = tile.code + " · " + tile.label;
        progress.textContent = amount + " de " + target;
        item.append(name, progress);
        targetsElement.appendChild(item);
      });
    }

    function renderBoard() {
      boardElement.setAttribute("aria-busy", String(resolving));
      boardButtons.forEach(function (button, index) {
        var tile = tileMap[board[index]];
        button.className = "match-tile match-tile-" + tile.id;
        button.dataset.matchType = tile.id;
        button.classList.toggle("is-selected", selectedIndex === index);
        button.classList.toggle("is-hint", hintedIndices.indexOf(index) !== -1);
        button.classList.toggle("is-clearing", clearingIndices.has(index));
        button.setAttribute("aria-pressed", String(selectedIndex === index));
        button.setAttribute("aria-disabled", String(resolving || stageComplete || missionComplete));
        button.setAttribute("aria-label", positionText(index) + ", " + tile.label
          + (selectedIndex === index ? ", seleccionada" : ""));
        button.tabIndex = index === focusedIndex ? 0 : -1;
        button.querySelector("[data-match-code]").textContent = tile.code;
        button.querySelector("[data-match-label]").textContent = tile.label;
      });
      titleLabel.textContent = currentStage().title;
      lessonLabel.textContent = currentStage().lesson;
      stageLabel.textContent = missionComplete
        ? "Misión completada"
        : "Reto " + (stageIndex + 1) + " de " + config.stages.length;
      scoreLabel.textContent = String(score);
      comboLabel.textContent = String(bestCombo);
      hintButton.disabled = resolving || stageComplete || missionComplete;
      nextButton.hidden = !stageComplete || missionComplete;
      updateTargets();
    }

    function buildBoardButtons() {
      boardElement.replaceChildren();
      boardButtons = [];
      for (var index = 0; index < size * size; index += 1) {
        var button = document.createElement("button");
        var code = document.createElement("strong");
        var label = document.createElement("span");
        button.type = "button";
        button.dataset.matchIndex = index;
        code.dataset.matchCode = "";
        label.dataset.matchLabel = "";
        button.append(code, label);
        button.addEventListener("click", function (event) {
          activateTile(Number(event.currentTarget.dataset.matchIndex));
        });
        button.addEventListener("keydown", function (event) {
          var current = Number(event.currentTarget.dataset.matchIndex);
          var row = Math.floor(current / size);
          var column = current % size;
          var destination = null;
          if (event.key === "ArrowLeft" && column > 0) {
            destination = current - 1;
          } else if (event.key === "ArrowRight" && column < size - 1) {
            destination = current + 1;
          } else if (event.key === "ArrowUp" && row > 0) {
            destination = current - size;
          } else if (event.key === "ArrowDown" && row < size - 1) {
            destination = current + size;
          } else if (event.key === "Home") {
            destination = row * size;
          } else if (event.key === "End") {
            destination = (row * size) + size - 1;
          }
          if (destination !== null) {
            event.preventDefault();
            focusTile(destination);
          }
        });
        boardButtons.push(button);
        boardElement.appendChild(button);
      }
    }

    function focusTile(index) {
      focusedIndex = index;
      boardButtons.forEach(function (button, buttonIndex) {
        button.tabIndex = buttonIndex === index ? 0 : -1;
      });
      boardButtons[index].focus();
    }

    function showHint(prefix) {
      var moves = findValidMoves(board);
      if (!moves.length) {
        board = createSolvableBoard();
        selectedIndex = null;
        hintedIndices = [];
        moves = findValidMoves(board);
        prefix = "El tablero no tenía movimientos útiles, así que lo reorganizamos sin penalización.";
      }
      var move = moves[0];
      hintedIndices = move.slice();
      selectedIndex = null;
      renderBoard();
      var firstTile = tileMap[board[move[0]]];
      var secondTile = tileMap[board[move[1]]];
      var help = "Prueba intercambiar " + firstTile.label + " de " + positionText(move[0])
        + " con " + secondTile.label + " de " + positionText(move[1]) + ".";
      setSimpleFeedback(feedback, (prefix ? prefix + " " : "") + help, "is-notice");
      statusLabel.textContent = "Pista activa: dos piezas están resaltadas con la etiqueta JUGADA.";
    }

    async function resolveBoard(startingChain, token) {
      var chain = startingChain;
      var summaries = [];
      var learnedTypes = [];
      var groups = findMatchGroups(board);
      while (groups.length && token === sessionToken) {
        var expanded = expandMatches(groups, board);
        clearingIndices = new Set(expanded.indices);
        renderBoard();
        await waitForAnimation(280);
        if (token !== sessionToken) {
          return;
        }

        expanded.indices.forEach(function (index) {
          var type = board[index];
          if (type && learnedTypes.indexOf(type) === -1) {
            learnedTypes.push(type);
          }
          if (type && Object.prototype.hasOwnProperty.call(currentStage().targets, type)) {
            collected[type] = (collected[type] || 0) + 1;
          }
          board[index] = null;
        });
        score += expanded.indices.length * 10 * chain;
        bestCombo = Math.max(bestCombo, chain);
        summaries.push(expanded.indices.length + " herramientas reunidas" + (chain > 1 ? " en combo ×" + chain : ""));
        summaries = summaries.concat(expanded.bonuses);
        clearingIndices = new Set();
        refillBoard();
        renderBoard();
        await waitForAnimation(220);
        groups = findMatchGroups(board);
        chain += 1;
      }
      if (token !== sessionToken) {
        return;
      }

      resolving = false;
      if (targetsAreComplete()) {
        stageComplete = true;
        statusLabel.textContent = "Objetivo completado: " + currentStage().title + ".";
        if (stageIndex === config.stages.length - 1) {
          missionComplete = true;
          var wasSaved = completeGame("juego-memoria-cibersegura");
          setSimpleFeedback(
            feedback,
            "Kit de protección completado con " + score + " puntos. "
              + (wasSaved ? "El avance quedó guardado." : "El avance se mantendrá durante esta sesión."),
            "is-correct feedback-celebration"
          );
          renderBoard();
          resetButton.focus();
          return;
        }
        setSimpleFeedback(feedback, "Reto completado. " + currentStage().lesson + " Pulsa Siguiente reto cuando estés listo.", "is-correct feedback-celebration");
        renderBoard();
        nextButton.focus();
        return;
      }

      renderBoard();
      if (!findValidMoves(board).length) {
        showHint("Buen movimiento.");
        return;
      }
      var lesson = learnedTypes.length ? " " + tileMap[learnedTypes[0]].lesson : "";
      setSimpleFeedback(feedback, "Combinación correcta: " + summaries.join(" ") + "." + lesson, "is-correct");
      statusLabel.textContent = "Movimiento resuelto. Puedes formar otra combinación o pedir una pista.";
    }

    function areAdjacent(firstIndex, secondIndex) {
      var firstRow = Math.floor(firstIndex / size);
      var firstColumn = firstIndex % size;
      var secondRow = Math.floor(secondIndex / size);
      var secondColumn = secondIndex % size;
      return Math.abs(firstRow - secondRow) + Math.abs(firstColumn - secondColumn) === 1;
    }

    async function activateTile(index) {
      if (resolving || stageComplete || missionComplete) {
        return;
      }
      focusedIndex = index;
      hintedIndices = [];
      if (selectedIndex === null) {
        selectedIndex = index;
        renderBoard();
        statusLabel.textContent = tileMap[board[index]].label + " seleccionada. Elige una pieza vecina.";
        setSimpleFeedback(feedback, "Primera pieza seleccionada. Ahora elige una herramienta que esté inmediatamente arriba, abajo, a la izquierda o a la derecha.", "is-notice");
        return;
      }
      if (selectedIndex === index) {
        selectedIndex = null;
        renderBoard();
        statusLabel.textContent = "Selección cancelada. Puedes elegir otra herramienta.";
        setSimpleFeedback(feedback, "Selección cancelada sin penalización.", "is-notice");
        return;
      }
      if (!areAdjacent(selectedIndex, index)) {
        selectedIndex = null;
        renderBoard();
        showHint("Esas piezas no están juntas. No perdiste puntos.");
        return;
      }

      var firstIndex = selectedIndex;
      selectedIndex = null;
      resolving = true;
      swap(board, firstIndex, index);
      renderBoard();
      await waitForAnimation(180);
      if (!findMatchGroups(board).length) {
        swap(board, firstIndex, index);
        resolving = false;
        renderBoard();
        showHint("Ese intercambio no forma una línea de tres. No perdiste puntos y el tablero volvió a su posición.");
        return;
      }
      resolveBoard(1, sessionToken);
    }

    function startStage(shouldFocus) {
      selectedIndex = null;
      hintedIndices = [];
      clearingIndices = new Set();
      collected = {};
      resolving = false;
      stageComplete = false;
      board = createSolvableBoard();
      focusedIndex = 0;
      renderBoard();
      statusLabel.textContent = "Selecciona una herramienta y después otra que esté a su lado.";
      setSimpleFeedback(feedback, currentStage().lesson + " Si necesitas ayuda, pulsa Mostrar una jugada.", "is-notice");
      if (shouldFocus) {
        focusTile(0);
      }
    }

    function resetMission(shouldFocus) {
      sessionToken += 1;
      stageIndex = 0;
      score = 0;
      bestCombo = 1;
      missionComplete = false;
      startStage(shouldFocus);
    }

    hintButton.addEventListener("click", function () {
      showHint("Aquí tienes una jugada posible.");
      var firstHint = hintedIndices[0];
      if (typeof firstHint === "number") {
        focusTile(firstHint);
      }
    });
    nextButton.addEventListener("click", function () {
      stageIndex += 1;
      startStage(true);
    });
    resetButton.addEventListener("click", function () {
      resetMission(true);
    });

    buildBoardButtons();
    resetMission(false);
  }

  initializePhishingGame();
  initializeCyberMatch();
})();
