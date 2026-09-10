(function () {
  "use strict";
  const element = (id) => document.getElementById(id);
  const bank = globalThis.QUESTION_BANK;
  const booths = globalThis.BOOTH_BANK || [];
  let store;
  let state;
  let renderedId;
  let suppressClick = false;
  const retryDialog = element("retry-dialog");
  const mapDialog = element("map-dialog");
  const resetDialog = element("reset-dialog");
  let ticketAttempt;

  function icons() {
    globalThis.lucide?.createIcons({ attrs: { "aria-hidden": "true" } });
  }
  function icon(name, className = "") {
    const node = document.createElement("i");
    node.dataset.lucide = name;
    node.className = className;
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  function textNode(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }
  function timestamp(value) {
    return new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date(value));
  }
  function boothFor(club) {
    return booths.find(
      (booth) => booth.club === club || booth.aliases.includes(club),
    );
  }
  function locationLabel(booth) {
    return booth?.locations.length
      ? booth.locations.map((location) => location.label).join(" · ")
      : "待確認";
  }
  function renderBooths() {
    const query = element("booth-search").value.trim().toLocaleLowerCase();
    const matches = booths.filter((booth) =>
      [
        booth.club,
        ...booth.aliases,
        ...booth.locations.map((location) => location.label),
      ].some((text) => text.toLocaleLowerCase().includes(query)),
    );
    matches.sort((first, second) => {
      const firstLocation =
        first.locations.find((location) => location.kind === "booth") ||
        first.locations[0];
      const secondLocation =
        second.locations.find((location) => location.kind === "booth") ||
        second.locations[0];
      if (!firstLocation || !secondLocation)
        return Number(Boolean(secondLocation)) - Number(Boolean(firstLocation));
      return (
        firstLocation.zone.localeCompare(secondLocation.zone) ||
        Number(firstLocation.code.slice(1)) -
          Number(secondLocation.code.slice(1))
      );
    });
    const rows = matches.map((booth) => {
      const row = document.createElement("li");
      row.append(
        textNode("span", "booth-club", booth.club),
        textNode("span", "booth-location", locationLabel(booth)),
      );
      return row;
    });
    element("booth-list").replaceChildren(...rows);
    element("booth-count").textContent = `${matches.length} 個社團`;
    element("booth-empty").hidden = matches.length > 0;
  }
  function showError(error) {
    for (const dialog of [retryDialog, mapDialog, resetDialog])
      if (dialog.open) dialog.close();
    element("quiz-view").hidden = true;
    element("onboarding-view").hidden = true;
    element("pass-view").hidden = true;
    element("redeemed-view").hidden = true;
    element("error-view").hidden = false;
    element("error-message").textContent =
      error.message || "發生未預期的錯誤，請重新載入。";
    element("reset-button").hidden = !store;
    icons();
    element("error-title").focus();
  }
  function safely(action) {
    try {
      action();
    } catch (error) {
      showError(error);
    }
  }

  function buildQuestions() {
    const fragment = document.createDocumentFragment();
    const navigation = document.createDocumentFragment();
    const reviewing = state.questionIds.length === 5;
    const visibleIds = reviewing ? state.questionIds : [state.deck[0]];
    visibleIds.forEach((id, index) => {
      const question = bank.find((entry) => entry.id === id);
      const fieldset = document.createElement("fieldset");
      fieldset.className = "question-card glass";
      fieldset.id = `question-${id}`;
      const legend = document.createElement("legend");
      const meta = document.createElement("span");
      meta.className = "question-meta";
      meta.append(
        textNode(
          "span",
          "question-index",
          reviewing
            ? `已選 ${String(index + 1).padStart(2, "0")}`
            : `第 ${state.questionIds.length + 1} / 5 題`,
        ),
      );
      const booth = boothFor(question.club);
      const club = textNode(
        "span",
        "club-name",
        question.club === "譚帆安"
          ? booth?.club || question.club
          : question.club,
      );
      club.prepend(icon("flag"));
      const clubInfo = document.createElement("span");
      clubInfo.className = "club-info";
      clubInfo.append(club);
      if (booth) {
        const location = textNode(
          "span",
          "question-location",
          locationLabel(booth),
        );
        location.prepend(icon("map-pin"));
        clubInfo.append(location);
      }
      meta.append(clubInfo);
      legend.append(
        meta,
        textNode("span", "question-title", question.question),
      );
      fieldset.append(legend);
      const options = document.createElement("div");
      options.className = "options";
      question.options.forEach((option) => {
        const label = document.createElement("label");
        label.className = "option";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = id;
        input.value = option.id;
        input.required = true;
        label.append(
          input,
          textNode("span", "option-letter", option.id),
          textNode("span", "option-text", option.text),
          icon("check", "option-check"),
        );
        options.append(label);
      });
      fieldset.append(options);
      if (!reviewing) enableSwipe(fieldset, id);
      fragment.append(fieldset);
      const jump = textNode(
        "a",
        "question-jump",
        String(index + 1).padStart(2, "0"),
      );
      jump.href = `#question-${id}`;
      jump.dataset.questionId = id;
      jump.addEventListener("click", (event) => {
        event.preventDefault();
        const firstInput =
          fieldset.querySelector("input:checked") ||
          fieldset.querySelector("input");
        firstInput.focus({ preventScroll: true });
        fieldset.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
          block: "start",
        });
      });
      navigation.append(jump);
    });
    element("questions").replaceChildren(fragment);
    element("question-nav").replaceChildren(navigation);
    renderedId = `${state.id}:${reviewing ? "review" : state.deck[0]}`;
    icons();
  }

  function enableSwipe(card, id) {
    let gesture;
    card.classList.add("swipe-card");
    card.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      gesture = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        horizontal: false,
      };
    });
    card.addEventListener("pointermove", (event) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const deltaX = event.clientX - gesture.startX;
      const deltaY = event.clientY - gesture.startY;
      if (
        Math.abs(deltaY) > 16 &&
        !gesture.horizontal &&
        Math.abs(deltaY) > Math.abs(deltaX)
      ) {
        gesture = null;
        return;
      }
      if (Math.abs(deltaX) > 14 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
        gesture.horizontal = true;
        card.setPointerCapture(event.pointerId);
        card.style.transform = `translateX(${Math.max(-130, Math.min(130, deltaX))}px) rotate(${Math.max(-7, Math.min(7, deltaX / 24))}deg)`;
        card.classList.add("dragging");
      }
    });
    const release = (event) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const swipe =
        event.type === "pointerup" &&
        gesture.horizontal &&
        Math.abs(event.clientX - gesture.startX) >= 80;
      suppressClick = gesture.horizontal && event.type === "pointerup";
      gesture = null;
      card.style.transform = "";
      card.classList.remove("dragging");
      if (card.hasPointerCapture(event.pointerId))
        card.releasePointerCapture(event.pointerId);
      if (swipe)
        safely(() => {
          state = store.skip(id);
          render();
          announceCard();
        });
    };
    card.addEventListener("pointerup", release);
    card.addEventListener("pointercancel", release);
  }

  element("quiz-form").addEventListener(
    "pointerdown",
    () => {
      suppressClick = false;
    },
    true,
  );
  element("quiz-form").addEventListener(
    "click",
    (event) => {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        suppressClick = false;
      }
    },
    true,
  );

  const onboardingSteps = [
    {
      title: "挑你想答的五題",
      description: "左右滑掉不想答的題，或按「換一題」。",
      icon: "layers",
      label: "40 選 5",
    },
    {
      title: "答對四題，就過關",
      description: "選好答案，按「收下這題」。湊滿五題後，確認答案再交卷。",
      icon: "badge-check",
      label: "4 / 5",
    },
    {
      title: "留下你的學號",
      description: "每個學號限兌換一次，工作人員將核對學生證。",
      icon: "contact-round",
      label: "STUDENT ID",
    },
    {
      title: "下一站，海盜船",
      description:
        "過關後領取 QR Code，請至學生會攤位，由工作人員掃碼核銷後搭海盜船。",
      icon: "ship",
      label: "BOARDING PASS",
    },
    {
      title: "關注學生會 IG",
      description:
        "海盜船可能視天候或排隊人數調整，最新消息請關注學生會 Instagram！",
      icon: "instagram",
      label: "@nthu_sa",
    },
  ];
  function renderOnboarding() {
    const step = onboardingSteps[state.onboarding];
    element("onboarding-title").textContent = step.title;
    element("onboarding-description").textContent = step.description;
    element("onboarding-step").textContent =
      `0${state.onboarding + 1} / 0${onboardingSteps.length}`;
    element("student-fields").hidden = state.onboarding !== 2;
    element("student-id").value = state.studentId || "";
    element("onboarding-instagram").hidden = state.onboarding !== 4;
    const tile = textNode("div", "onboarding-tile glass", "");
    tile.append(icon(step.icon), textNode("span", "", step.label));
    element("onboarding-art").replaceChildren(tile);
    element("onboarding-back").disabled = state.onboarding === 0;
    element("onboarding-next").querySelector("span").textContent =
      state.onboarding === onboardingSteps.length - 1 ? "開始挑題" : "下一步";
    document
      .querySelectorAll(".onboarding-dots span")
      .forEach((dot, index) =>
        dot.classList.toggle("current", index === state.onboarding),
      );
    icons();
  }
  function announceCard() {
    element("card-announcement").textContent =
      state.questionIds.length === 5
        ? "五題已收齊，可以確認答案後交卷。"
        : `已收下 ${state.questionIds.length} 題。下一張：${bank.find((question) => question.id === state.deck[0]).question}`;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (document.activeElement === document.body)
      element("main").focus({ preventScroll: true });
  }

  function render() {
    element("error-view").hidden = true;
    element("redeemed-view").hidden = Boolean(state);
    if (!state) {
      element("ticket-panel").hidden = true;
      element("ticket-button").setAttribute("aria-expanded", "false");
      element("redeemed-title").textContent = "本機紀錄已清除";
      element("redeemed-description").textContent =
        "此頁面已無有效過關紀錄，請洽工作人員。";
      for (const dialog of [retryDialog, mapDialog, resetDialog])
        if (dialog.open) dialog.close();
      element("onboarding-view").hidden = true;
      element("quiz-view").hidden = true;
      element("pass-view").hidden = true;
      element("redeemed-title").focus({ preventScroll: true });
      return;
    }
    const passed = state.status === "passed";
    if (ticketAttempt && (state.id !== ticketAttempt || !passed)) {
      element("ticket-panel").hidden = true;
      element("ticket-button").setAttribute("aria-expanded", "false");
      element("ticket-qr").replaceChildren();
      element("ticket-qr").hidden = true;
      element("ticket-staff-link").hidden = true;
      element("ticket-staff-link").removeAttribute("href");
      ticketAttempt = undefined;
    }
    const onboarding =
      state.status === "active" &&
      state.onboarding < globalThis.Quiz.ONBOARDING_COUNT;
    element("onboarding-view").hidden = !onboarding;
    element("quiz-view").hidden = passed || onboarding;
    element("pass-view").hidden = !passed;
    if (onboarding) {
      renderOnboarding();
      return;
    }
    if (passed) {
      if (retryDialog.open) retryDialog.close();
      element("pass-score").textContent = state.score;
      element("pass-student-number").textContent = state.studentId || "未填寫";
      element("pass-time").textContent = timestamp(state.completedAt);
      element("pass-code").textContent = state.proofCode;
      const configured = ticketConfigured();
      element("pass-student-fields").hidden =
        !configured || Boolean(state.studentId);
      element("pass-student-id").required = configured && !state.studentId;
      if (!configured) {
        element("ticket-qr").replaceChildren();
        element("ticket-qr").hidden = true;
        element("ticket-staff-link").hidden = true;
        element("ticket-staff-link").removeAttribute("href");
      }
      element("ticket-status").textContent = configured
        ? "請由工作人員掃碼後核銷；兌換結果以系統顯示為準。"
        : "線上核銷尚未啟用，請洽學生會工作人員。";
      return;
    }
    const reviewing = state.questionIds.length === 5;
    if (renderedId !== `${state.id}:${reviewing ? "review" : state.deck[0]}`)
      buildQuestions();
    element("questions").classList.toggle("reviewing", reviewing);
    element("card-actions").hidden = reviewing;
    element("review-actions").hidden = !reviewing;
    element("keep-button").disabled = !state.draft;
    element("skip-button").disabled = state.status !== "active";
    element("page-title").textContent = reviewing
      ? "五題，準備好囉"
      : "想上船，先答題";
    element("quiz-intro").textContent = reviewing
      ? "確認答案，答對四題就能登船！"
      : "選你想答的，其他下次見！";
    const answered = Object.keys(state.answers).length;
    element("answered-count").textContent = String(answered).padStart(2, "0");
    element("quiz-progress").value = answered;
    element("quiz-progress").textContent = `${answered} / 5`;
    element("attempt-label").textContent = `第 ${state.attempt} 次挑戰`;
    element("progress-label").textContent =
      answered === 5 ? "五題已收齊" : `還差 ${5 - answered} 題`;
    element("questions")
      .querySelectorAll("input")
      .forEach((input) => {
        input.checked =
          (reviewing ? state.answers[input.name] : state.draft) === input.value;
        input.disabled = state.status !== "active";
      });
    element("question-nav")
      .querySelectorAll("a")
      .forEach((jump, index) => {
        const completed = Boolean(state.answers[jump.dataset.questionId]);
        jump.classList.toggle("answered", completed);
        jump.setAttribute(
          "aria-label",
          `第 ${index + 1} 題，${completed ? "已作答" : "未作答"}`,
        );
      });
    const failed = state.status === "failed";
    element("submit-button").disabled = !failed && answered !== 5;
    element("submit-button").querySelector("span").textContent = failed
      ? "再試一次"
      : "送出答案";
    element("submit-label").textContent = failed
      ? `本次答對 ${state.score} 題，尚未過關`
      : answered === 5
        ? "準備好了，送出挑戰！"
        : "完成五題，就能交卷";
    element("submit-detail").textContent = failed
      ? "答對 4 題即可兌換海盜船"
      : answered === 5
        ? "送出後將計算本次成績"
        : `已完成 ${answered} / 5 題`;
    if (failed) {
      element("failed-score").textContent = state.score;
      if (!retryDialog.open) retryDialog.showModal();
    } else if (retryDialog.open) retryDialog.close();
  }

  element("quiz-form").addEventListener("change", (event) =>
    safely(() => {
      if (!event.target.matches('input[type="radio"]')) return;
      state = store.answer(event.target.name, event.target.value);
      render();
    }),
  );
  element("quiz-form").addEventListener("submit", (event) => {
    event.preventDefault();
    safely(() => {
      if (state.questionIds.length < 5) {
        state = store.keep(state.deck[0]);
        render();
        announceCard();
        return;
      }
      state = store.submit();
      render();
      if (state.status === "passed") {
        window.scrollTo({ top: 0, behavior: "instant" });
        element("pass-title").focus({ preventScroll: true });
      }
    });
  });
  element("skip-button").addEventListener("click", () =>
    safely(() => {
      state = store.skip(state.deck[0]);
      render();
      announceCard();
    }),
  );
  element("onboarding-next").addEventListener("click", () =>
    safely(() => {
      if (state.onboarding === 2) {
        if (!element("student-id").reportValidity()) return;
        state = store.identify(element("student-id").value);
      }
      if (state.onboarding === 3 && !state.studentId) {
        state = store.onboard(2);
        render();
        return;
      }
      state = store.onboard(
        Math.min(globalThis.Quiz.ONBOARDING_COUNT, state.onboarding + 1),
      );
      render();
      if (state.onboarding === globalThis.Quiz.ONBOARDING_COUNT)
        element("main").focus({ preventScroll: true });
    }),
  );
  element("onboarding-back").addEventListener("click", () =>
    safely(() => {
      state = store.onboard(Math.max(0, state.onboarding - 1));
      render();
    }),
  );
  element("show-onboarding").addEventListener("click", () =>
    safely(() => {
      state = store.onboard(0);
      render();
    }),
  );
  element("retry-button").addEventListener("click", () =>
    safely(() => {
      state = store.retry();
      retryDialog.close();
      render();
      window.scrollTo({ top: 0, behavior: "instant" });
      element("main").focus({ preventScroll: true });
    }),
  );
  element("later-button").addEventListener("click", () => retryDialog.close());
  document.querySelectorAll("[data-open-map]").forEach((button) =>
    button.addEventListener("click", () => {
      renderBooths();
      mapDialog.showModal();
    }),
  );
  element("booth-search").addEventListener("input", renderBooths);
  document
    .querySelector("[data-close-map]")
    .addEventListener("click", () => mapDialog.close());
  element("reload-button").addEventListener("click", () => location.reload());
  element("reset-button").addEventListener("click", () =>
    resetDialog.showModal(),
  );
  element("cancel-reset").addEventListener("click", () => resetDialog.close());
  function ticketConfigured() {
    const url = globalThis.CLUB_FAIR_CONFIG?.redemptionUrl || "";
    const key = globalThis.CLUB_FAIR_CONFIG?.qrKey || "";
    return (
      /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
        url,
      ) &&
      typeof key === "string" &&
      key.length > 0 &&
      key.length <= 128
    );
  }
  function generateTicket() {
    try {
      state = store.load();
      if (!state || state.status !== "passed" || !ticketConfigured()) {
        render();
        return;
      }
      if (!state.studentId) {
        if (!element("pass-student-id").reportValidity()) {
          return;
        }
        state = store.identify(element("pass-student-id").value);
      }
      const url = new URL(globalThis.CLUB_FAIR_CONFIG.redemptionUrl);
      url.searchParams.set("studentId", state.studentId);
      url.searchParams.set("key", globalThis.CLUB_FAIR_CONFIG.qrKey);
      const qr = globalThis.qrcode(0, "M");
      qr.addData(url.href);
      qr.make();
      element("ticket-qr").innerHTML = qr.createSvgTag({
        cellSize: 4,
        margin: 16,
        scalable: true,
      });
      element("ticket-qr").hidden = false;
      element("ticket-staff-link").href = url.href;
      element("ticket-staff-link").hidden = false;
      ticketAttempt = state.id;
      render();
    } catch (error) {
      element("ticket-qr").hidden = true;
      element("ticket-staff-link").hidden = true;
      element("ticket-status").textContent =
        error.message || "無法產生 QR Code，請稍後再試。";
    }
  }
  element("ticket-button").addEventListener("click", () => {
    if (!element("ticket-panel").hidden) {
      element("ticket-panel").hidden = true;
      element("ticket-button").setAttribute("aria-expanded", "false");
      return;
    }
    safely(() => {
      state = store.load();
      render();
      if (!state || state.status !== "passed") return;
      ticketAttempt = state.id;
      element("ticket-panel").hidden = false;
      element("ticket-button").setAttribute("aria-expanded", "true");
      if (ticketConfigured() && state.studentId) generateTicket();
    });
  });
  element("ticket-form").addEventListener("submit", (event) => {
    event.preventDefault();
    generateTicket();
  });
  for (const dialog of [retryDialog, mapDialog, resetDialog]) {
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dialog.close();
      }
    });
  }
  element("confirm-reset").addEventListener("click", () =>
    safely(() => {
      state = store.reset();
      resetDialog.close();
      render();
    }),
  );
  window.addEventListener("storage", (event) => {
    if (
      event.storageArea === localStorage &&
      (event.key === globalThis.Quiz.STORAGE_KEY || event.key === null)
    )
      safely(() => {
        state =
          localStorage.getItem(globalThis.Quiz.STORAGE_KEY) === null
            ? null
            : store.load();
        render();
      });
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted)
      safely(() => {
        state =
          localStorage.getItem(globalThis.Quiz.STORAGE_KEY) === null
            ? null
            : store.load();
        render();
      });
  });

  safely(() => {
    if (!globalThis.Quiz || !Array.isArray(bank))
      throw new Error("題庫未能載入，請重新載入或聯絡學生會工作人員。");
    store = globalThis.Quiz.createStore(bank, localStorage);
    state = store.load();
    render();
    icons();
  });
})();
