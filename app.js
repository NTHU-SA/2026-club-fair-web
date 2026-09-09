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
      title: "下一站，海盜船",
      description: "過關後，到學生會攤位出示兌換證明，就能搭海盜船。",
      icon: "ship",
      label: "BOARDING PASS",
    },
  ];
  function renderOnboarding() {
    const step = onboardingSteps[state.onboarding];
    element("onboarding-title").textContent = step.title;
    element("onboarding-description").textContent = step.description;
    element("onboarding-step").textContent = `0${state.onboarding + 1} / 03`;
    const tile = textNode("div", "onboarding-tile glass", "");
    tile.append(icon(step.icon), textNode("span", "", step.label));
    element("onboarding-art").replaceChildren(tile);
    element("onboarding-back").disabled = state.onboarding === 0;
    element("onboarding-next").querySelector("span").textContent =
      state.onboarding === 2 ? "開始挑題" : "下一步";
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
    const passed = state.status === "passed";
    const onboarding = state.status === "active" && state.onboarding < 3;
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
      element("pass-time").textContent = timestamp(state.completedAt);
      element("pass-code").textContent = state.proofCode;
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
      ? "確認答案，答對四題就能登船。"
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

  function celebratePass() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ticket = document.querySelector(".pass-ticket");
    ticket.classList.add("is-arriving");
    ticket.addEventListener("animationend", () => ticket.classList.remove("is-arriving"), { once: true });
    const confetti = document.createElement("div");
    confetti.className = "pass-confetti";
    confetti.setAttribute("aria-hidden", "true");
    const colors = ["#75507c", "#b081b7", "#d9c5dd", "#c6a16b"];
    for (let index = 0; index < 32; index++) {
      const piece = document.createElement("span");
      piece.style.setProperty("--x", `${Math.random() * 100}%`);
      piece.style.setProperty("--confetti-color", colors[index % colors.length]);
      piece.style.setProperty("--duration", `${1500 + Math.random() * 700}ms`);
      piece.style.setProperty("--delay", `${Math.random() * 180}ms`);
      piece.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
      piece.style.setProperty("--spin", `${Math.random() * 720 - 360}deg`);
      confetti.append(piece);
    }
    document.body.append(confetti);
    window.setTimeout(() => confetti.remove(), 2500);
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
      const wasActive = state.status === "active";
      state = store.submit();
      render();
      if (state.status === "passed") {
        window.scrollTo({ top: 0, behavior: "instant" });
        element("pass-title").focus({ preventScroll: true });
        if (wasActive) celebratePass();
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
      state = store.onboard(Math.min(3, state.onboarding + 1));
      render();
      if (state.onboarding === 3)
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
    if (event.key === globalThis.Quiz.STORAGE_KEY || event.key === null)
      safely(() => {
        state = store.load();
        render();
      });
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted)
      safely(() => {
        state = store.load();
        render();
      });
  });

  element("download-proof").addEventListener("click", () =>
    safely(() => {
      state = store.load();
      if (state.status !== "passed") {
        render();
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 1280;
      const context = canvas.getContext("2d");
      if (!context)
        throw new Error("此瀏覽器無法產生證明圖片，請直接出示過關畫面。");
      const background = context.createLinearGradient(0, 0, 1000, 1280);
      background.addColorStop(0, "#d6ebe7");
      background.addColorStop(0.6, "#f4f7f4");
      background.addColorStop(1, "#d9c5dd");
      context.fillStyle = background;
      context.fillRect(0, 0, 1000, 1280);
      context.fillStyle = "#ffffffaa";
      context.fillRect(64, 64, 872, 1152);
      context.fillStyle = "#213c38";
      context.textAlign = "center";
      context.font = '26px "Microsoft JhengHei", sans-serif';
      context.fillText("2026 社團博覽會", 500, 160);
      context.font = 'bold 60px "Microsoft JhengHei", sans-serif';
      context.fillText("海盜船兌換證明", 500, 300);
      context.font = "24px Bahnschrift, sans-serif";
      context.fillText("BOARDING PASS", 500, 355);
      context.font = "150px Bahnschrift, sans-serif";
      context.fillText(`${state.score} / 5`, 500, 570);
      context.font = '32px "Microsoft JhengHei", sans-serif';
      context.fillText("挑戰成功", 500, 640);
      context.fillStyle = "#5d716c";
      context.font = '26px "Microsoft JhengHei", sans-serif';
      context.fillText(timestamp(state.completedAt), 500, 770);
      context.font = "30px Bahnschrift, sans-serif";
      context.fillText(state.proofCode, 500, 830);
      context.strokeStyle = "#9db4a6";
      context.setLineDash([8, 8]);
      context.beginPath();
      context.moveTo(120, 910);
      context.lineTo(880, 910);
      context.stroke();
      context.fillStyle = "#213c38";
      context.font = 'bold 34px "Microsoft JhengHei", sans-serif';
      context.fillText("請至學生會攤位兌換海盜船", 500, 1010);
      context.font = '24px "Microsoft JhengHei", sans-serif';
      context.fillText("由現場工作人員核對", 500, 1070);
      context.font = '22px "Microsoft JhengHei", sans-serif';
      context.fillText("國立清華大學學生會", 500, 1160);
      const link = document.createElement("a");
      link.download = `${state.proofCode}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.append(link);
      link.click();
      link.remove();
      element("download-status").textContent =
        "證明圖片已產生；也可直接出示此畫面。";
    }),
  );

  safely(() => {
    if (!globalThis.Quiz || !Array.isArray(bank))
      throw new Error("題庫未能載入，請重新載入或聯絡學生會工作人員。");
    store = globalThis.Quiz.createStore(bank, localStorage);
    state = store.load();
    render();
    icons();
  });
})();
