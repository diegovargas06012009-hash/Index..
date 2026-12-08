(function () {
  "use strict";

  var storageKey = "rutaCiberseguraProgress";
  var validModuleIds = ["1", "2", "3", "4", "5", "6"];

  function createDefaultState() {
    return {
      version: 1,
      completedModules: [],
      completedActivities: [],
      bestQuizScore: null,
      quizAttempted: false
    };
  }

  var memoryState = createDefaultState();

  function uniqueStrings(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter(function (item, index, list) {
      return typeof item === "string" && list.indexOf(item) === index;
    });
  }

  function normalizeState(value) {
    var normalized = createDefaultState();
    if (!value || typeof value !== "object") {
      return normalized;
    }

    normalized.completedModules = uniqueStrings(value.completedModules).filter(function (moduleId) {
      return validModuleIds.indexOf(moduleId) !== -1;
    });
    normalized.completedActivities = uniqueStrings(value.completedActivities).slice(0, 100);

    var rawScore = Number(value.bestQuizScore);
    var hasAttemptFlag = typeof value.quizAttempted === "boolean";
    normalized.quizAttempted = hasAttemptFlag ? value.quizAttempted : Number.isFinite(rawScore) && rawScore > 0;
    if (normalized.quizAttempted && Number.isFinite(rawScore)) {
      normalized.bestQuizScore = Math.min(100, Math.max(0, Math.round(rawScore)));
    }

    return normalized;
  }

  function copyState(state) {
    return normalizeState({
      completedModules: state.completedModules.slice(),
      completedActivities: state.completedActivities.slice(),
      bestQuizScore: state.bestQuizScore,
      quizAttempted: state.quizAttempted
    });
  }

  function readState() {
    try {
      var savedValue = localStorage.getItem(storageKey);
      if (!savedValue) {
        return copyState(memoryState);
      }
      memoryState = normalizeState(JSON.parse(savedValue));
      return copyState(memoryState);
    } catch (error) {
      return copyState(memoryState);
    }
  }

  function writeState(state) {
    memoryState = normalizeState(state);
    var wasSaved = false;
    try {
      localStorage.setItem(storageKey, JSON.stringify(memoryState));
      wasSaved = true;
    } catch (error) {
      wasSaved = false;
    }
    renderProgress(memoryState);
    return wasSaved;
  }

  function addUnique(list, value) {
    if (list.indexOf(value) === -1) {
      list.push(value);
    }
  }

  function completeModule(moduleId) {
    var state = readState();
    var normalizedId = String(moduleId);
    if (validModuleIds.indexOf(normalizedId) === -1) {
      return false;
    }
    addUnique(state.completedModules, normalizedId);
    return writeState(state);
  }

  function completeActivity(activityId) {
    var state = readState();
    addUnique(state.completedActivities, String(activityId));
    return writeState(state);
  }

  function saveQuizScore(score) {
    var normalizedScore = Math.min(100, Math.max(0, Math.round(Number(score))));
    if (!Number.isFinite(normalizedScore)) {
      return false;
    }
    var state = readState();
    state.quizAttempted = true;
    state.bestQuizScore = state.bestQuizScore === null
      ? normalizedScore
      : Math.max(state.bestQuizScore, normalizedScore);
    return writeState(state);
  }

  function resetProgress() {
    memoryState = createDefaultState();
    var wasReset = false;
    try {
      localStorage.removeItem(storageKey);
      wasReset = localStorage.getItem(storageKey) === null;
    } catch (error) {
      wasReset = false;
    }
    renderProgress(memoryState);
    return wasReset;
  }

  function renderProgress(providedState) {
    var state = providedState ? copyState(providedState) : readState();
    var completed = state.completedModules.length;
    var percentage = Math.min(100, Math.round((completed / validModuleIds.length) * 100));

    document.querySelectorAll("[data-progress-fill]").forEach(function (bar) {
      bar.style.width = percentage + "%";
      bar.parentElement.setAttribute("aria-valuenow", String(percentage));
    });

    document.querySelectorAll("[data-progress-text]").forEach(function (label) {
      label.textContent = completed + " de " + validModuleIds.length + " módulos";
    });

    document.querySelectorAll("[data-module-status]").forEach(function (status) {
      var isCompleted = state.completedModules.indexOf(status.dataset.moduleStatus) !== -1;
      status.textContent = isCompleted ? "Completado" : "Pendiente";
      status.classList.toggle("is-complete", isCompleted);
    });

    document.querySelectorAll("[data-best-score]").forEach(function (label) {
      label.textContent = state.quizAttempted ? state.bestQuizScore + "%" : "Sin intento";
    });
  }

  document.querySelectorAll("[data-complete-module]").forEach(function (button) {
    var initialState = readState();
    if (initialState.completedModules.indexOf(button.dataset.completeModule) !== -1) {
      button.textContent = "Módulo completado";
      button.disabled = true;
    }

    button.addEventListener("click", function () {
      var wasSaved = completeModule(button.dataset.completeModule);
      button.textContent = wasSaved ? "Módulo completado" : "Completado en esta sesión";
      button.disabled = true;

      var message = document.querySelector("[data-complete-message]");
      if (message) {
        message.textContent = wasSaved
          ? "Tu avance quedó guardado en este navegador."
          : "El módulo se completó, pero el navegador no permitió guardar el avance.";
        message.className = "feedback is-visible " + (wasSaved ? "is-correct" : "is-notice");
      }
    });
  });

  document.querySelectorAll("[data-reset-progress]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (window.confirm("¿Deseas borrar el progreso y la mejor puntuación guardados en este navegador?")) {
        var wasReset = resetProgress();
        var message = document.querySelector("[data-reset-message]");
        if (message) {
          message.textContent = wasReset
            ? "El progreso guardado fue restablecido."
            : "El progreso de esta sesión se restableció, pero no se pudo acceder al almacenamiento del navegador.";
          message.className = "feedback is-visible " + (wasReset ? "is-correct" : "is-notice");
        }
      }
    });
  });

  if (window.location.protocol === "file:") {
    document.querySelectorAll("[data-storage-note]").forEach(function (note) {
      note.hidden = false;
    });
  }

  window.CiberProgress = {
    completeActivity: completeActivity,
    completeModule: completeModule,
    saveQuizScore: saveQuizScore,
    getState: readState
  };

  renderProgress();
})();
