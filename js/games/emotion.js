/* 감정 표정 고르기 (감정표정) — 말·언어 방
   마음을 나타내는 낱말(기쁘다·슬프다·화나다·무섭다·놀랐다)과 얼굴 표정을 이어 봐요.
   - 쉬움(1~2단계): 낱말을 보고/듣고 맞는 표정 고르기
   - 보통(3~4단계): 표정을 보고 맞는 낱말 고르기
   - 어려움(5~6단계): 짧은 이야기(2~3문장)를 읽고, 주인공 기분에 맞는 표정을 고른 뒤 낱말도 고르기
   - 표정 그림은 이 파일에서 코드로 직접 그려요 (손그림풍 SVG, 색은 Art.COLORS · 선은 Art.INK). 사진·AI 그림·바깥 파일 없음.
   - 틀려도 벌 없음: 그 카드만 잠깐 흐려지고 "다시 찾아 봐요". 힌트(보호자 설정)와 "다시 읽어 줘요" 단추.
   - 이야기는 무섭거나 슬퍼도 끝에는 꼭 안심이 되게 끝나요.
   - 화면 문구(낱말·이야기 포함)는 lang/ko.js 의 g.emotion.* 에 있어요. 아래 TXT 는 그 문구를 꺼내 쓰는 표예요.
   - 소리는 JN.speak (기기 안 음성만). 마이크·카메라·바깥 요청 없음. 아이 이름·사진 등 개인정보 없음(이야기 속 이름은 지어낸 이름).
   - 쿠키 쟁반(수집, 보충 기획 3-2, 2026-11-29): 한 판(문제 5개)을 끝까지 하면 쟁반에 쿠키가 정해진 순서대로 하나씩 놓여요(무작위 아님, 12개).
     잘못 누른 횟수와 상관없이 1개(벌 없음). 12개가 다 놓이면 '완성 카드'로 끝이고 저절로 새로 시작하지 않아요.
     새로 시작은 보호자 설정의 '쿠키 쟁반 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.cookies, 바깥으로 보내지 않아요). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, shuffle = U.shuffle, pick = U.pick, L = JN.t;   // L: 화면 글자는 lang/ko.js 에서

  const TXT = {
    name: L("game.감정표정.name"),
    introW2F: L("g.emotion.introW2F"),
    introF2W: L("g.emotion.introF2W"),
    introStory: L("g.emotion.introStory"),
    sayW2F: L("g.emotion.sayW2F"),
    sayF2W: L("g.emotion.sayF2W"),
    sayStoryFace: L("g.emotion.sayStoryFace"),
    sayStoryWord: L("g.emotion.sayStoryWord"),
    again: L("g.word.again"),
    reread: L("g.emotion.reread"),
    good: L("g.emotion.good"),
    title: L("g.emotion.title"),
    hintAlways: L("g.emotion.hintAlways"),
    hintButton: L("g.emotion.hintButton"),
    hintNone: L("g.word.hh.none"),
    parentNote: L("g.emotion.parentNote"),
  };

  /* 다섯 가지 마음: k=표정 이름, w=낱말 */
  const EM = [
    { k: "joy", w: L("g.emotion.word.joy") }, { k: "sad", w: L("g.emotion.word.sad") }, { k: "angry", w: L("g.emotion.word.angry") },
    { k: "scared", w: L("g.emotion.word.scared") }, { k: "surprised", w: L("g.emotion.word.surprised") },
  ];
  const emOf = (k) => EM.find((e) => e.k === k);
  const ALL = EM.map((e) => e.k);

  /* 이야기 (아이 일상, 2~3문장). 무섭거나 슬픈 이야기도 마지막은 안심 */
  const STORIES = [
    { k: "joy", text: L("g.emotion.story.1") },
    { k: "sad", text: L("g.emotion.story.2") },
    { k: "angry", text: L("g.emotion.story.3") },
    { k: "scared", text: L("g.emotion.story.4") },
    { k: "surprised", text: L("g.emotion.story.5") },
    { k: "sad", text: L("g.emotion.story.6") },
    { k: "joy", text: L("g.emotion.story.7") },
    { k: "scared", text: L("g.emotion.story.8") },
    { k: "angry", text: L("g.emotion.story.9") },
    { k: "surprised", text: L("g.emotion.story.10") },
  ];

  const STAGES = [
    { id: "e1", name: L("g.emotion.e1"), mode: "w2f", n: 2, pool: ["joy", "sad"], count: 5 },
    { id: "e2", name: L("g.emotion.e2"), mode: "w2f", n: 3, pool: ALL, count: 5 },
    { id: "e3", name: L("g.emotion.e3"), mode: "f2w", n: 3, pool: ALL, count: 5 },
    { id: "e4", name: L("g.emotion.e4"), mode: "f2w", n: 5, pool: ALL, count: 5 },
    { id: "e5", name: L("g.emotion.e5"), mode: "story", n: 3, pool: ALL, count: 5 },
    { id: "e6", name: L("g.emotion.e6"), mode: "story", n: 5, pool: ALL, count: 5 },
  ];
  const T = { okMs: 900, missMs: 1200 };

  /* 쿠키 쟁반 12개 (정해진 순서): 무늬 4가지 × 반죽 색 3가지. 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·책장·카드첩…)과 겹치지 않게 '쿠키'예요. 표정은 놀이 문제와 헷갈리지 않게 얼굴·글자 없음 */
  const CK_MAX = 12;
  const CK_COLORS = ["#E9C27E", "#C99466", "#F2D9A6"];
  const CK_DOT = "#7A5A44";
  function cookieBody(i) {
    const INK = Art.INK || "#4A3F37", W = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = CK_COLORS[Math.floor(i / 4) % 3], pat = i % 4;
    let b = `<path d="M30 7 C43 6 54 17 53 31 C52 44 42 53 29 53 C16 52 6 42 7 29 C8 16 18 7 30 7 Z" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (pat === 1) b += `<circle cx="22" cy="21" r="3.2" fill="${CK_DOT}"/><circle cx="37" cy="18" r="2.8" fill="${CK_DOT}"/><circle cx="40" cy="33" r="3.2" fill="${CK_DOT}"/><circle cx="25" cy="38" r="2.8" fill="${CK_DOT}"/><circle cx="31" cy="28" r="2.4" fill="${CK_DOT}"/>`;   // 초코 칩
    else if (pat === 2) b += `<path d="M18 22 H42 M16 31 H44 M18 40 H42 M22 15 V45 M30 13 V47 M38 15 V45" stroke="${CK_DOT}" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>`;   // 격자
    else if (pat === 3) b += `<path d="M30 17 L33 26 L42 26 L35 32 L38 41 L30 35 L22 41 L25 32 L18 26 L27 26 Z" fill="${W}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;   // 별 설탕
    return b;
  }
  const cookieSvg = (i) => `<svg viewBox="0 0 60 60" aria-hidden="true">${cookieBody(i)}</svg>`;
  /* 쿠키 쟁반 그림 (가로 260 × 세로 200): 4칸 × 3줄 정해진 자리 */
  function traySvg() {
    const C = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="252" height="192" rx="16" fill="${C.sky || "#82ADD3"}" stroke="${INK}" stroke-width="2.4"/>`;
    b += `<rect x="12" y="12" width="236" height="176" rx="10" fill="${C.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="1.6"/>`;
    for (let i = 0; i < CK_MAX; i++) {
      const col = i % 4, row = Math.floor(i / 4), x = 18 + col * 58, y = 16 + row * 58;
      b += `<g transform="translate(${x} ${y}) scale(.8)">${cookieBody(i)}</g>`;
    }
    return `<svg viewBox="0 0 260 200" aria-hidden="true">${b}</svg>`;
  }
  const CK_ICON = `<svg viewBox="0 0 60 60" aria-hidden="true"><path class="ck-o" d="M30 7 C43 6 54 17 53 31 C52 44 42 53 29 53 C16 52 6 42 7 29 C8 16 18 7 30 7 Z"/><circle class="ck-d" cx="22" cy="22" r="3.4"/><circle class="ck-d" cx="38" cy="21" r="3"/><circle class="ck-d" cx="36" cy="37" r="3.4"/><circle class="ck-d" cx="23" cy="38" r="3"/></svg>`;

  /* ---------- 표정 그림 (손그림풍, 코드로 직접) ---------- */
  const FILL = { joy: "#EFC25E", sad: "#B9CCDA", angry: "#E8A084", scared: "#CDBFD0", surprised: "#F1D57F" };
  function faceArt(k, label) {
    const C = Art.COLORS, INK = Art.INK, TX = Art.TEXT || INK;
    const pen = (d, w, col, extra) => '<path d="' + d + '" fill="none" stroke="' + (col || TX) + '" stroke-width="' + (w || 3.2) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || "") + "/>";
    const dot = (x, y, r) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 1.1) + '" fill="' + TX + '"/><circle cx="' + (x + r * 0.35) + '" cy="' + (y - r * 0.4) + '" r="' + (r * 0.34) + '" fill="#FFF9EE"/>';
    const wide = (x, y, r, pr) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFF9EE" stroke="' + TX + '" stroke-width="2.4"/><circle cx="' + x + '" cy="' + (y + 0.6) + '" r="' + pr + '" fill="' + TX + '"/><circle cx="' + (x + pr * 0.4) + '" cy="' + (y - pr * 0.3) + '" r="' + (pr * 0.32) + '" fill="#FFF9EE"/>';
    const cheek = (x, y, op) => '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="4.4" fill="' + C.cheek + '" opacity="' + op + '"/>';
    const drop = (x, y, s) => '<path d="M' + x + " " + y + " Q" + (x - 5 * s) + " " + (y + 9 * s) + " " + x + " " + (y + 12 * s) + " Q" + (x + 5 * s) + " " + (y + 9 * s) + " " + x + " " + y + 'Z" fill="#C4DDF0" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>';
    let f = "";
    if (k === "joy") {
      f = pen("M29 48 Q36 38 43 48", 3.4) + pen("M57 48 Q64 38 71 48", 3.4) + cheek(24, 60, 0.55) + cheek(76, 60, 0.55) +
        '<path d="M33 60 Q50 82 67 60 Q50 65 33 60Z" fill="' + TX + '" stroke="' + TX + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M42 71 Q50 66 58 71 Q50 77 42 71Z" fill="' + C.cheek + '"/>';
    } else if (k === "sad") {
      f = pen("M26 43 Q35 41 43 34", 3) + pen("M74 43 Q65 41 57 34", 3) + dot(36, 50, 3.7) + dot(64, 50, 3.7) +
        pen("M38 73 Q50 63 62 73", 3.2) + drop(29, 56, 1) + cheek(22, 64, 0.3) + cheek(78, 64, 0.3);
    } else if (k === "angry") {
      f = pen("M25 34 L44 43", 4) + pen("M75 34 L56 43", 4) + dot(36, 51, 3.5) + dot(64, 51, 3.5) +
        pen("M37 72 Q50 63 63 72", 3.4) + cheek(24, 62, 0.65) + cheek(76, 62, 0.65) +
        pen("M68 17 Q73 19 73 24 M82 17 Q77 19 77 24 M68 31 Q73 29 73 24 M82 31 Q77 29 77 24", 2.6, C.red);
    } else if (k === "scared") {
      f = pen("M26 37 L43 30", 3) + pen("M74 37 L57 30", 3) + wide(36, 47, 7, 2.4) + wide(64, 47, 7, 2.4) +
        pen("M35 71 Q40 64 45 71 Q50 78 55 71 Q60 64 65 71", 3.2) + drop(81, 32, 1.1);
    } else {
      f = pen("M27 31 Q35 22 43 31", 3) + pen("M57 31 Q65 22 73 31", 3) + wide(36, 47, 7.4, 3.4) + wide(64, 47, 7.4, 3.4) +
        '<ellipse cx="50" cy="71" rx="6" ry="8" fill="' + TX + '"/><ellipse cx="50" cy="74" rx="3.2" ry="3.4" fill="' + C.cheek + '" opacity=".8"/>' + cheek(23, 62, 0.4) + cheek(77, 62, 0.4);
    }
    const body = '<path d="M50 9 C73 8 92 27 91 51 C90 74 72 92 49 91 C27 90 8 73 9 49 C10 27 28 10 50 9Z" fill="' + FILL[k] + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M26 28 Q34 17 46 15" fill="none" stroke="#FFF9EE" stroke-width="4" stroke-linecap="round" opacity=".55"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="' + String(label).replace(/[&<>"]/g, "") + '" style="overflow:visible">' + body + f + "</svg>";
  }
  const faceLabel = (k) => L("g.emotion.face", { word: emOf(k).w });

  /* ---------- 문제 만들기 ---------- */
  function makeQuestions(st) {
    const qs = [], pool = st.pool.slice();
    let last = "", lastStory = -1;
    for (let i = 0; i < st.count; i++) {
      let ans, story = null;
      if (st.mode === "story") {
        let idx; do { idx = U.rnd(STORIES.length); } while (idx === lastStory && STORIES.length > 1);
        lastStory = idx; story = STORIES[idx]; ans = story.k;
      } else {
        let t = 0; do { ans = pick(pool); t++; } while (ans === last && t < 20);
      }
      last = ans;
      const others = shuffle(ALL.filter((k) => k !== ans && pool.indexOf(k) >= 0)).slice(0, st.n - 1);
      const cands = shuffle([ans].concat(others));
      qs.push({ ans, story, cands, wordCands: shuffle([ans].concat(shuffle(ALL.filter((k) => k !== ans)).slice(0, st.n - 1))) });
    }
    return qs;
  }

  JN.registerGame({
    id: "감정표정", stages: STAGES, name: TXT.name,
    /* 걸음마다 조금씩 어렵게 (2026-12-02): 쉬움 1은 3걸음부터 '화나요'·5걸음엔 '무서워요'도 섞이고,
       보기 3장 단계는 4걸음부터 4장, 5장 단계(이미 다섯 마음 모두)는 3걸음부터 문제가 하나·둘 더 나와요 */
    tune: (st, f) => {
      const k = Math.round(Math.max(0, Math.min(1, f || 0)) * 4);
      if (st.id === "e1") { st.pool = st.pool.concat(k >= 2 ? ["angry"] : [], k >= 4 ? ["scared"] : []); return st; }
      if (st.n === 3 && k >= 3) st.n = 4;
      if (st.n >= 5) st.count = st.count + (k >= 2 ? 1 : 0) + (k >= 4 ? 1 : 0);
      return st;
    },
    hintHelp: { always: TXT.hintAlways, button: TXT.hintButton, none: TXT.hintNone },
    extraSettings: [{ key: "wordSound", type: "select", label: L("g.word.x.sound"), sub: L("g.sentence.x.sound.sub"),
      def: "tap", options: [["tap", L("g.word.x.sound.tap")], ["off", L("common.off")]], shareWith: ["낱말그림", "문장만들기"] }],
    parentNote: TXT.parentNote,
    /* 보호자 설정의 '쿠키 쟁반 비우기': 지우는 것은 이 아이의 쿠키 수(mem.cookies)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "cookies", max: CK_MAX, label: L("g.emotion.reset.label"), sub: L("g.emotion.reset.sub"), button: L("g.emotion.reset.btn"), confirm: L("g.emotion.reset.confirm"), done: L("g.emotion.reset.done"), nowKey: "g.emotion.reset.now" },
    chart: { key: "time", label: L("common.time"), unit: L("common.unit.sec") },
    describe: (e) => L("g.emotion.describe", { q: e.questions || 5, time: U.fmtTime(e.time), n: e.mistakes || 0 }) + (e.hints ? L("g.number.describe.hint", { n: e.hints }) : ""),
    intro: (st) => st.mode === "w2f" ? TXT.introW2F : st.mode === "f2w" ? TXT.introF2W : TXT.introStory,
    mount(ctx) {
      const st = ctx.stage, set = ctx.settings, mode = set.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("sn-board", "em-board");
      const top = h("div", { class: "em-top", id: "emTop" });
      const area = h("div", { class: "sn-area em-area", id: "emArea" });
      board.append(top, area);
      const prog = h("span", { class: "qprog" });
      /* 쿠키 쟁반 (상태 칸): 쿠키 그림 + n/12 */
      const ckNow = () => Math.max(0, Math.min(CK_MAX, mem.cookies | 0));
      const ckTxt = h("span", { class: "em-ckn" }), ckIcon = h("i", { class: "ck-i", "aria-hidden": "true", svg: CK_ICON });
      const ckChip = h("span", { class: "em-ck" }, ckIcon, ckTxt);
      const paintCK = () => { ckTxt.textContent = ckNow() + "/" + CK_MAX; ckChip.setAttribute("aria-label", L("g.emotion.ck.aria", { n: ckNow(), max: CK_MAX })); };
      paintCK(); ctx.status(h("span", { class: "em-stat" }, prog, ckChip));
      let ckGot = 0, completed = false, doneCard = null, ended = false;
      const qs = makeQuestions(st);
      let qi = -1, q = null, step = "face", busy = true, mistakes = 0, hints = 0, heard = 0, hinted = 0, phase = "wait", alive = true, answerK = -1;
      const canSpeak = () => !!set.sound && set.wordSound !== "off" && JN.speakAvailable();
      const wantSpeak = () => !!set.sound && set.wordSound !== "off";
      /* 첫 판 손짓 도우미: 맞는 표정 카드·낱말 카드를 가리켜요 */
      const nudge = U.nudge(ctx, () => (alive && !busy && q && phase === "pick" ? area.querySelector('.em-card[data-k="' + answerK + '"]') : null));

      function speakSlot(text) {
        const slot = h("span", { class: "wd-spk" }); slot.dataset.text = text; fillSpeak(slot); return slot;
      }
      function fillSpeak(slot) {
        slot.textContent = "";
        if (canSpeak()) {
          const b = h("button", { type: "button", class: "speak", id: "emSpeak", "aria-label": L("g.word.listen"), svg: Art.icon("소리켬") });
          U.tap(b, () => { if (JN.speak(slot.dataset.text)) heard++; });
          slot.appendChild(b);
        } else if (wantSpeak()) slot.appendChild(h("span", { class: "wd-nosound", text: L("g.word.nosound") }));
      }
      const refreshSpeak = () => board.querySelectorAll(".wd-spk").forEach(fillSpeak);
      function paintProg() {
        prog.textContent = "";
        const d = h("span", { class: "jn-dots", "aria-hidden": "true" });
        for (let i = 0; i < qs.length; i++) d.appendChild(h("i", { class: i < qi ? "on" : i === qi ? "now" : null }));
        prog.append(d, " " + (qi + 1) + " / " + qs.length);
      }

      /* 위쪽: 문제 (낱말 / 표정 / 이야기) */
      function paintTop() {
        top.textContent = ""; top.className = "em-top";
        if (st.mode === "w2f") {
          const w = emOf(q.ans).w;
          top.appendChild(h("div", { class: "sn-bubble jn-bubble em-q" }, speakSlot(w), h("b", { id: "emWord", text: w })));
        } else if (st.mode === "f2w") {
          top.classList.add("pic");
          top.appendChild(h("span", { class: "em-big", id: "emFace", svg: faceArt(q.ans, faceLabel(q.ans)) }));
        } else {
          top.classList.add("story");
          if (step === "word") top.appendChild(h("span", { class: "em-big small", id: "emFace", svg: faceArt(q.ans, faceLabel(q.ans)) }));
          const re = h("button", { type: "button", class: "jn-btn jn-btn--quiet em-reread", id: "emReread" }, TXT.reread);
          U.tap(re, () => { if (JN.speak(q.story.text)) heard++; });
          const bubble = h("div", { class: "sn-bubble jn-bubble em-story" }, speakSlot(q.story.text), h("b", { id: "emStory", text: q.story.text }));
          top.appendChild(bubble);
          if (canSpeak()) top.appendChild(re);
        }
      }
      /* 아래쪽: 고르는 카드 (표정 카드 또는 낱말 카드) */
      function paintCards() {
        area.textContent = ""; area.className = "sn-area em-area";
        const faceStep = (st.mode === "w2f") || (st.mode === "story" && step === "face");
        const keys = faceStep ? q.cands : q.wordCands;
        answerK = keys.indexOf(q.ans);
        const grid = h("div", { class: "em-grid n" + keys.length + (faceStep ? " faces" : " words"), id: "emGrid" });
        keys.forEach((k, i) => {
          const b = faceStep
            ? h("button", { type: "button", class: "sn-card em-card", "data-k": String(i), "aria-label": faceLabel(k) }, h("i", { svg: faceArt(k, faceLabel(k)) }))
            : h("button", { type: "button", class: "sn-card em-card em-wordcard", "data-k": String(i), "aria-label": emOf(k).w }, h("b", { text: emOf(k).w }));
          U.tap(b, () => choose(i, keys));
          grid.appendChild(b);
        });
        area.appendChild(grid);
        if (mode === "always") { const b = grid.children[answerK]; if (b) b.classList.add("big"); }
        phase = "pick"; busy = false; hinted = 0; nudge.arm();
        ctx.say(st.mode === "w2f" ? TXT.sayW2F : st.mode === "f2w" ? TXT.sayF2W : step === "face" ? TXT.sayStoryFace : TXT.sayStoryWord);
      }
      function choose(i, keys) {
        if (busy) return;
        const b = area.querySelector('[data-k="' + i + '"]');
        if (!b || b.classList.contains("miss") || b.classList.contains("faded")) return;
        if (keys[i] === q.ans) {
          busy = true; b.classList.add("right"); JN.markRight(b); ctx.sound("ok"); nudge.ok();
          if (st.mode === "story" && step === "face") {
            ctx.say(TXT.good);
            ctx.later(() => { step = "word"; paintTop(); paintCards(); }, T.okMs / JN.TIME_SCALE);
          } else ctx.later(next, T.okMs / JN.TIME_SCALE);
          return;
        }
        mistakes++; nudge.wrong();   // 벌은 없어요: 그 카드만 잠깐 흐려지고 다시 고를 수 있어요
        b.classList.add("miss");
        const note = h("span", { class: "again-note", text: TXT.again });
        b.appendChild(note);
        ctx.later(() => { b.classList.remove("miss"); note.remove(); }, T.missMs / JN.TIME_SCALE);
      }
      function next() {
        if (!alive) return;
        qi++;
        if (qi >= qs.length) return end();
        q = qs[qi]; step = "face";
        paintProg(); paintTop();
        if (st.mode === "f2w") step = "word";
        paintCards();
      }
      function addCookie() {   // 쟁반에 쿠키 하나 (12개가 다 놓였으면 그대로)
        const n = ckNow();
        if (n >= CK_MAX) return false;
        mem.cookies = n + 1; ctx.saveMem(); ckGot++; if (n + 1 >= CK_MAX) completed = true;
        paintCK(); ckIcon.innerHTML = cookieSvg(n); ckIcon.classList.add("pop");
        ctx.later(() => { ckIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function end() {
        if (ended) return;
        ended = true; busy = true; phase = "end"; nudge.stop();
        const time = ctx.timer.stop();
        const grew = addCookie(), n = ckNow();
        const ckLine = L(completed ? "g.emotion.ck.line.full" : grew ? "g.emotion.ck.line.got" : "g.emotion.ck.line.again", { n, max: CK_MAX });
        const fin = () => ctx.finish({ cleared: mistakes <= 3, time, mistakes, hints, metrics: { questions: qs.length, heard },
          title: TXT.title, line: L("g.emotion.line", { n: qs.length }) + " · " + ckLine });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 쿠키 쟁반 완성 카드: 쿠키 12개가 정해진 자리에 놓인 쟁반 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "emDoneOk" }, L("g.emotion.done.ok"));
        doneCard = h("div", { class: "dw-done em-done", id: "emDone", role: "group", "aria-label": L("g.emotion.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: L("g.emotion.done.title") }), h("div", { class: "em-donetray", "aria-hidden": "true", svg: traySvg() }), h("p", { text: L("g.emotion.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(L("g.emotion.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || !q || phase !== "pick") return;
        const w = [...area.querySelectorAll(".em-card")].filter((b) => +b.dataset.k !== answerK && !b.classList.contains("faded"));
        if (!w.length) return;
        hints++; hinted++; pick(w).classList.add("faded");
      });
      const unVoices = JN.onVoices(() => { if (alive) refreshSpeak(); });
      return {
        start() { ctx.timer.start(); next(); },
        resize() {},
        soundChanged() { if (alive) refreshSpeak(); },
        destroy() { alive = false; busy = true; nudge.stop(); unVoices(); JN.speakStop(); },
        test: {
          state: () => ({ mode: st.mode, qi, n: qs.length, busy, phase, step, answer: busy || !q ? -1 : answerK, ans: q ? q.ans : "", mistakes,
            nudgeShown: nudge.shown(), nudgeVisible: nudge.visible(), cookies: ckNow(), ckGot, completed, card: !!(doneCard && doneCard.isConnected) }),
          make: (i) => makeQuestions(STAGES[i]).map((x) => ({ ans: x.ans, cands: x.cands.slice(), wordCands: x.wordCands.slice(), story: x.story ? x.story.text : "" })),
          faceSvg: faceArt,
          stories: () => STORIES.map((s) => ({ k: s.k, text: s.text })),
        },
      };
    },
  });
})();
