(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ---------------------------------------------------------
     Шапка: закрыть крестиком и вернуть стрелочкой
     --------------------------------------------------------- */
  var header = document.getElementById("main-header");
  var closeBtn = document.querySelector(".header__close");
  var revealBtn = document.querySelector(".header-reveal");

  function hideHeader() {
    if (header) header.hidden = true;
    if (revealBtn) revealBtn.classList.add("header-reveal--visible");
  }

  function showHeader() {
    if (header) header.hidden = false;
    if (revealBtn) revealBtn.classList.remove("header-reveal--visible");
  }

  if (closeBtn) closeBtn.addEventListener("click", hideHeader);
  if (revealBtn) revealBtn.addEventListener("click", showHeader);

  /* ---------------------------------------------------------
     Плавная прокрутка к якорям
     --------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start"
      });
      history.pushState(null, "", id);
    });
  });

  /* ---------------------------------------------------------
     Баннер: плавное затухание при прокрутке
     --------------------------------------------------------- */
  var banner = document.querySelector(".banner");
  if (banner && !prefersReducedMotion) {
    var updateBanner = function () {
      var rect = banner.getBoundingClientRect();
      var h = rect.height || 1;
      var progress = -rect.top / h;
      progress = Math.max(0, Math.min(1, progress));
      banner.style.setProperty("--banner-fade", progress.toFixed(3));
    };

    var rafPending = false;
    var onScroll = function () {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(function () {
          updateBanner();
          rafPending = false;
        });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    updateBanner();
  }

  /* ---------------------------------------------------------
     Переключатель темы (день / ночь)
     --------------------------------------------------------- */
  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  var STORAGE_KEY = "kamchatka-theme";

  var getSaved = function () {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  };

  var saveTheme = function (theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
  };

  var getSystemTheme = function () {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  };

  var getCurrentTheme = function () {
    return root.getAttribute("data-theme") || getSystemTheme();
  };

  var updateToggle = function () {
    if (!toggle) return;
    var theme = getCurrentTheme();
    if (theme === "dark") {
      toggle.textContent = "☀️";
      toggle.setAttribute("aria-label", "Включить светлую тему");
    } else {
      toggle.textContent = "🌙";
      toggle.setAttribute("aria-label", "Включить тёмную тему");
    }
  };

  var applyTheme = function (theme) {
    if (theme === "dark" || theme === "light") {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
    updateToggle();
  };

  var saved = getSaved();
  if (saved) {
    applyTheme(saved);
  } else {
    applyTheme(null);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = getCurrentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      saveTheme(next);
    });
  }

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", function () {
      if (!getSaved()) {
        updateToggle();
      }
    });

  /* ---------------------------------------------------------
     Валидация формы анкеты (кастомная, на русском)
     --------------------------------------------------------- */
  var form = document.querySelector(".form");

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var phoneRe = /^\+7\d{10}$/;

  function setError(input, message) {
    var errorId = input.getAttribute("aria-describedby");
    var errorEl = errorId ? document.getElementById(errorId) : null;
    if (errorEl) errorEl.textContent = message || "";
    if (message) {
      input.classList.add("form__input--invalid");
      input.setAttribute("aria-invalid", "true");
    } else {
      input.classList.remove("form__input--invalid");
      input.removeAttribute("aria-invalid");
    }
  }

  function validateEmail() {
    var input = form.querySelector("#email");
    if (!input) return true;
    var value = input.value.trim();
    if (!value) {
      setError(input, "Введите электронную почту");
      return false;
    }
    if (!emailRe.test(value)) {
      setError(input, "Неверный формат почты. Пример: name@example.com");
      return false;
    }
    setError(input, "");
    return true;
  }

  function validatePhone() {
    var input = form.querySelector("#tel");
    if (!input) return true;
    var value = input.value.trim();
    if (!value) {
      setError(input, "");
      return true;
    }
    if (!phoneRe.test(value)) {
      setError(input, "Формат: +7 и 10 цифр, например +79161234567");
      return false;
    }
    setError(input, "");
    return true;
  }

  function validateDate() {
    var input = form.querySelector("#date");
    if (!input) return true;
    var value = input.value;
    if (!value) {
      setError(input, "Выберите дату поездки");
      return false;
    }
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var chosen = new Date(value + "T00:00:00");
    if (isNaN(chosen.getTime())) {
      setError(input, "Некорректная дата");
      return false;
    }
    if (chosen <= today) {
      setError(input, "Дата должна быть позже сегодняшнего дня");
      return false;
    }
    setError(input, "");
    return true;
  }

  function validateName() {
    var input = form.querySelector("#name");
    if (!input) return true;
    var value = input.value.trim();
    if (!value) {
      setError(input, "Введите имя");
      return false;
    }
    setError(input, "");
    return true;
  }

  /* ---------------------------------------------------------
     Оверлей успешной отправки (авто-закрытие через 2 секунды)
     --------------------------------------------------------- */
  var successOverlay = document.getElementById("success-overlay");
  var successClose = successOverlay
    ? successOverlay.querySelector(".success-overlay__close")
    : null;

  var successTimer = null;
  var SUCCESS_DURATION = 2000;

  function clearSuccessTimer() {
    if (successTimer) {
      clearTimeout(successTimer);
      successTimer = null;
    }
  }

  function showSuccess() {
    if (!successOverlay) return;
    clearSuccessTimer();
    successOverlay.hidden = false;
    if (successClose) successClose.focus();
    successTimer = setTimeout(hideSuccess, SUCCESS_DURATION);
  }

  function hideSuccess() {
    clearSuccessTimer();
    if (!successOverlay) return;
    successOverlay.hidden = true;
  }

  if (successClose) successClose.addEventListener("click", hideSuccess);

  if (successOverlay) {
    successOverlay.addEventListener("click", function (event) {
      if (event.target === successOverlay) hideSuccess();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (
      event.key === "Escape" &&
      successOverlay &&
      !successOverlay.hidden
    ) {
      hideSuccess();
    }
  });

  /* ---------------------------------------------------------
     Обработчики полей и submit
     --------------------------------------------------------- */
  if (form) {
    var emailInput = form.querySelector("#email");
    var telInput = form.querySelector("#tel");
    var dateInput = form.querySelector("#date");
    var nameInput = form.querySelector("#name");

    /* min для даты = сегодня + 1 день */
    if (dateInput) {
      var tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      var yyyy = tomorrow.getFullYear();
      var mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
      var dd = String(tomorrow.getDate()).padStart(2, "0");
      dateInput.setAttribute("min", yyyy + "-" + mm + "-" + dd);
    }

    if (emailInput) {
      emailInput.addEventListener("blur", validateEmail);
      emailInput.addEventListener("input", function () {
        if (emailInput.classList.contains("form__input--invalid")) validateEmail();
      });
    }
    if (telInput) {
      telInput.addEventListener("blur", validatePhone);
      telInput.addEventListener("input", function () {
        if (telInput.classList.contains("form__input--invalid")) validatePhone();
      });
    }
    if (dateInput) {
      dateInput.addEventListener("blur", validateDate);
      dateInput.addEventListener("change", validateDate);
    }
    if (nameInput) {
      nameInput.addEventListener("blur", validateName);
      nameInput.addEventListener("input", function () {
        if (nameInput.classList.contains("form__input--invalid")) validateName();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var ok = true;
      if (!validateEmail()) ok = false;
      if (!validatePhone()) ok = false;
      if (!validateDate()) ok = false;
      if (!validateName()) ok = false;

      if (!ok) {
        var firstInvalid = form.querySelector(".form__input--invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      showSuccess();
      form.reset();
    });
  }
})();