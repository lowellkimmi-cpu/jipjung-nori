/* 누가 뭐 해요? (문장만들기) — 말·언어 방
   위의 그림 줄 [누구][하는 일][무엇]을 보고, 낱말 카드를 눌러 빈 칸을 순서대로 채워 "토끼가 딸기를 먹어요" 같은 말을 만들어요.
   다 만들면 말풍선에 문장이 나오고, 아이나 어른이 "말했어요"(또는 작은 "다음")를 눌러요. 말소리는 듣지도 가리지도 않아요.
   - 지금 칸에 맞지 않는 카드를 누르면 그 카드만 잠깐 흐려지고 "다른 카드를 찾아 봐요" (빨간 X·흔들기 없음)
   - 7단계는 거꾸로: 글자 문장(+소리)을 보고 그림 줄 3개 중 고르기. 8단계는 정답 없이 마음대로.
   - 낱말 그림은 core.js 의 JN.WORDS / JN.wordArt, 조사는 JN.josa, 소리는 JN.speak (기기 안 음성만).
   - 조개 상자(수집, 보충 기획 3-2, 2026-11-29): 한 판(문장 5개)을 끝까지 하면 상자에 조개껍데기가 정해진 순서대로 하나씩 들어가요(무작위 아님, 12개).
     잘못 누른 횟수와 상관없이 1개(벌 없음, 8단계 '마음대로'·'다음'만 눌러도). 12개가 다 모이면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '조개 상자 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.shells, 바깥으로 보내지 않아요). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, shuffle = U.shuffle, pick = U.pick, josa = U.josa, TX = JN.t;   // TX: 화면 글자는 lang/ko.js 에서 (T 는 아래 시간 표)
  /* 문장 만들기의 낱말(동물·하는 일·상태)과 조사 규칙은 놀이 내용(한국어 문법)이라 코드에 둬요. 단추·안내·칸 이름만 언어 파일에 있어요. */
  const ANIMALS = ["강아지", "고양이", "토끼", "곰", "오리", "코끼리"];
  const STATES = [{ w: "자요", face: "쉬어요" }, { w: "웃어요", face: "웃음" }, { w: "놀라요", face: "놀람" }, { w: "응원해요", face: "응원" }];
  /* 하는 일과 어울리는 무엇 (짝이 맞는 것만 문제로 내요) */
  const VERBS = { 먹어요: ["과일"], 타요: ["탈것"], 좋아해요: ["과일", "꽃", "곤충", "탈것"], 봐요: ["꽃", "곤충", "탈것"] };
  const STAGES = [
    { id: "s1", name: TX("g.sentence.s1"), type: "state", n: 2, states: ["자요", "웃어요"] },
    { id: "s2", name: TX("g.sentence.s2"), type: "state", n: 3, states: ["자요", "웃어요", "놀라요", "응원해요"] },
    { id: "s3", name: TX("g.sentence.s3"), type: "act", n: 3, verbs: ["먹어요"], fixVerb: true },
    { id: "s4", name: TX("g.sentence.s4"), type: "act", n: 3, verbs: ["먹어요", "타요"] },
    { id: "s5", name: TX("g.sentence.s5"), type: "act", n: 4, verbs: ["먹어요", "타요", "좋아해요", "봐요"] },
    { id: "s6", name: TX("g.sentence.s6"), type: "two", n: 3, verbs: ["먹어요", "타요", "좋아해요"] },
    { id: "s7", name: TX("g.sentence.s7"), type: "read", n: 3, verbs: ["먹어요", "타요", "좋아해요", "봐요"] },
    { id: "s8", name: TX("g.sentence.s8"), type: "free", n: 4 },
  ];
  const PER_GAME = 5, T = { okMs: 700, missMs: 1200 };
  const art = {
    who: (w) => Art.animal(w, { face: "웃음", label: w }),
    what: (w) => JN.wordArt(w),
    verb: (v) => Art.action(v, { label: v }),
    state: (s) => Art.face(STATES.find((x) => x.w === s).face, { label: s }),
  };
  /* 조개 상자 12개 (정해진 순서): 무늬 4가지 × 색 3가지. 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·책장·카드첩…)과 겹치지 않게 '조개껍데기'예요. 얼굴·글자 없음 */
  const C = Art.COLORS, INK = Art.INK || "#4A3F37", WH = C.white || "#FFFDF7";
  const SH_MAX = 12;
  const SH_COLORS = [C.pink || "#EF9D8D", C.honey || "#F0AE45", C.sky || "#82ADD3"];
  const SH_PATH = "M30 50 Q14 49 8 34 Q4 20 14 12 Q22 6 30 6 Q38 6 46 12 Q56 20 52 34 Q46 49 30 50 Z";
  const SH_HINGE = "M23 48 H37 L35 55 H25 Z";
  function shellBody(i) {
    const c = SH_COLORS[Math.floor(i / 4) % 3], pat = i % 4;
    let b = `<path d="${SH_HINGE}" fill="${c}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    b += `<path d="${SH_PATH}" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (pat === 1) b += `<path d="M30 47 L30 10 M30 47 L19 13 M30 47 L41 13 M30 47 L11 24 M30 47 L49 24" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;   // 골
    else if (pat === 2) b += `<circle cx="22" cy="22" r="3" fill="${WH}"/><circle cx="38" cy="22" r="3" fill="${WH}"/><circle cx="30" cy="32" r="3" fill="${WH}"/><circle cx="20" cy="36" r="2.4" fill="${WH}"/><circle cx="40" cy="36" r="2.4" fill="${WH}"/>`;   // 점
    else if (pat === 3) b += `<path d="M10 28 Q30 18 50 28 M13 38 Q30 30 47 38" stroke="${WH}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;   // 띠
    return b;
  }
  const shellSvg = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true">${shellBody(i)}</svg>`;
  /* 조개 상자 그림 (가로 260 × 세로 200): 모래 깔린 상자, 4칸 × 3줄 정해진 자리 */
  function boxSvg() {
    let b = `<rect x="4" y="4" width="252" height="192" rx="12" fill="${C.brown || "#A3734F"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<rect x="12" y="12" width="236" height="176" rx="8" fill="${C.sand || "#DDBE8E"}" stroke="${INK}" stroke-width="1.6"/>`;
    for (let i = 0; i < SH_MAX; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 18 + col * 58, y = 16 + row * 58;
      b += `<g transform="translate(${x} ${y}) scale(.8)">${shellBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 260 200" aria-hidden="true">${b}</svg>`;
  }
  const SH_ICON = `<svg viewBox="0 0 60 60" aria-hidden="true"><path class="sh-o" d="${SH_HINGE}"/><path class="sh-o" d="${SH_PATH}"/><path class="sh-l" d="M30 46 L30 12 M30 46 L19 15 M30 46 L41 15"/></svg>`;
  const wordsOf = (cats) => JN.WORDS.filter((x) => cats.includes(x.cat)).map((x) => x.w);
  /* 후보 카드: 정답 + 다른 것 (n-1개) */
  const cands = (answer, pool, n) => shuffle([answer].concat(shuffle(pool.filter((x) => x !== answer)).slice(0, n - 1)));

  /* 한 문장 만들기. slot: { label, kind, answer, cards:[낱말], text(낱말) → 카드 글자, part(그림 줄 자리) } */
  function makeSentence(st, prev) {
    let who, what, verb, state, who2;
    for (let t = 0; t < 20; t++) {
      who = pick(ANIMALS);
      if (st.type === "state") state = pick(st.states);
      else if (st.type !== "free") { verb = pick(st.verbs); what = pick(wordsOf(VERBS[verb])); }
      if (st.type === "two") { who2 = pick(ANIMALS.filter((a) => a !== who)); }
      if (!prev || prev.key !== [who, what, verb, state].join()) break;
    }
    const S = { key: [who, what, verb, state].join(), slots: [], pics: [] };
    if (st.type === "state") {
      S.pics = [{ kind: "who", w: who }, { kind: "state", w: state }];
      S.slots = [{ label: TX("g.sentence.slot.who"), kind: "who", answer: who, pool: ANIMALS, text: (w) => josa(w, "이/가"), part: 0 },
        { label: TX("g.sentence.slot.state"), kind: "state", answer: state, pool: st.states, text: (w) => w, part: 1 }];
    } else if (st.type === "two") {
      S.pics = [{ kind: "who", w: who }, { kind: "who", w: who2 }, { kind: "verb", w: verb }, { kind: "what", w: what }];
      S.slots = [{ label: TX("g.sentence.slot.with"), kind: "who", answer: who, pool: ANIMALS.filter((a) => a !== who2), text: (w) => josa(w, "과/와"), part: 0 },
        { label: TX("g.sentence.slot.who"), kind: "who", answer: who2, pool: ANIMALS.filter((a) => a !== who), text: (w) => josa(w, "이/가"), part: 1 },
        { label: TX("g.sentence.slot.what"), kind: "what", answer: what, pool: wordsOf(VERBS[verb]), text: (w) => josa(w, "을/를"), part: 3 },
        { label: TX("g.sentence.slot.verb"), kind: "verb", answer: verb, pool: st.verbs, text: (w) => w, part: 2 }];
    } else if (st.type === "free") {
      const all = JN.WORDS.map((x) => x.w);
      S.pics = [];
      S.slots = [{ label: TX("g.sentence.slot.who"), kind: "who", free: true, cards: shuffle(ANIMALS.slice()).slice(0, st.n), text: (w) => josa(w, "이/가"), part: 0 },
        { label: TX("g.sentence.slot.what"), kind: "what", free: true, cards: shuffle(all.slice()).slice(0, st.n), text: (w) => josa(w, "을/를"), part: 2 },
        { label: TX("g.sentence.slot.verb"), kind: "verb", free: true, cards: Object.keys(VERBS), text: (w) => w, part: 1 }];
    } else {
      S.pics = [{ kind: "who", w: who }, { kind: "verb", w: verb }, { kind: "what", w: what }];
      // 무엇 후보: 하는 일이 하나(먹어요)면 과일끼리, 여럿이면 여러 종류에서 (정답은 그림 줄이 정해요)
      const whatPool = st.verbs.length > 1 ? wordsOf(["과일", "탈것", "꽃", "곤충"]) : wordsOf(VERBS[verb]);
      S.slots = [{ label: TX("g.sentence.slot.who"), kind: "who", answer: who, pool: ANIMALS, text: (w) => josa(w, "이/가"), part: 0 },
        { label: TX("g.sentence.slot.what"), kind: "what", answer: what, pool: whatPool, text: (w) => josa(w, "을/를"), part: 2 },
        { label: TX("g.sentence.slot.verb"), kind: "verb", answer: verb, pool: st.fixVerb ? [verb] : st.verbs, text: (w) => w, part: 1, fixed: !!st.fixVerb }];
    }
    for (const s of S.slots) if (!s.cards) s.cards = s.fixed ? [s.answer] : cands(s.answer, s.pool, s.kind === "verb" ? Math.min(st.n, s.pool.length) : st.n);
    return S;
  }
  const sentenceText = (S, picks) => S.slots.map((s, i) => s.text(picks ? picks[i] : s.answer)).join(" ");
  /* 7단계: 같은 문장에서 한 가지만 다른 그림 줄 2개 */
  function readChoices(S, st) {
    const base = S.pics.map((p) => Object.assign({}, p)), rows = [base], seen = new Set([JSON.stringify(base)]);
    for (let t = 0; rows.length < (st.rows || 3) && t < 60; t++) {
      const r = base.map((p) => Object.assign({}, p)), k = pick([0, 1, 2]);
      if (k === 0) r[0].w = pick(ANIMALS.filter((a) => a !== base[0].w));
      else if (k === 1) { const v = pick(st.verbs.filter((x) => x !== base[1].w)); if (!VERBS[v].includes(JN.word(base[2].w).cat)) continue; r[1].w = v; }
      else r[2].w = pick(wordsOf(VERBS[base[1].w]).filter((w) => w !== base[2].w));
      const key = JSON.stringify(r); if (seen.has(key)) continue;
      seen.add(key); rows.push(r);
    }
    const order = shuffle(rows.map((r, i) => i));
    return { rows: order.map((i) => rows[i]), answer: order.indexOf(0) };
  }

  JN.registerGame({
    id: "문장만들기", stages: STAGES,
    /* 걸음마다 조금씩 어렵게 (2026-12-02): 고를 낱말 카드가 늘어요(2·4걸음). 7단계(읽고 고르기)는 그림 줄이 3 → 4줄(3걸음부터). 8단계 '마음대로'는 그대로 */
    tune: (st, f) => {
      const k = Math.round(Math.max(0, Math.min(1, f || 0)) * 4);
      if (st.type === "free") return st;
      if (st.type === "read") { if (k >= 3) st.rows = 4; return st; }
      st.n = st.n + (k >= 2 ? 1 : 0) + (k >= 4 ? 1 : 0);
      return st;
    },
    hintHelp: { always: TX("g.sentence.hh.always"),
      button: TX("g.sentence.hh.button"), none: TX("g.sentence.hh.none") },
    extraSettings: [{ key: "wordSound", type: "select", label: TX("g.word.x.sound"), sub: TX("g.sentence.x.sound.sub"),
      def: "tap", options: [["tap", TX("g.word.x.sound.tap")], ["off", TX("common.off")]], shareWith: ["낱말그림", "감정표정"] }],
    parentNote: TX("g.sentence.parentNote"),
    /* 보호자 설정의 '조개 상자 비우기': 지우는 것은 이 아이의 조개 수(mem.shells)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "shells", max: SH_MAX, label: TX("g.sentence.reset.label"), sub: TX("g.sentence.reset.sub"), button: TX("g.sentence.reset.btn"), confirm: TX("g.sentence.reset.confirm"), done: TX("g.sentence.reset.done"), nowKey: "g.sentence.reset.now" },
    chart: { key: "time", label: TX("common.time"), unit: TX("common.unit.sec") },
    describe: (e) => TX("g.sentence.describe", { n: e.sentences || PER_GAME, time: U.fmtTime(e.time) }) + (e.stageNo === 8 ? TX("g.sentence.describe.free") : TX("g.sentence.describe.miss", { n: e.mistakes || 0 })) + (e.hints ? TX("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => st.type === "read" ? TX("g.sentence.intro.read") : st.type === "free" ? TX("g.sentence.free") : TX("g.sentence.intro.make"),
    mount(ctx) {
      const st = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("sn-board");
      const picsEl = h("div", { class: "sn-pics", id: "snPics" });
      const slotsEl = h("div", { class: "sn-slots", id: "snSlots" });
      const area = h("div", { class: "sn-area", id: "snArea" });
      board.append(picsEl, slotsEl, area);
      const prog = h("span", { class: "qprog" });
      /* 조개 상자 (상태 칸): 조개 그림 + n/12 */
      const shNow = () => Math.max(0, Math.min(SH_MAX, mem.shells | 0));
      const shTxt = h("span", { class: "sn-shn" }), shIcon = h("i", { class: "sh-i", "aria-hidden": "true", svg: SH_ICON });
      const shChip = h("span", { class: "sn-sh" }, shIcon, shTxt);
      const paintSH = () => { shTxt.textContent = shNow() + "/" + SH_MAX; shChip.setAttribute("aria-label", TX("g.sentence.sh.aria", { n: shNow(), max: SH_MAX })); };
      paintSH(); ctx.status(h("span", { class: "sn-stat" }, prog, shChip));
      let shGot = 0, completed = false, doneCard = null, ended = false;
      let qi = -1, S = null, si = 0, picks = [], busy = true, mistakes = 0, hints = 0, said = 0, heard = 0, hinted = 0, read = null, phase = "wait", alive = true;
      /* 첫 판 손짓 도우미: 고를 때는 맞는 카드(마음대로 단계는 첫 카드)·맞는 그림 줄, 다 만들면 '말했어요' 단추를 가리켜요 */
      const nudge = U.nudge(ctx, () => {
        if (!alive || !S) return null;
        if (phase === "said") return area.querySelector("#snSaid");
        if (busy || phase !== "pick") return null;
        if (st.type === "read") return read ? area.querySelector('.sn-rowbtn[data-k="' + read.answer + '"]') : null;
        const s = S.slots[si]; if (!s) return null;
        return area.querySelector('.sn-card[data-k="' + (s.free ? 0 : s.cards.indexOf(s.answer)) + '"]');
      });
      const canSpeak = () => !!set.sound && set.wordSound !== "off" && JN.speakAvailable();
      const wantSpeak = () => !!set.sound && set.wordSound !== "off";
      function speakSlot(text) {
        const slot = h("span", { class: "wd-spk" }); slot.dataset.text = text; fillSpeak(slot); return slot;
      }
      function fillSpeak(slot) {
        slot.textContent = "";
        if (canSpeak()) {
          const b = h("button", { type: "button", class: "speak", id: "snSpeak", "aria-label": TX("g.word.listen"), svg: Art.icon("소리켬") });
          U.tap(b, () => { if (JN.speak(slot.dataset.text)) heard++; });
          slot.appendChild(b);
        } else if (wantSpeak()) slot.appendChild(h("span", { class: "wd-nosound", text: TX("g.word.nosound") }));
      }
      const refreshSpeak = () => board.querySelectorAll(".wd-spk").forEach(fillSpeak);
      function paintProg() {
        prog.textContent = "";
        const d = h("span", { class: "jn-dots", "aria-hidden": "true" });
        for (let i = 0; i < PER_GAME; i++) d.appendChild(h("i", { class: i < qi ? "on" : i === qi ? "now" : null }));
        prog.append(d, " " + (qi + 1) + " / " + PER_GAME);
      }
      const picSvg = (p) => art[p.kind](p.w);
      function paintPics(list, el) {
        el.textContent = "";
        list.forEach((p, i) => el.appendChild(h("span", { class: "part", "data-part": String(i), svg: picSvg(p) })));
      }
      function paintSlots() {
        slotsEl.textContent = ""; slotsEl.classList.toggle("four", S.slots.length > 3);
        S.slots.forEach((s, i) => {
          const filled = i < si || s.fixed;
          slotsEl.appendChild(h("div", { class: "sn-slot" + (filled ? " on" : i === si ? " now" : "") },
            h("small", { text: s.label }), h("b", { text: filled ? s.text(s.fixed ? s.answer : picks[i]) : "" })));
        });
        // 늘 보기: 지금 칸에 해당하는 그림 부분에 테두리
        picsEl.querySelectorAll(".part").forEach((p) => p.classList.remove("hl"));
        if (mode === "always" && S.slots[si] && !S.slots[si].free) { const p = picsEl.children[S.slots[si].part]; if (p) p.classList.add("hl"); }
      }
      function paintCards() {
        area.textContent = ""; area.className = "sn-area";
        const s = S.slots[si];
        const grid = h("div", { class: "sn-grid", id: "snGrid" });
        s.cards.forEach((w, k) => {
          const b = h("button", { type: "button", class: "sn-card", "data-k": String(k), "aria-label": s.text(w) },
            h("i", { svg: art[s.kind](w) }), h("b", { text: s.text(w) }));
          U.tap(b, () => choose(k));
          grid.appendChild(b);
        });
        area.appendChild(grid);
        layout();
        phase = "pick";
        ctx.say(st.type === "free" ? TX("g.sentence.free") : TX("g.sentence.say.cards"));
      }
      function nextSlot() {
        while (S.slots[si] && S.slots[si].fixed) si++;
        paintSlots();
        if (si >= S.slots.length) return complete();
        paintCards();
        busy = false; nudge.arm();
      }
      function choose(k) {
        if (busy) return;
        const s = S.slots[si], b = area.querySelector('[data-k="' + k + '"]');
        if (!b || b.classList.contains("miss")) return;
        if (s.free || s.cards[k] === s.answer) {
          picks[si] = s.cards[k]; si++; busy = true; nudge.ok();
          ctx.sound("tap");
          b.classList.add("picked");
          ctx.later(() => { busy = false; nextSlot(); }, 250 / JN.TIME_SCALE);
          return;
        }
        mistakes++; nudge.wrong();
        b.classList.add("miss");
        const note = h("span", { class: "again-note", text: TX("g.sentence.again.card") });
        b.appendChild(note);
        ctx.later(() => { b.classList.remove("miss"); note.remove(); }, T.missMs / JN.TIME_SCALE);
      }
      /* 다 만들었으면: 말풍선 문장 + 소리 + 말했어요 / 다음 */
      function complete() {
        busy = true; phase = "said";
        const text = sentenceText(S, st.type === "free" ? picks : null);
        if (st.type === "free") {   // 고른 대로 그림 줄을 보여 줘요
          paintPics([{ kind: "who", w: picks[0] }, { kind: "verb", w: picks[2] }, { kind: "what", w: picks[1] }], picsEl);
          picsEl.hidden = false;
        }
        picsEl.querySelectorAll(".part").forEach((p) => p.classList.remove("hl"));
        area.textContent = ""; area.className = "sn-area done";
        const sayBtn = h("button", { type: "button", class: "jn-btn jn-btn--primary jn-btn--big wd-said", id: "snSaid", svg: Art.icon("확인") }, TX("g.word.said"));
        const skip = h("button", { type: "button", class: "jn-btn jn-btn--quiet", id: "snNext" }, TX("g.number.next"));
        U.tap(sayBtn, () => { if (phase !== "said") return; said++; ctx.sound("ok"); next(); });
        U.tap(skip, () => { if (phase === "said") next(); });
        area.append(...[h("div", { class: "sn-bubble jn-bubble jn-pop" }, speakSlot(text), h("b", { id: "snText", text })),
          st.type === "free" ? h("p", { class: "sn-fun", text: TX("g.sentence.fun") }) : null,
          h("div", { class: "sn-btns" }, sayBtn, skip)].filter(Boolean));
        ctx.say(st.type === "free" ? TX("g.sentence.say.free.done") : TX("g.sentence.say.done"));
        nudge.arm();
      }
      /* 7단계: 글자 문장 → 그림 줄 고르기 */
      function paintRead() {
        const text = sentenceText(S);
        picsEl.hidden = true; slotsEl.textContent = "";
        slotsEl.appendChild(h("div", { class: "sn-bubble jn-bubble sn-q" }, speakSlot(text), h("b", { id: "snText", text })));
        read = readChoices(S, st);
        area.textContent = ""; area.className = "sn-area rows";   // rows: 줄 높이를 칸 높이에 맞춰요(가로 폰에서 셋째 줄이 화면 밖으로 나가지 않게)
        const list = h("div", { class: "sn-rows", id: "snRows" });
        read.rows.forEach((r, k) => {
          const b = h("button", { type: "button", class: "sn-rowbtn", "data-k": String(k), "aria-label": TX("g.sentence.row.aria", { n: k + 1 }) });
          r.forEach((p) => b.appendChild(h("span", { class: "part", svg: picSvg(p) })));
          U.tap(b, () => chooseRow(k));
          list.appendChild(b);
        });
        area.appendChild(list);
        phase = "pick"; busy = false; nudge.arm();
        ctx.say(TX("g.sentence.say.read"));
      }
      function chooseRow(k) {
        if (busy) return;
        const b = area.querySelector('[data-k="' + k + '"]');
        if (!b || b.classList.contains("miss")) return;
        if (k === read.answer) {
          busy = true; b.classList.add("right"); JN.markRight(b); ctx.sound("ok"); nudge.ok();
          ctx.later(() => { picsEl.hidden = false; paintPics(S.pics, picsEl); slotsEl.textContent = ""; complete(); }, T.okMs / JN.TIME_SCALE);
          return;
        }
        mistakes++; nudge.wrong();
        b.classList.add("miss");
        const note = h("span", { class: "again-note", text: TX("g.word.again") });
        b.appendChild(note);
        ctx.later(() => { b.classList.remove("miss"); note.remove(); }, T.missMs / JN.TIME_SCALE);
      }
      function layout() {
        const grid = area.querySelector(".sn-grid"); if (!grid) return;
        const n = grid.children.length, gap = 10, Wd = area.clientWidth - 4, Hd = area.clientHeight - 4;
        if (Wd < 40 || Hd < 40) return;
        let best = { cols: 1, w: 0, hh: 0, score: 0 };
        /* 카드가 3장 이하(3세 단계 s1·s2 등)면 늘 한 줄 — 두 줄로 나뉘면 어린아이가 아랫줄을 못 봐요 */
        for (let cols = (n <= 3 ? n : 1); cols <= n; cols++) {
          const rows = Math.ceil(n / cols);
          const w = Math.min((Wd - gap * (cols - 1)) / cols, 190), hh = Math.min((Hd - gap * (rows - 1)) / rows, w * 0.95, 170);
          const score = Math.min(w, hh * 1.25);
          if (score > best.score) best = { cols, w, hh, score };
        }
        const w = Math.max(80, Math.floor(best.w)), hh = Math.max(64, Math.floor(best.hh));
        grid.style.gridTemplateColumns = "repeat(" + best.cols + ", " + w + "px)";
        for (const b of grid.children) { b.style.width = w + "px"; b.style.height = hh + "px"; }
      }
      function next() {
        if (!alive) return;
        qi++;
        if (qi >= PER_GAME) return end();
        S = makeSentence(st, S); si = 0; picks = []; hinted = 0;
        paintProg();
        picsEl.hidden = st.type === "free";
        if (st.type === "read") return paintRead();
        paintPics(S.pics, picsEl);
        nextSlot();
      }
      function addShell() {   // 상자에 조개 하나 (12개가 다 모였으면 그대로)
        const n = shNow();
        if (n >= SH_MAX) return false;
        mem.shells = n + 1; ctx.saveMem(); shGot++; if (n + 1 >= SH_MAX) completed = true;
        paintSH(); shIcon.innerHTML = shellSvg(n); shIcon.classList.add("pop");
        ctx.later(() => { shIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function end() {
        if (ended) return;
        ended = true; busy = true; phase = "end"; nudge.stop();
        const time = ctx.timer.stop();
        const grew = addShell(), n = shNow();
        const shLine = TX(completed ? "g.sentence.sh.line.full" : grew ? "g.sentence.sh.line.got" : "g.sentence.sh.line.again", { n, max: SH_MAX });
        const fin = () => ctx.finish({ cleared: st.type === "free" ? true : mistakes <= 2, time, mistakes, hints, metrics: { said, heard, sentences: PER_GAME },
          title: TX("g.sentence.title"), line: TX("g.word.line.say", { n: said }) + " · " + shLine });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 조개 상자 완성 카드: 조개 12개가 정해진 자리에 든 상자 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "snDoneOk" }, TX("g.sentence.done.ok"));
        doneCard = h("div", { class: "dw-done sn-done", id: "snDone", role: "group", "aria-label": TX("g.sentence.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: TX("g.sentence.done.title") }), h("div", { class: "sn-donebox", "aria-hidden": "true", svg: boxSvg() }), h("p", { text: TX("g.sentence.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(TX("g.sentence.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button" && st.type !== "free", () => {
        if (busy || !S || phase !== "pick") return;
        if (st.type === "read") {   // 7단계: 다른 그림 줄 하나 흐리게
          const w = [...area.querySelectorAll(".sn-rowbtn")].filter((b) => +b.dataset.k !== read.answer && !b.classList.contains("faded"));
          if (!w.length || hinted >= 1) return;
          hinted++; hints++; pick(w).classList.add("faded"); return;
        }
        const s = S.slots[si]; if (!s || hinted >= S.slots.length) return;
        hinted++; hints++;
        const p = picsEl.children[s.part]; if (p) p.classList.add("hl");
        const b = area.querySelector('[data-k="' + s.cards.indexOf(s.answer) + '"]'); if (b) b.classList.add("big");
      });
      const unVoices = JN.onVoices(() => { if (alive) refreshSpeak(); });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        soundChanged() { if (alive) refreshSpeak(); },
        destroy() { alive = false; busy = true; nudge.stop(); unVoices(); JN.speakStop(); },
        test: {
          state: () => ({ type: st.type, qi, n: PER_GAME, busy, phase, si, mistakes, nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(),
            answer: !S || busy ? -1 : st.type === "read" ? (read ? read.answer : -1) : S.slots[si] ? (S.slots[si].free ? 0 : S.slots[si].cards.indexOf(S.slots[si].answer)) : -1,
            text: S ? sentenceText(S, st.type === "free" ? picks : null) : "", shells: shNow(), shGot, completed, card: !!(doneCard && doneCard.isConnected) }),
          make: (i) => { const s = makeSentence(STAGES[i]); return { text: sentenceText(s), slots: s.slots.map((x) => ({ cards: x.cards.slice(), answer: x.answer })) }; },
        },
      };
    },
  });
})();
