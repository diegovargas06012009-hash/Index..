(function () {
  "use strict";

  var MAX_COMMAND_LENGTH = 120;
  var MAX_LOG_ENTRIES = 100;
  var MAX_HISTORY_ENTRIES = 50;
  var POINTS_PER_OBJECTIVE = 100;
  var HINT_PENALTY = 10;
  var BLOCKED_NAMES = ["__proto__", "prototype", "constructor"];
  var OBJECTIVE_COUNT = 6;

  var game = document.querySelector("[data-terminal-game]");
  if (!game) {
    return;
  }

  var section = game.closest("[data-game-section]") || document;
  var form = game.querySelector("[data-terminal-form]");
  var log = game.querySelector("[data-terminal-log]");
  var input = game.querySelector("[data-terminal-input]");
  var promptLabel = game.querySelector("[data-terminal-prompt]");
  var objectiveLabel = section.querySelector("[data-terminal-objective]");
  var scoreLabel = section.querySelector("[data-terminal-score]");
  var feedback = section.querySelector(".feedback[data-terminal-feedback]");
  var hintButton = section.querySelector("[data-terminal-hint]");
  var helpButton = section.querySelector("[data-terminal-help-button]");
  var clearButton = section.querySelector("[data-terminal-clear]");
  var resetButton = section.querySelector("[data-terminal-reset]");
  var submitButton = form && form.querySelector('button[type="submit"]');
  var hasOwn = function (object, property) {
    return Object.prototype.hasOwnProperty.call(object, property);
  };

  function isRecord(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return false;
    }
    var prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  function hasOnlyDataProperties(object, allowedNames) {
    if (!isRecord(object)) {
      return false;
    }
    var names = Object.getOwnPropertyNames(object);
    if (names.length !== allowedNames.length) {
      return false;
    }
    return names.every(function (name) {
      var descriptor = Object.getOwnPropertyDescriptor(object, name);
      return allowedNames.indexOf(name) !== -1 && descriptor && hasOwn(descriptor, "value");
    });
  }

  function isBlockedName(name) {
    return BLOCKED_NAMES.indexOf(String(name).toLowerCase()) !== -1;
  }

  function getOwnDataValue(object, property) {
    if (!isRecord(object)) {
      return undefined;
    }
    var descriptor = Object.getOwnPropertyDescriptor(object, property);
    return descriptor && hasOwn(descriptor, "value") ? descriptor.value : undefined;
  }

  function isValidChildName(name) {
    return typeof name === "string"
      && name.length > 0
      && name !== "."
      && name !== ".."
      && !isBlockedName(name)
      && !/[\\/\u0000-\u001f\u007f]/.test(name);
  }

  function validateFileSystem(root) {
    var visited = [];
    var nodeCount = 0;

    function validateNode(node, depth) {
      if (!isRecord(node) || depth > 20 || visited.indexOf(node) !== -1) {
        return false;
      }
      visited.push(node);
      nodeCount += 1;
      var type = getOwnDataValue(node, "type");
      if (nodeCount > 500 || typeof type !== "string") {
        return false;
      }

      if (type === "file") {
        return hasOnlyDataProperties(node, ["type", "content"])
          && typeof node.content === "string"
          && node.content.length <= 20000;
      }

      if (type === "encrypted") {
        return hasOnlyDataProperties(node, ["type", "key", "content", "decrypted"])
          && typeof node.key === "string"
          && node.key.length > 0
          && node.key.length <= 200
          && typeof node.content === "string"
          && node.content.length <= 20000
          && typeof node.decrypted === "string"
          && node.decrypted.length <= 20000;
      }

      if (type !== "directory" || !hasOnlyDataProperties(node, ["type", "children"]) || !isRecord(node.children)) {
        return false;
      }

      return Object.getOwnPropertyNames(node.children).every(function (name) {
        var descriptor = Object.getOwnPropertyDescriptor(node.children, name);
        return isValidChildName(name)
          && descriptor
          && descriptor.enumerable
          && hasOwn(descriptor, "value")
          && validateNode(descriptor.value, depth + 1);
      });
    }

    return validateNode(root, 0) && root.type === "directory";
  }

  function getNodeAt(root, segments) {
    var node = root;
    for (var index = 0; index < segments.length; index += 1) {
      var type = getOwnDataValue(node, "type");
      var children = getOwnDataValue(node, "children");
      if (type !== "directory" || !isRecord(children) || !hasOwn(children, segments[index])) {
        return null;
      }
      node = getOwnDataValue(children, segments[index]);
      if (!node) {
        return null;
      }
    }
    return node;
  }

  function validateTerminalData(value) {
    if (!hasOnlyDataProperties(value, ["fileSystem", "remoteFileSystem", "flag", "hints"])
      || !validateFileSystem(value.fileSystem)
      || !validateFileSystem(value.remoteFileSystem)
      || typeof value.flag !== "string"
      || value.flag.length === 0
      || value.flag.length > 200
      || /\s/.test(value.flag)
      || !Array.isArray(value.hints)
      || value.hints.length < OBJECTIVE_COUNT
      || !value.hints.every(function (hint) {
        return typeof hint === "string" && hint.length > 0 && hint.length <= 500;
      })) {
      return false;
    }

    var welcome = getNodeAt(value.fileSystem, ["bienvenida.txt"]);
    var access = getNodeAt(value.fileSystem, ["servidor", "config", "acceso.conf"]);
    var authLog = getNodeAt(value.fileSystem, ["servidor", "logs", "auth.log"]);
    var evidence = getNodeAt(value.fileSystem, ["servidor", "evidencia.enc"]);
    var remoteFlag = getNodeAt(value.remoteFileSystem, ["flag.txt"]);

    return welcome && welcome.type === "file"
      && access && access.type === "file"
      && authLog && authLog.type === "file" && authLog.content.indexOf("ALERTA") !== -1
      && evidence && evidence.type === "encrypted"
      && access.content.indexOf(evidence.key) !== -1
      && evidence.decrypted.indexOf("ssh analyst@server-lab") !== -1
      && remoteFlag && remoteFlag.type === "file" && remoteFlag.content === value.flag;
  }

  function setFeedback(message, state) {
    if (!feedback) {
      return;
    }
    feedback.textContent = message;
    feedback.className = "feedback is-visible " + state;
  }

  function appendLogEntry(message, className) {
    if (!log) {
      return;
    }
    var item = document.createElement("li");
    item.className = className || "terminal-output";
    item.textContent = String(message);
    item.style.whiteSpace = "pre-wrap";
    log.appendChild(item);
    while (log.children.length > MAX_LOG_ENTRIES) {
      log.removeChild(log.firstElementChild);
    }
    log.scrollTop = log.scrollHeight;
  }

  function disableTerminal(message) {
    if (input) {
      input.disabled = true;
    }
    if (submitButton) {
      submitButton.disabled = true;
    }
    [hintButton, helpButton, clearButton, resetButton].forEach(function (button) {
      if (button) {
        button.disabled = true;
      }
    });
    appendLogEntry(message, "terminal-error");
    setFeedback(message, "is-notice");
  }

  if (!form || !log || !input || !promptLabel) {
    disableTerminal("La terminal no pudo iniciarse porque faltan controles de la interfaz.");
    return;
  }

  var gamesData = window.CiberGamesData;
  var terminalData = isRecord(gamesData) && hasOwn(gamesData, "terminal") ? gamesData.terminal : null;
  if (!validateTerminalData(terminalData)) {
    disableTerminal("La misión no pudo cargar un sistema de archivos virtual válido. Puedes continuar con otro juego.");
    return;
  }

  input.maxLength = MAX_COMMAND_LENGTH;

  var remote = false;
  var currentPath = [];
  var evidenceDecrypted = false;
  var objectives = [false, false, false, false, false, false];
  var hintedObjectives = [false, false, false, false, false, false];
  var hintPenalty = 0;
  var history = [];
  var historyIndex = 0;
  var historyDraft = "";
  var completionRecorded = false;

  function currentRoot() {
    return remote ? terminalData.remoteFileSystem : terminalData.fileSystem;
  }

  function formatPath(segments) {
    return segments.length ? "/" + segments.join("/") : "/";
  }

  function updatePrompt() {
    promptLabel.textContent = (remote ? "analyst@server-lab:" : "analyst@lab:") + formatPath(currentPath) + "$";
  }

  function completedObjectiveCount() {
    return objectives.filter(function (complete) {
      return complete;
    }).length;
  }

  function currentObjectiveIndex() {
    for (var index = 0; index < objectives.length; index += 1) {
      if (!objectives[index]) {
        return index;
      }
    }
    return -1;
  }

  function currentScore() {
    return Math.max(0, (completedObjectiveCount() * POINTS_PER_OBJECTIVE) - hintPenalty);
  }

  function updateStatusLabels() {
    var objectiveIndex = currentObjectiveIndex();
    if (objectiveLabel) {
      objectiveLabel.textContent = objectiveIndex === -1
        ? "6 de 6 objetivos completados"
        : "Objetivo " + (objectiveIndex + 1) + " de " + OBJECTIVE_COUNT;
    }
    if (scoreLabel) {
      scoreLabel.textContent = String(currentScore());
    }
  }

  function finishMission() {
    if (completionRecorded || completedObjectiveCount() !== OBJECTIVE_COUNT) {
      return;
    }
    completionRecorded = true;
    var wasSaved = Boolean(window.CiberGames
      && typeof window.CiberGames.complete === "function"
      && window.CiberGames.complete("juego-terminal-ctf"));
    var storageMessage = wasSaved
      ? "La finalización quedó guardada en este navegador."
      : "La finalización se conserva durante esta sesión; el navegador no permitió guardarla.";
    var sessionMessage = " La puntuación, las pistas y el historial pertenecen solo a esta sesión.";
    appendLogEntry("Misión completada con " + currentScore() + " puntos. " + storageMessage + sessionMessage, "terminal-success");
    setFeedback(storageMessage + sessionMessage, wasSaved ? "is-correct feedback-celebration" : "is-notice");
  }

  function completeObjective(index, message) {
    if (objectives[index]) {
      return;
    }
    objectives[index] = true;
    updateStatusLabels();
    setFeedback("Objetivo " + (index + 1) + " completado: " + message, "is-correct");
    finishMission();
  }

  function resolvePath(path) {
    if (typeof path !== "string" || path.length === 0 || /[\\\u0000-\u001f\u007f]/.test(path)) {
      return { error: "Ruta no válida." };
    }

    var segments = path.charAt(0) === "/" ? [] : currentPath.slice();
    var node = getNodeAt(currentRoot(), segments);
    var parts = path.split("/");
    for (var index = 0; index < parts.length; index += 1) {
      var part = parts[index];
      if (!part || part === ".") {
        continue;
      }
      if (part === "..") {
        if (getOwnDataValue(node, "type") !== "directory") {
          return { error: "Un componente de la ruta no es un directorio." };
        }
        if (!segments.length) {
          return { error: "La ruta intenta salir de la raíz virtual." };
        }
        segments.pop();
        node = getNodeAt(currentRoot(), segments);
        continue;
      }
      if (isBlockedName(part)) {
        return { error: "Ese nombre de ruta no está permitido." };
      }
      var children = getOwnDataValue(node, "children");
      if (getOwnDataValue(node, "type") !== "directory" || !isRecord(children) || !hasOwn(children, part)) {
        return { error: "No existe: " + formatPath(segments.concat(part)) };
      }
      segments.push(part);
      node = getOwnDataValue(children, part);
    }

    if (!node) {
      return { error: "No existe: " + formatPath(segments) };
    }
    if (path.length > 1 && path.charAt(path.length - 1) === "/" && getOwnDataValue(node, "type") !== "directory") {
      return { error: "Un componente de la ruta no es un directorio." };
    }
    return { node: node, segments: segments, path: formatPath(segments) };
  }

  function helpText() {
    return [
      "Comandos permitidos:",
      "help",
      "clear",
      "pwd",
      "ls [ruta]",
      "cd [ruta]",
      "cat archivo",
      "grep término archivo",
      "history",
      "decrypt archivo clave",
      "ssh analyst@server-lab",
      "submit FLAG"
    ].join("\n");
  }

  function usage(message) {
    return "Uso: " + message;
  }

  function executeCommand(commandLine) {
    var tokens = commandLine.split(/\s+/);
    var command = tokens.shift();
    var args = tokens;
    var resolved;
    var lines;

    if (command === "help") {
      return args.length ? usage("help") : helpText();
    }

    if (command === "clear") {
      if (args.length) {
        return usage("clear");
      }
      log.replaceChildren();
      return null;
    }

    if (command === "pwd") {
      return args.length ? usage("pwd") : formatPath(currentPath);
    }

    if (command === "ls") {
      if (args.length > 1) {
        return usage("ls [ruta]");
      }
      resolved = resolvePath(args.length ? args[0] : ".");
      if (resolved.error) {
        return "Error: " + resolved.error;
      }
      if (resolved.node.type !== "directory") {
        return resolved.path;
      }
      var names = Object.keys(resolved.node.children).sort();
      return names.length ? names.map(function (name) {
        return name + (resolved.node.children[name].type === "directory" ? "/" : "");
      }).join("  ") : "(directorio vacío)";
    }

    if (command === "cd") {
      if (args.length > 1) {
        return usage("cd [ruta]");
      }
      resolved = resolvePath(args.length ? args[0] : "/");
      if (resolved.error) {
        return "Error: " + resolved.error;
      }
      if (resolved.node.type !== "directory") {
        return "Error: no es un directorio: " + resolved.path;
      }
      currentPath = resolved.segments;
      updatePrompt();
      return "Directorio actual: " + resolved.path;
    }

    if (command === "cat") {
      if (args.length !== 1) {
        return usage("cat archivo");
      }
      resolved = resolvePath(args[0]);
      if (resolved.error) {
        return "Error: " + resolved.error;
      }
      if (resolved.node.type === "directory") {
        return "Error: no se puede leer un directorio.";
      }
      if (resolved.node.type === "encrypted") {
        return resolved.node.content + "\nUsa decrypt archivo clave para revisar esta evidencia.";
      }
      if (!remote && resolved.path === "/bienvenida.txt") {
        completeObjective(0, "leíste bienvenida.txt.");
      }
      if (!remote && resolved.path === "/servidor/config/acceso.conf") {
        completeObjective(1, "revisaste acceso.conf.");
      }
      return resolved.node.content;
    }

    if (command === "grep") {
      if (args.length !== 2) {
        return usage("grep término archivo");
      }
      resolved = resolvePath(args[1]);
      if (resolved.error) {
        return "Error: " + resolved.error;
      }
      if (resolved.node.type !== "file") {
        return "Error: grep solo puede revisar archivos de texto.";
      }
      lines = resolved.node.content.split(/\r?\n/).filter(function (line) {
        return line.indexOf(args[0]) !== -1;
      });
      if (!remote && resolved.path === "/servidor/logs/auth.log" && args[0] === "ALERTA" && lines.length) {
        completeObjective(2, "localizaste las alertas de auth.log.");
      }
      return lines.length ? lines.join("\n") : "Sin coincidencias.";
    }

    if (command === "history") {
      if (args.length) {
        return usage("history");
      }
      return history.map(function (item, index) {
        return (index + 1) + "  " + item;
      }).join("\n");
    }

    if (command === "decrypt") {
      if (args.length !== 2) {
        return usage("decrypt archivo clave");
      }
      resolved = resolvePath(args[0]);
      if (resolved.error) {
        return "Error: " + resolved.error;
      }
      if (remote || resolved.node.type !== "encrypted") {
        return "Error: el archivo indicado no es evidencia cifrada.";
      }
      if (args[1] !== resolved.node.key) {
        return "Error: clave de laboratorio incorrecta.";
      }
      evidenceDecrypted = true;
      if (resolved.path === "/servidor/evidencia.enc") {
        completeObjective(3, "descifraste evidencia.enc con la clave correcta.");
      }
      return resolved.node.decrypted;
    }

    if (command === "ssh") {
      if (args.length !== 1 || args[0] !== "analyst@server-lab") {
        return "Uso permitido: ssh analyst@server-lab";
      }
      if (remote) {
        return "Ya estás en server-lab.";
      }
      if (!evidenceDecrypted) {
        return "Acceso bloqueado: primero descifra la evidencia con la clave de laboratorio.";
      }
      if (!objectives.slice(0, 4).every(function (complete) { return complete; })) {
        return "Acceso pendiente: completa los objetivos locales antes de cambiar de entorno.";
      }
      remote = true;
      currentPath = [];
      updatePrompt();
      completeObjective(4, "te conectaste al servidor ficticio sin introducir una contraseña.");
      return "Conexión simulada establecida. No se abrió ninguna conexión real.";
    }

    if (command === "submit") {
      if (args.length !== 1) {
        return usage("submit FLAG");
      }
      if (!remote) {
        return "Error: la bandera se entrega desde el entorno server-lab.";
      }
      if (args[0] !== terminalData.flag) {
        return "Bandera incorrecta. Revisa flag.txt y vuelve a intentarlo.";
      }
      completeObjective(5, "entregaste la bandera exacta.");
      return "Bandera aceptada.";
    }

    return "Comando no permitido. Escribe help para consultar la lista segura.";
  }

  function focusInput() {
    if (!input.disabled) {
      input.focus();
    }
  }

  function addToHistory(commandLine) {
    history.push(commandLine);
    if (history.length > MAX_HISTORY_ENTRIES) {
      history.shift();
    }
    historyIndex = history.length;
    historyDraft = "";
  }

  function resetSession() {
    remote = false;
    currentPath = [];
    evidenceDecrypted = false;
    objectives = [false, false, false, false, false, false];
    hintedObjectives = [false, false, false, false, false, false];
    hintPenalty = 0;
    history = [];
    historyIndex = 0;
    historyDraft = "";
    completionRecorded = false;
    input.value = "";
    log.replaceChildren();
    updatePrompt();
    updateStatusLabels();
    appendLogEntry("Laboratorio reiniciado. Escribe help para consultar los comandos permitidos.", "terminal-notice");
    setFeedback("Se reiniciaron la puntuación, las pistas y el historial de esta sesión. Una finalización ya guardada no se elimina.", "is-notice");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var commandLine = input.value.trim();
    input.value = "";
    if (!commandLine) {
      focusInput();
      return;
    }
    if (commandLine.length > MAX_COMMAND_LENGTH) {
      appendLogEntry("Error: el comando supera el máximo de " + MAX_COMMAND_LENGTH + " caracteres.", "terminal-error");
      focusInput();
      return;
    }

    var commandPrompt = promptLabel.textContent;
    addToHistory(commandLine);
    appendLogEntry(commandPrompt + " " + commandLine, "terminal-command");
    var output = executeCommand(commandLine);
    if (output !== null && output !== "") {
      appendLogEntry(output, output.indexOf("Error:") === 0 ? "terminal-error" : "terminal-output");
    }
    focusInput();
  });

  input.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }
    if (!history.length) {
      return;
    }
    event.preventDefault();

    if (event.key === "ArrowUp") {
      if (historyIndex === history.length) {
        historyDraft = input.value;
      }
      historyIndex = Math.max(0, historyIndex - 1);
      input.value = history[historyIndex];
    } else {
      historyIndex = Math.min(history.length, historyIndex + 1);
      input.value = historyIndex === history.length ? historyDraft : history[historyIndex];
    }
    input.setSelectionRange(input.value.length, input.value.length);
  });

  if (hintButton) {
    hintButton.addEventListener("click", function () {
      var objectiveIndex = currentObjectiveIndex();
      if (objectiveIndex === -1) {
        appendLogEntry("Todos los objetivos están completos; no necesitas otra pista.", "terminal-notice");
        setFeedback("La misión ya está completa.", "is-correct");
      } else {
        var charged = !hintedObjectives[objectiveIndex];
        if (charged) {
          hintedObjectives[objectiveIndex] = true;
          hintPenalty += HINT_PENALTY;
          updateStatusLabels();
        }
        appendLogEntry("Pista del objetivo " + (objectiveIndex + 1) + ": " + terminalData.hints[objectiveIndex], "terminal-hint");
        setFeedback(charged
          ? "Pista mostrada. Se descontaron " + HINT_PENALTY + " puntos de esta sesión."
          : "Pista mostrada de nuevo sin descontar puntos adicionales.", "is-notice");
      }
      focusInput();
    });
  }

  if (helpButton) {
    helpButton.addEventListener("click", function () {
      appendLogEntry(helpText(), "terminal-output");
      focusInput();
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", function () {
      log.replaceChildren();
      focusInput();
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", function () {
      var confirmed = typeof window.confirm === "function"
        && window.confirm("¿Reiniciar la terminal? Se borrarán la puntuación, las pistas y el historial de esta sesión, pero no una finalización ya guardada.");
      if (confirmed) {
        resetSession();
      } else {
        setFeedback("El laboratorio no se reinició.", "is-notice");
      }
      focusInput();
    });
  }

  updatePrompt();
  updateStatusLabels();
  appendLogEntry("Terminal simulada lista. Escribe help para consultar los comandos permitidos.", "terminal-notice");
})();
