(function () {
  "use strict";

  const STORAGE_KEY = "nthusa-club-fair-2026-v1";
  const QUESTION_COUNT = 5;
  const PASS_SCORE = 4;

  function randomIndex(limit) {
    const range = 0x100000000;
    const ceiling = range - (range % limit);
    const buffer = new Uint32Array(1);
    do {
      crypto.getRandomValues(buffer);
    } while (buffer[0] >= ceiling);
    return buffer[0] % limit;
  }

  function identifier() {
    const bytes = new Uint8Array(10);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
  }

  // Uppercase base32 preserves all 48 bits and avoids I/L/O/U ambiguity.
  const SERIAL_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const LEGACY_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

  function compactCode(id) {
    let value = BigInt(`0x${id.slice(0, 12)}`);
    let code = "";
    for (let index = 0; index < 10; index++) {
      code = SERIAL_ALPHABET[Number(value & 31n)] + code;
      value >>= 5n;
    }
    return code;
  }

  function displayCode(code) {
    if (/^SA26-[0-9A-F]{12}$/.test(code)) return compactCode(code.slice(5));
    if (/^[A-Za-z0-9_-]{8}$/.test(code)) {
      let value = 0n;
      for (const character of code) value = (value << 6n) | BigInt(LEGACY_ALPHABET.indexOf(character));
      return compactCode(value.toString(16).padStart(12, "0"));
    }
    return code;
  }

  function createStore(bank, storage) {
    if (
      bank.length !== 40 ||
      new Set(bank.map((question) => question.id)).size !== 40
    ) {
      throw new Error("題庫載入異常，請聯絡學生會工作人員。");
    }
    const questionsById = new Map(
      bank.map((question) => [question.id, question]),
    );

    function score(state) {
      return state.questionIds.filter(
        (id) => state.answers[id] === questionsById.get(id).answer,
      ).length;
    }

    function validate(state) {
      const valid =
        state &&
        [1, 2].includes(state.version) &&
        typeof state.id === "string" &&
        Number.isInteger(state.attempt) &&
        state.attempt > 0 &&
        Array.isArray(state.questionIds) &&
        state.questionIds.length <= QUESTION_COUNT &&
        new Set(state.questionIds).size === state.questionIds.length &&
        state.questionIds.every((id) => questionsById.has(id)) &&
        state.answers &&
        typeof state.answers === "object" &&
        !Array.isArray(state.answers) &&
        Object.entries(state.answers).every(
          ([id, answer]) =>
            state.questionIds.includes(id) &&
            questionsById
              .get(id)
              .options.some((option) => option.id === answer),
        ) &&
        ["active", "failed", "passed"].includes(state.status) &&
        Number.isFinite(Date.parse(state.startedAt));
      if (!valid)
        throw new Error(
          "這個瀏覽器的闖關紀錄無法讀取。請聯絡攤位工作人員，或確認後重設紀錄。",
        );
      if (state.version === 1 && state.questionIds.length !== QUESTION_COUNT)
        throw new Error("舊版闖關紀錄不完整。");
      if (state.version === 2) {
        const deckValid =
          Array.isArray(state.deck) &&
          state.deck.length + state.questionIds.length === bank.length &&
          new Set([...state.deck, ...state.questionIds]).size === bank.length &&
          state.deck.every((id) => questionsById.has(id)) &&
          Object.keys(state.answers).length === state.questionIds.length &&
          Number.isInteger(state.onboarding) &&
          state.onboarding >= 0 &&
          state.onboarding <= 3 &&
          (state.draft === null ||
            (state.questionIds.length < QUESTION_COUNT &&
              questionsById
                .get(state.deck[0])
                ?.options.some((option) => option.id === state.draft)));
        if (!deckValid)
          throw new Error("題卡進度不完整，請聯絡學生會工作人員。");
      }
      if (state.status !== "active") {
        if (
          Object.keys(state.answers).length !== QUESTION_COUNT ||
          !Number.isFinite(Date.parse(state.completedAt)) ||
          state.score !== score(state) ||
          (state.status === "passed") !== state.score >= PASS_SCORE ||
          (state.status === "passed" &&
            state.proofCode !== `SA26-${state.id.slice(0, 12)}` &&
            (typeof state.proofCode !== "string" || displayCode(state.proofCode) !== compactCode(state.id)))
        ) {
          throw new Error("闖關結果不完整，請聯絡攤位工作人員。");
        }
      }
      return state;
    }

    function read() {
      let raw;
      try {
        raw = storage.getItem(STORAGE_KEY);
      } catch {
        throw new Error("瀏覽器無法讀取儲存空間。請允許網站儲存資料後重試。");
      }
      if (raw === null) return null;
      let state;
      try {
        state = JSON.parse(raw);
      } catch {
        throw new Error(
          "闖關紀錄已損毀。請聯絡攤位工作人員，或確認後重設紀錄。",
        );
      }
      validate(state);
      if (state.version === 1) {
        const selected = state.questionIds.filter((id) => state.answers[id]);
        const remaining = state.questionIds.filter((id) => !state.answers[id]);
        const extras = shuffledIds().filter(
          (id) => !state.questionIds.includes(id),
        );
        return save({
          ...state,
          version: 2,
          questionIds: selected,
          deck: [...remaining, ...extras],
          draft: null,
          onboarding: 0,
        });
      }
      return state;
    }

    function save(state) {
      validate(state);
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        throw new Error(
          "無法保存闖關紀錄。請確認瀏覽器允許儲存資料，並有足夠空間後重試。",
        );
      }
      return state;
    }

    function shuffledIds() {
      const ids = bank.map((question) => question.id);
      for (let remaining = ids.length - 1; remaining > 0; remaining--) {
        const selected = randomIndex(remaining + 1);
        [ids[remaining], ids[selected]] = [ids[selected], ids[remaining]];
      }
      return ids;
    }

    function draw(attempt, onboarding = 0) {
      return save({
        version: 2,
        id: identifier(),
        attempt,
        questionIds: [],
        deck: shuffledIds(),
        draft: null,
        onboarding,
        answers: {},
        status: "active",
        startedAt: new Date().toISOString(),
      });
    }

    function requireState() {
      const state = read();
      if (!state) throw new Error("找不到本次紀錄，請重新載入頁面。");
      return state;
    }

    return {
      load() {
        return read() || draw(1);
      },
      onboard(step) {
        const state = requireState();
        if (state.status !== "active") return state;
        if (!Number.isInteger(step) || step < 0 || step > 3)
          throw new Error("無效的教學步驟。");
        state.onboarding = step;
        return save(state);
      },
      answer(id, optionId) {
        const state = requireState();
        if (state.status !== "active") return state;
        if (
          (id !== state.deck[0] && !state.questionIds.includes(id)) ||
          (id === state.deck[0] &&
            state.questionIds.length === QUESTION_COUNT) ||
          !questionsById
            .get(id)
            .options.some((option) => option.id === optionId)
        ) {
          throw new Error("無效的題目或選項。");
        }
        if (state.questionIds.includes(id)) state.answers[id] = optionId;
        else state.draft = optionId;
        return save(state);
      },
      keep(id) {
        const state = requireState();
        if (
          state.status !== "active" ||
          state.questionIds.length === QUESTION_COUNT
        )
          return state;
        if (id !== state.deck[0] || !state.draft)
          throw new Error("請先選擇這張題卡的答案。");
        state.questionIds.push(state.deck.shift());
        state.answers[id] = state.draft;
        state.draft = null;
        return save(state);
      },
      skip(id) {
        const state = requireState();
        if (
          state.status !== "active" ||
          state.questionIds.length === QUESTION_COUNT
        )
          return state;
        if (id !== state.deck[0]) throw new Error("題卡已更新，請重新確認。");
        state.deck.push(state.deck.shift());
        state.draft = null;
        return save(state);
      },
      submit() {
        const state = requireState();
        if (state.status !== "active") return state;
        if (Object.keys(state.answers).length !== QUESTION_COUNT)
          throw new Error("請完成全部五題後再送出。");
        state.score = score(state);
        state.status = state.score >= PASS_SCORE ? "passed" : "failed";
        state.completedAt = new Date().toISOString();
        if (state.status === "passed")
          state.proofCode = compactCode(state.id);
        return save(state);
      },
      retry() {
        const state = requireState();
        if (state.status !== "failed") return state;
        return draw(state.attempt + 1, 3);
      },
      reset() {
        try {
          storage.removeItem(STORAGE_KEY);
        } catch {
          throw new Error("無法重設儲存空間，請檢查瀏覽器設定。");
        }
        return draw(1);
      },
    };
  }

  globalThis.Quiz = Object.freeze({
    createStore,
    displayCode,
    STORAGE_KEY,
    QUESTION_COUNT,
    PASS_SCORE,
  });
})();
