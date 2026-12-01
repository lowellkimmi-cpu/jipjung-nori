/* 이게 뭐야? (낱말그림) — 말·언어 방
   1~2단계: 그림 친구를 보고 입으로 이름을 말한 뒤 "말했어요"(또는 작은 "다음")를 눌러요. 말소리는 듣지도 가리지도 않아요.
   3~8단계: 소리(기기 안 음성)나 글자로 알려 준 그림을 손가락으로 찾아요. 누르는 것만 맞고 틀림을 봐요.
   - 마이크·카메라·녹음 없음. 바깥 요청 없음. 낱말 소리는 JN.speak (기기 안 한국어 음성만) — 없으면 소리 단추를 숨겨요.
   - 다른 그림을 누르면 그 칸만 잠깐 흐려지고 "다시 찾아 봐요" 쪽지 (빨간 X·흔들기 없음).
   - 말풍선 게시판(수집, 보충 기획 3-2, 2026-11-29): 한 판을 끝까지 하면(1~2단계 '말했어요'·'다음' 단계도) 게시판에 말풍선이 정해진 순서대로 하나씩 붙어요(무작위 아님, 12개).
     잘못 누른 횟수와 상관없이 1개(벌 없음). 12개가 다 붙으면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '게시판 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.bubbles, 바깥으로 보내지 않아요). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, shuffle = U.shuffle, pick = U.pick, TX = JN.t;   // TX: 화면 글자는 lang/ko.js 에서 (T 는 아래 시간 표)
  const STAGES = [
    { id: "w1", name: TX("g.word.w1"), mode: "say", count: 5, pool: "fruit" },
    { id: "w2", name: TX("g.word.w2"), mode: "say", count: 6, pool: "all" },
    { id: "w3", name: TX("g.word.w3"), mode: "find", count: 5, cands: 2 },
    { id: "w4", name: TX("g.word.w4"), mode: "find", count: 6, cands: 4, sameCat: true },
    { id: "w5", name: TX("g.word.w5"), mode: "order", count: 5, cands: 6, targets: 2 },
    { id: "w6", name: TX("g.word.w6"), mode: "order", count: 5, cands: 8, targets: 3 },
    { id: "w7", name: TX("g.word.w7"), mode: "read", count: 6, cands: [4, 4, 4, 6, 6, 6] },
    { id: "w8", name: TX("g.word.w8"), mode: "sound", count: 5, cands: 8, targets: 3 },
  ];
  /* 8단계: 처음 소리가 같은 묶음 (기획서 3-1) — 글자 이름(기역)은 쓰지 않고 기준 그림으로만 */
  const SOUND_GROUPS = [["강아지", "고양이", "곰", "귤", "기차", "개미"], ["바나나", "버스", "배", "벌", "비행기"]];
  const SOUND_OTHERS = ["사과", "수박", "포도", "토끼", "튤립", "딸기", "오리", "코끼리", "나비", "무당벌레", "해바라기"];
  const T = { okMs: 1100, missMs: 1200 };
  const W = () => JN.WORDS;
  /* 말풍선 게시판 12개 (정해진 순서): 무늬 4가지 × 색 3가지. 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·탐정 수첩·책장·카드첩…)과 겹치지 않게 '말풍선'이에요. 얼굴·글자 없음 */
  const C = Art.COLORS, INK = Art.INK || "#4A3F37", WH = C.white || "#FFFDF7";
  const BB_MAX = 12;
  const BB_COLORS = [C.lilac || "#BC93CC", C.honey || "#F0AE45", C.mint || "#7DC0A8"];
  const BB_PATH = "M18 8 H42 Q54 8 54 20 V30 Q54 42 42 42 H27 L15 53 L18 42 Q6 42 6 30 V20 Q6 8 18 8 Z";
  function bubbleBody(i) {
    const c = BB_COLORS[Math.floor(i / 4) % 3], pat = i % 4;
    let b = `<path d="${BB_PATH}" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (pat === 1) b += `<path d="M15 19 H45 M15 25 H45 M15 31 H35" stroke="${WH}" stroke-width="2.8" stroke-linecap="round"/>`;   // 줄
    else if (pat === 2) b += `<circle cx="20" cy="25" r="3.2" fill="${WH}"/><circle cx="30" cy="25" r="3.2" fill="${WH}"/><circle cx="40" cy="25" r="3.2" fill="${WH}"/>`;   // 점 셋
    else if (pat === 3) b += `<path d="M30 33 C22 27 20 22 23 19 C26 16 29 18 30 21 C31 18 34 16 37 19 C40 22 38 27 30 33 Z" fill="${WH}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;   // 하트
    return b;
  }
  const bubbleSvg = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true">${bubbleBody(i)}</svg>`;
  /* 게시판 그림 (가로 260 × 세로 200): 4칸 × 3줄, 정해진 자리에 압정으로 붙여요 */
  function boardSvg() {
    let b = `<rect x="4" y="4" width="252" height="192" rx="12" fill="${C.sand || "#DDBE8E"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<rect x="10" y="10" width="240" height="180" rx="8" fill="${C.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="1.6"/>`;
    for (let i = 0; i < BB_MAX; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 16 + col * 59, y = 14 + row * 60;
      b += `<g transform="translate(${x} ${y}) scale(.8)">${bubbleBody(i)}<circle cx="30" cy="9" r="4" fill="${C.red || "#C65D48"}" stroke="${INK}" stroke-width="1.6"/></g>`;
    }
    return `<svg viewBox="0 0 260 200" aria-hidden="true">${b}</svg>`;
  }
  const BB_ICON = `<svg viewBox="0 0 60 60" aria-hidden="true"><path class="bb-o" d="${BB_PATH}"/></svg>`;

  function makeQuestions(st) {
    const qs = [];
    if (st.mode === "say") {
      let pool = st.pool === "fruit" ? W().filter((x) => x.kind === "fruit") : W().slice();
      if (st.pool === "all") {   // 종류가 섞이게: 과일·동물·탈것·곤충·꽃에서 고루
        const byCat = {}; for (const x of shuffle(pool)) (byCat[x.cat] = byCat[x.cat] || []).push(x);
        pool = []; const cats = shuffle(Object.keys(byCat));
        for (let r = 0; pool.length < st.count; r++) for (const c of cats) if (byCat[c][r] && pool.length < st.count) pool.push(byCat[c][r]);
      } else pool = shuffle(pool).slice(0, st.count);
      return pool.map((x) => ({ words: [x], targets: [0] }));
    }
    if (st.mode === "sound") {
      for (let i = 0; i < st.count; i++) {
        const g = shuffle(pick(SOUND_GROUPS).slice());
        const base = g[0], tg = g.slice(1, 1 + st.targets), others = shuffle(SOUND_OTHERS.slice()).slice(0, st.cands - st.targets);
        const words = shuffle(tg.concat(others)).map((w) => JN.word(w));
        qs.push({ base: JN.word(base), words, targets: tg.map((w) => words.findIndex((x) => x.w === w)) });
      }
      return qs;
    }
    let last = "";
    for (let i = 0; i < st.count; i++) {
      const n = Array.isArray(st.cands) ? st.cands[i] : st.cands;
      let pool = W().slice();
      if (st.mode === "read") pool = pool.filter((x) => x.w.length >= 2 && x.w.length <= 3);
      if (st.sameCat) { const cat = pick(["과일", "동물", "탈것", "곤충"]); pool = pool.filter((x) => x.cat === cat); }
      let words, tries = 0;
      do { words = shuffle(pool.slice()).slice(0, n); tries++; } while (words[0].w === last && tries < 10);
      const k = st.targets || 1;
      const tWords = words.slice(0, k);   // 앞쪽 k개가 부를 낱말 (순서대로)
      last = tWords[0].w;
      const shown = shuffle(words.slice());
      qs.push({ words: shown, targets: tWords.map((x) => shown.indexOf(x)) });
    }
    return qs;
  }

  JN.registerGame({
    id: "낱말그림", stages: STAGES,
    /* 걸음마다 조금씩 어렵게 (2026-12-02, 단계 이름의 장 수·심부름 수는 그대로):
       말하기 단계는 걸음마다 친구가 늘고(최대 +2), 듣고 찾기 2장은 4걸음부터 같은 종류끼리(사과·배처럼),
       심부름·처음 소리 단계는 3걸음부터 고를 그림이 2장 더, 글자 보고 찾기는 걸음마다 6장 문제가 늘어요 */
    tune: (st, f) => {
      const k = Math.round(Math.max(0, Math.min(1, f || 0)) * 4);
      if (st.mode === "say") st.count = st.count + Math.floor(k / 2);
      else if (st.mode === "find") { st.count = st.count + (k >= 2 ? 1 : 0); if (k >= 3) st.sameCat = true; }
      else if (st.mode === "order" || st.mode === "sound") { if (k >= 2) st.cands = st.cands + 2; }
      else if (st.mode === "read") { const six = Math.min(st.count, 3 + k); st.cands = Array.from({ length: st.count }, (_, i) => (i < st.count - six ? 4 : 6)); }
      return st;
    },
    hintHelp: {
      always: TX("g.word.hh.always"),
      button: TX("g.word.hh.button"),
      none: TX("g.word.hh.none"),
    },
    extraSettings: [{ key: "wordSound", type: "select", label: TX("g.word.x.sound"), sub: TX("g.word.x.sound.sub"),
      def: "tap", options: [["tap", TX("g.word.x.sound.tap")], ["off", TX("common.off")]], shareWith: ["문장만들기", "감정표정"] }],
    parentNote: TX("g.word.parentNote"),
    /* 보호자 설정의 '게시판 비우기': 지우는 것은 이 아이의 말풍선 수(mem.bubbles)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "bubbles", max: BB_MAX, label: TX("g.word.reset.label"), sub: TX("g.word.reset.sub"), button: TX("g.word.reset.btn"), confirm: TX("g.word.reset.confirm"), done: TX("g.word.reset.done"), nowKey: "g.word.reset.now" },
    chart: { key: "time", label: TX("common.time"), unit: TX("common.unit.sec") },
    describe: (e) => e.said != null && e.stageNo <= 2
      ? TX("g.word.describe.say", { words: e.words || 0, time: U.fmtTime(e.time), n: e.said || 0 })
      : TX("g.word.describe.find", { words: e.words || 0, time: U.fmtTime(e.time), n: e.mistakes || 0 }) + (e.hints ? TX("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => TX("g.word.intro." + (["say", "read", "sound", "order"].includes(st.mode) ? st.mode : "find")),
    mount(ctx) {
      const st = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("wd-board");
      const top = h("div", { class: "wd-top" });
      const main = h("div", { class: "wd-main" });
      const foot = h("div", { class: "wd-foot" });
      board.append(top, main, foot);
      const prog = h("span", { class: "qprog" });
      /* 말풍선 게시판 (상태 칸): 말풍선 그림 + n/12 */
      const bbNow = () => Math.max(0, Math.min(BB_MAX, mem.bubbles | 0));
      const bbTxt = h("span", { class: "wd-bbn" }), bbIcon = h("i", { class: "bb-i", "aria-hidden": "true", svg: BB_ICON });
      const bbChip = h("span", { class: "wd-bb" }, bbIcon, bbTxt);
      const paintBB = () => { bbTxt.textContent = bbNow() + "/" + BB_MAX; bbChip.setAttribute("aria-label", TX("g.word.bb.aria", { n: bbNow(), max: BB_MAX })); };
      paintBB(); ctx.status(h("span", { class: "wd-stat" }, prog, bbChip));
      let bbGot = 0, completed = false, doneCard = null;
      const qs = makeQuestions(st);
      let qi = -1, q = null, busy = true, said = 0, heard = 0, mistakes = 0, hints = 0, step = 0, found = [], faded = 0, revealed = false, alive = true;
      let unVoices = () => {};
      /* 첫 판 손짓 도우미: 보고 말하기는 '말했어요' 단추, 찾기는 지금 누를 낱말 카드를 가리켜요 */
      const nudge = U.nudge(ctx, () => {
        if (busy || !q || !alive) return null;
        if (st.mode === "say") return foot.querySelector("#wdSaid");
        const grid = main.querySelector(".wd-grid"), e = expectedSet()[0];
        return grid && e != null ? grid.children[e] || null : null;
      });

      const canSpeak = () => !!set.sound && set.wordSound !== "off" && JN.speakAvailable();
      const wantSpeak = () => !!set.sound && set.wordSound !== "off";
      /* 소리 단추 자리(.wd-spk): 음성이 있고 소리가 켜져 있을 때만 단추, 소리를 켰는데 음성이 없으면 안내 글, 아니면 비워요 */
      function speakBtn(text, big) {
        const slot = h("span", { class: "wd-spk" + (big ? " big" : "") });
        slot.dataset.text = text;
        fillSpeak(slot);
        return slot;
      }
      function fillSpeak(slot) {
        slot.textContent = "";
        if (canSpeak()) {
          const b = h("button", { type: "button", class: "speak" + (slot.classList.contains("big") ? " big" : ""), id: "wdSpeak", "aria-label": TX("g.word.listen"), svg: Art.icon("소리켬") });
          U.tap(b, () => { if (JN.speak(slot.dataset.text)) heard++; });
          slot.appendChild(b);
        } else if (wantSpeak()) slot.appendChild(h("span", { class: "wd-nosound", text: TX("g.word.nosound") }));
      }
      const refreshSpeak = () => board.querySelectorAll(".wd-spk").forEach(fillSpeak);
      function paintProg() {
        prog.textContent = "";
        prog.appendChild(leaves(qs.length, qi));
        prog.appendChild(document.createTextNode(" " + (qi + 1) + " / " + qs.length));
      }
      function leaves(n, idx) {
        const d = h("span", { class: "jn-dots", "aria-hidden": "true" });
        for (let i = 0; i < n; i++) d.appendChild(h("i", { class: i < idx ? "on" : i === idx ? "now" : null }));
        return d;
      }
      const promptText = () => {
        if (st.mode === "find") return TX("g.word.prompt.find", { word: q.words[q.targets[0]].w });
        if (st.mode === "order") {   // "사과, 그다음 버스를 눌러요"
          const ws = q.targets.map((t) => q.words[t].w), last = ws.pop();
          return TX("g.word.prompt.order", { list: ws.concat(U.josa(last, "을/를")).join(TX("g.word.then")) });
        }
        if (st.mode === "read") return TX("g.word.prompt.read");
        return TX("g.word.prompt.sound", { n: q.targets.length });
      };
      const speakText = () => st.mode === "find" ? promptText() : st.mode === "order" ? q.targets.map((t) => q.words[t].w).join(TX("g.word.then"))
        : st.mode === "read" ? q.words[q.targets[0]].w : q.base.w;

      /* ---------- 1~2단계: 보고 말하기 ---------- */
      function paintSay() {
        const it = q.words[0];
        top.textContent = ""; main.textContent = ""; foot.textContent = "";
        top.hidden = true;
        const nameShown = mode === "always" || revealed;
        main.appendChild(h("div", { class: "wd-say" },
          h("div", { class: "wd-pic jn-float", svg: JN.wordArt(it, { face: "웃음" }) }),
          h("div", { class: "wd-namerow" }, speakBtn(it.w, true), h("b", { class: "wd-name" + (nameShown ? "" : " hide"), id: "wdName", text: it.w, "aria-hidden": nameShown ? null : "true" }))));
        const sayBtn = h("button", { type: "button", class: "jn-btn jn-btn--primary jn-btn--big wd-said", id: "wdSaid", svg: Art.icon("확인") }, TX("g.word.said"));
        const skip = h("button", { type: "button", class: "jn-btn jn-btn--quiet wd-skip", id: "wdNext" }, TX("g.number.next"));
        U.tap(sayBtn, () => { if (busy) return; said++; ctx.sound("ok"); next(); });
        U.tap(skip, () => { if (!busy) next(); });
        foot.append(sayBtn, skip);
        ctx.say(TX("g.word.say.say"));
      }

      /* ---------- 3~8단계: 찾기 ---------- */
      function paintFind() {
        top.textContent = ""; main.textContent = ""; foot.textContent = "";
        top.hidden = false;
        const ptxt = promptText();
        const row = h("div", { class: "wd-prompt" });
        row.appendChild(speakBtn(speakText(), false));
        if (st.mode === "read") row.appendChild(h("b", { class: "wd-readword", id: "wdRead", text: q.words[q.targets[0]].w }));
        else if (st.mode === "sound") {
          const showBase = mode === "always" || revealed;
          row.appendChild(h("span", { class: "wd-base" },
            h("i", { svg: JN.wordArt(q.base, { face: "웃음", label: TX("g.word.base.aria") }) }), h("b", { class: showBase ? null : "hide", text: q.base.w })));
        }
        row.appendChild(h("span", { class: "wd-ptext", text: st.mode === "read" ? "" : ptxt }));
        top.appendChild(row);
        if (st.mode === "order" || st.mode === "sound") {
          const slots = h("div", { class: "wd-slots", "aria-hidden": "true" });
          q.targets.forEach((t, i) => {
            const done = st.mode === "order" ? i < step : i < found.length;
            const w = done ? (st.mode === "order" ? q.words[q.targets[i]] : q.words[found[i]]) : null;
            slots.appendChild(h("span", { class: "slot" + (done ? " on" : ""), svg: w ? JN.wordArt(w, { face: "웃음" }) : null }, w ? null : String(i + 1)));
          });
          top.appendChild(slots);
        }
        const grid = h("div", { class: "wd-grid", id: "wdGrid" });
        q.words.forEach((w, k) => {
          const b = h("button", { type: "button", class: "wd-tile", "data-k": String(k), "aria-label": w.w },
            h("span", { class: "art", svg: JN.wordArt(w) }), h("b", { class: "nm", text: w.w }));
          U.tap(b, () => choose(k));
          grid.appendChild(b);
        });
        main.appendChild(grid);
        markExpected();
        layout();
        ctx.say(TX("g.word.say." + (["read", "sound", "order"].includes(st.mode) ? st.mode : "find")));
      }
      function expectedSet() {
        if (st.mode === "order") return [q.targets[step]];
        if (st.mode === "sound") return q.targets.filter((t) => !found.includes(t));
        return q.targets.slice();
      }
      function markExpected() {
        const grid = main.querySelector(".wd-grid"); if (!grid) return;
        for (const b of grid.children) b.classList.remove("big");
        if (mode === "always" && st.mode !== "sound") { const e = expectedSet()[0]; if (grid.children[e]) grid.children[e].classList.add("big"); }
      }
      function choose(k) {
        if (busy) return;
        const grid = main.querySelector(".wd-grid"), b = grid.children[k];
        if (!b || b.classList.contains("right") || b.classList.contains("miss")) return;
        if (expectedSet().includes(k)) {
          right(b, k); nudge.ok();
          if (st.mode === "order") { step++; paintSlots(); if (step >= q.targets.length) return doneQ(); markExpected(); ctx.say(TX("g.word.say.next")); return; }
          if (st.mode === "sound") { found.push(k); paintSlots(); if (found.length >= q.targets.length) return doneQ(); ctx.say(TX("g.word.say.more")); return; }
          return doneQ();
        }
        mistakes++; nudge.wrong();
        b.classList.add("miss");
        const note = h("span", { class: "wd-again", text: TX("g.word.again") });
        b.appendChild(note);
        ctx.later(() => { b.classList.remove("miss"); note.remove(); }, T.missMs / JN.TIME_SCALE);
      }
      function right(b, k) {
        const w = q.words[k];
        b.classList.add("right"); b.classList.remove("big", "faded");
        b.querySelector(".art").innerHTML = JN.wordArt(w, { face: "웃음" });
        JN.markRight(b);
        ctx.sound("ok");
      }
      function paintSlots() {
        const slots = top.querySelector(".wd-slots"); if (!slots) return;
        [...slots.children].forEach((s, i) => {
          const done = st.mode === "order" ? i < step : i < found.length;
          if (!done || s.classList.contains("on")) return;
          const w = st.mode === "order" ? q.words[q.targets[i]] : q.words[found[i]];
          s.classList.add("on"); s.textContent = ""; s.innerHTML = JN.wordArt(w, { face: "웃음" });
        });
      }
      function doneQ() {
        busy = true;
        ctx.say(pick(TX("g.word.say.ok")));
        ctx.later(next, T.okMs / JN.TIME_SCALE);
      }
      function layout() {
        const grid = main.querySelector(".wd-grid"); if (!grid) return;
        const n = grid.children.length, gap = 12;
        const Wd = main.clientWidth - 8, Hd = main.clientHeight - 8;
        if (Wd < 40 || Hd < 40) return;
        let best = { cols: 1, s: 0 };
        for (let cols = (n <= 3 ? n : 1); cols <= n; cols++) {   // 보기 3장 이하(듣고 찾기 2장)는 늘 한 줄
          const rows = Math.ceil(n / cols);
          const s = Math.min((Wd - gap * (cols - 1)) / cols, (Hd - gap * (rows - 1)) / rows, 220);
          if (s > best.s) best = { cols, s };
        }
        const s = Math.max(56, Math.floor(best.s)), rows = Math.ceil(n / best.cols);
        const th = Math.max(s, Math.min(Math.floor(s * 1.2), Math.floor((Hd - gap * (rows - 1)) / rows)));   // 세로가 남으면 조금 긴 종이 칸
        grid.style.gridTemplateColumns = "repeat(" + best.cols + ", " + s + "px)";
        grid.style.setProperty("--tile", s + "px");
        for (const b of grid.children) { b.style.width = s + "px"; b.style.height = th + "px"; }
      }
      function next() {
        if (!alive) return;
        qi++;
        if (qi >= qs.length) return end();
        q = qs[qi]; step = 0; found = []; faded = 0; revealed = false;
        paintProg();
        if (st.mode === "say") paintSay(); else paintFind();
        busy = false; nudge.arm();
      }
      function addBubble() {   // 게시판에 말풍선 하나 (12개가 다 붙었으면 그대로)
        const n = bbNow();
        if (n >= BB_MAX) return false;
        mem.bubbles = n + 1; ctx.saveMem(); bbGot++; if (n + 1 >= BB_MAX) completed = true;
        paintBB(); bbIcon.innerHTML = bubbleSvg(n); bbIcon.classList.add("pop");
        ctx.later(() => { bbIcon.classList.remove("pop"); }, 900);
        return true;
      }
      let ended = false;
      function end() {
        if (ended) return;
        ended = true; busy = true; nudge.stop();
        const time = ctx.timer.stop(), say = st.mode === "say";
        const limit = st.mode === "sound" ? 3 : 2;
        const grew = addBubble(), n = bbNow();
        const bbLine = TX(completed ? "g.word.bb.line.full" : grew ? "g.word.bb.line.got" : "g.word.bb.line.again", { n, max: BB_MAX });
        const fin = () => ctx.finish({ cleared: say ? true : mistakes <= limit, time, mistakes, hints,
          metrics: { said, heard, words: qs.length },
          title: say ? TX("g.word.title.say") : TX("g.word.title.find"),
          line: say ? TX("g.word.line.say", { n: said }) + " · " + bbLine : bbLine });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 게시판 완성 카드: 말풍선 12개를 정해진 자리에 붙인 게시판 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(next) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "wdDoneOk" }, TX("g.word.done.ok"));
        doneCard = h("div", { class: "dw-done wd-done", id: "wdDone", role: "group", "aria-label": TX("g.word.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: TX("g.word.done.title") }), h("div", { class: "wd-doneboard", "aria-hidden": "true", svg: boardSvg() }), h("p", { text: TX("g.word.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; next(); } });
        ctx.say(TX("g.word.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || !q) return;
        if (st.mode === "say" || st.mode === "sound") {
          if (revealed) return;
          revealed = true; hints++;
          const n = st.mode === "say" ? main.querySelector("#wdName") : top.querySelector(".wd-base b");
          if (n) { n.classList.remove("hide"); n.removeAttribute("aria-hidden"); }
          return;
        }
        const grid = main.querySelector(".wd-grid"); if (!grid) return;
        const keep = expectedSet().concat(st.mode === "order" ? q.targets : []);
        const cand = [...grid.children].filter((b) => !keep.includes(+b.dataset.k) && !b.classList.contains("faded"));
        if (!cand.length || faded >= q.words.length - 2) return;
        hints++; faded++;
        pick(cand).classList.add("faded");
      });
      unVoices = JN.onVoices(() => { if (alive) refreshSpeak(); });
      return {
        start() { ctx.timer.start(); next(); },
        resize: layout,
        soundChanged() { if (alive) refreshSpeak(); },
        destroy() { alive = false; busy = true; nudge.stop(); unVoices(); JN.speakStop(); },
        test: {
          state: () => ({ mode: st.mode, qi, n: qs.length, busy, phase: !q || busy ? "wait" : st.mode === "say" ? "say" : "find", expected: q ? expectedSet() : [], said, heard, mistakes,
            nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(), bubbles: bbNow(), bbGot, completed, card: !!(doneCard && doneCard.isConnected) }),
          questions: () => qs.map((x) => ({ words: x.words.map((w) => w.w), targets: x.targets, base: x.base ? x.base.w : null })),
          promptText: () => (q ? promptText() : ""),
        },
      };
    },
  });
})();
