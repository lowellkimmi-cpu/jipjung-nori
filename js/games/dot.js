/* 점 잇기 (그리기 놀이 방, 2026-11-30) — 숫자(높은 단계는 가나다) 순서대로 점을 톡톡 이으면 그림이 나와요
   - 그림은 이 파일 안의 점 좌표(가로·세로 0~100)로만 그려요. 새 그림 파일·새 캐릭터 없음.
   - 단계: 점 4~6개 → 7~8개 → 10~11개 → 12~15개 → 가나다 순서(점 7~11개)
   - 한 판 = 그림 3장. 벌 없음: 순서가 아닌 점을 누르면 그 점만 살짝 흔들리고, 다시 고르면 돼요.
   - 이미 이은 점을 다시 누르는 건 틀린 것으로 세지 않아요. 마지막 점을 이으면 첫 점으로 저절로 닫히고 그림에 색이 칠해져요.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 다음 점을 가리켜요.
   - 크레용 상자(수집, 2026-12-01): 한 판(그림 3장)을 끝까지 하면 잘못 누른 점이 있어도 크레용이 정해진 순서대로 하나씩 상자에 들어가요(무작위 아님, 12개).
     12개가 다 모이면 완성 카드. 새로 시작은 보호자 설정의 '크레용 상자 비우기'에서만 해요. 아이별로 이 기기 안에만 저장돼요(mem.crayons). 점수·순위 없음. */
"use strict";
(function () {
  const U = JN.util, h = U.h, pick = U.pick, shuffle = U.shuffle, T = JN.t;
  const C = Art.COLORS || {};
  const r1 = (a) => a.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  function starPts() { const o = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 19 : 43; o.push([50 + r * Math.cos(a), 54 + r * Math.sin(a)]); } return r1(o); }
  function heartPts(n) { const o = []; for (let i = 0; i < n; i++) { const t = Math.PI * 2 * i / n; const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); o.push([50 + x * 2.5, 46 - y * 2.5]); } return r1(o); }
  /* 그림 12장: 점끼리 가장 가까운 거리가 12 이상이라(가로세로 100 기준) 아이 손가락으로 골라 누를 수 있어요 */
  const PICS = {
    집: { pts: [[50, 12], [86, 44], [86, 88], [14, 88], [14, 44]], fill: C.apricot || "#EB9468" },
    연: { pts: [[50, 8], [82, 40], [50, 92], [18, 40]], fill: C.sky || "#82ADD3" },
    텐트: { pts: [[50, 12], [90, 86], [62, 86], [50, 62], [38, 86], [10, 86]], fill: C.sage || "#93C08A" },
    물고기: { pts: [[10, 50], [32, 26], [62, 30], [88, 14], [76, 50], [88, 86], [62, 70], [32, 74]], fill: C.dustyblue || "#7FAAD0" },
    로켓: { pts: [[50, 8], [66, 32], [66, 68], [84, 88], [50, 78], [16, 88], [34, 68], [34, 32]], fill: C.rose || "#EE9A8A" },
    왕관: { pts: [[12, 28], [31, 52], [50, 16], [69, 52], [88, 28], [80, 84], [20, 84]], fill: C.mustard || "#F0B23A" },
    별: { pts: starPts(), fill: C.honey || "#F0AE45" },
    하트: { pts: heartPts(10), fill: C.pink || "#EF9D8D" },
    고양이: { pts: [[20, 12], [38, 32], [62, 32], [80, 12], [86, 44], [82, 66], [66, 84], [50, 88], [34, 84], [18, 66], [14, 44]], fill: C.sand || "#DDBE8E" },
    나무: { pts: [[50, 6], [74, 32], [59, 32], [82, 56], [65, 56], [90, 80], [57, 80], [57, 94], [43, 94], [43, 80], [10, 80], [35, 56], [18, 56], [41, 32], [26, 32]], fill: C.leaf || "#76A03E" },
    성: { pts: [[8, 92], [8, 20], [32, 20], [32, 40], [68, 40], [68, 20], [92, 20], [92, 92], [62, 92], [62, 68], [38, 68], [38, 92]], fill: C.lilac || "#BC93CC" },
  };
  const GANADA = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차", "카", "타", "파", "하"];
  const DATA = {
    stages: [
      { id: "d5", name: T("g.dot.s1"), pool: ["집", "연", "텐트"], ganada: false },
      { id: "d8", name: T("g.dot.s2"), pool: ["물고기", "로켓", "왕관"], ganada: false },
      { id: "d10", name: T("g.dot.s3"), pool: ["별", "하트", "고양이"], ganada: false },
      { id: "d15", name: T("g.dot.s4"), pool: ["나무", "성", "고양이"], ganada: false },
      { id: "dk", name: T("g.dot.s5"), pool: ["왕관", "물고기", "로켓", "별", "하트", "고양이"], ganada: true },
    ],
    picsPerGame: 3, passMistakes: 3, timing: { showPicMs: 1500 },
  };
  /* 크레용 상자 12개 (정해진 순서): 크레용 색 12가지 + 겉종이 무늬 4가지(줄·물결·점·톱니). 색만으로 구별하지 않게 무늬도 함께 바뀌어요.
     다른 놀이의 모음(꽃·구슬·우표·조약돌·이불·별·양말·기차·꿀단지·풍선·연·액자·보따리·열쇠·말풍선·조개·쿠키·등불·도장…)과 겹치지 않게 '크레용'이에요.
     그리기 놀이 방과 어울리는 그림 도구. 얼굴·글자 없음 */
  const CR_MAX = 12;
  const CR_COLORS = ["#E9827A", "#F2A65E", "#F2CF5B", "#9CC97A", "#6FB3A8", "#7FA8D8", "#A493D2", "#E59AB8", "#B98A63", "#8EC5E8", "#C9D96A", "#F0B49A"];
  function crayonBody(i) {
    const INK = Art.INK || "#4A3F37", W = (Art.COLORS && Art.COLORS.white) || "#FFFDF7";
    const c = CR_COLORS[i % CR_MAX], pat = i % 4;
    let b = `<path d="M7 20 L12 6 L17 20 Z" fill="${c}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;   // 뾰족한 끝
    b += `<rect x="5" y="19" width="14" height="50" rx="2.5" fill="${c}" stroke="${INK}" stroke-width="1.8"/>`;
    b += `<rect x="5" y="30" width="14" height="28" fill="${W}" stroke="${INK}" stroke-width="1.4"/>`;                    // 겉종이
    const marks = [
      `<path d="M5 37 H19 M5 44 H19 M5 51 H19" stroke="${c}" stroke-width="2.6"/>`,                                    // 줄
      `<path d="M5 40 Q8.5 36 12 40 T19 40 M5 49 Q8.5 45 12 49 T19 49" fill="none" stroke="${c}" stroke-width="2.4"/>`,  // 물결
      `<circle cx="9" cy="37" r="2" fill="${c}"/><circle cx="15" cy="44" r="2" fill="${c}"/><circle cx="9" cy="51" r="2" fill="${c}"/>`,   // 점
      `<path d="M5 41 L8.5 37 L12 41 L15.5 37 L19 41 M5 50 L8.5 46 L12 50 L15.5 46 L19 50" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`,   // 톱니
    ];
    b += marks[pat];
    return b;
  }
  const crayonSvg = (i) => `<svg viewBox="0 0 24 74" aria-hidden="true">${crayonBody(i)}</svg>`;
  /* 크레용 상자 그림 (가로 260 × 세로 220): 두 칸 상자에 6개씩 정해진 자리 */
  function boxSvg() {
    const C2 = Art.COLORS || {}, INK = Art.INK || "#4A3F37";
    let b = `<rect x="4" y="4" width="252" height="212" rx="16" fill="${C2.paper || "#FDF6E6"}" stroke="${INK}" stroke-width="2.4"/>`;
    for (let r = 0; r < 2; r++) {
      const y = 14 + r * 102;
      b += `<rect x="18" y="${y + 58}" width="224" height="30" rx="6" fill="${C2.sky || "#82ADD3"}" stroke="${INK}" stroke-width="2.2"/>`;   // 상자 앞판
    }
    for (let i = 0; i < CR_MAX; i++) {
      const col = i % 6, row = Math.floor(i / 6), x = 30 + col * 35, y = 14 + row * 102 + (col % 2 ? 4 : 0);
      b += `<g transform="translate(${x} ${y}) scale(1.1)">${crayonBody(i)}</g>`;
    }
    for (let r = 0; r < 2; r++) {   // 앞판을 크레용 앞에 한 번 더 (크레용 아래쪽이 상자 안에 들어간 것처럼)
      const y = 14 + r * 102;
      b += `<rect x="18" y="${y + 66}" width="224" height="22" rx="6" fill="${C2.sky || "#82ADD3"}" stroke="${INK}" stroke-width="2.2"/>`;
    }
    return `<svg viewBox="0 0 260 220" aria-hidden="true">${b}</svg>`;
  }
  const CR_ICON = `<svg viewBox="0 0 24 74" aria-hidden="true"><path class="cr-o" d="M7 20 L12 6 L17 20 Z"/><rect class="cr-o" x="5" y="19" width="14" height="50" rx="2.5"/><rect class="cr-w" x="5" y="30" width="14" height="28"/></svg>`;
  const minDist = (p) => { let m = 1e9; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) m = Math.min(m, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1])); return m; };
  /* 숫자·글자 자리: 꼭짓점의 바깥쪽(두 변 사이를 반으로 나눈 방향)으로 조금, 안으로 꺾인 점은 그림 안쪽으로.
     앞 글자와 겹치면 반대쪽 → 옆쪽 순서로 옮겨요 */
  function labelSpots(pts) {
    const n = pts.length; let area = 0;
    for (let k = 0; k < n; k++) { const [x1, y1] = pts[k], [x2, y2] = pts[(k + 1) % n]; area += x1 * y2 - x2 * y1; }
    const sg = area > 0 ? 1 : -1, cl = (v) => Math.max(4, Math.min(96, v)), out = [];
    const nrm = (dx, dy) => { const d = Math.hypot(dx, dy) || 1; return [sg * dy / d, -sg * dx / d]; };
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i], [px, py] = pts[(i - 1 + n) % n], [nx, ny] = pts[(i + 1) % n];
      const a1 = nrm(x - px, y - py), a2 = nrm(nx - x, ny - y);
      let dx = a1[0] + a2[0], dy = a1[1] + a2[1]; const d = Math.hypot(dx, dy);
      if (d < 0.2) { dx = a1[0]; dy = a1[1]; } else { dx /= d; dy /= d; }
      if (((x - px) * (ny - y) - (y - py) * (nx - x)) * sg < 0) { dx = -dx; dy = -dy; }
      const cands = [[dx, dy], [-dx, -dy], [dy, -dx], [-dy, dx]].map(([ux, uy]) => [cl(x + ux * 8.5), cl(y + uy * 8.5 + 2)]);
      const free = (c) => out.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) >= 8) && pts.every((q) => Math.hypot(q[0] - c[0], q[1] - 2 - c[1]) >= 6);
      out.push(cands.find(free) || cands[0]);
    }
    return out;
  }

  JN.registerGame({
    id: "점잇기", stages: DATA.stages,
    hintHelp: { always: T("g.dot.hh.always"), button: T("g.dot.hh.button"), none: T("g.dot.hh.none") },
    parentNote: T("g.dot.parentNote"),
    /* 보호자 설정의 '크레용 상자 비우기': 지우는 것은 이 아이의 크레용 수(mem.crayons)뿐이에요. 놀이 기록은 그대로 */
    memReset: { key: "crayons", max: CR_MAX, label: T("g.dot.reset.label"), sub: T("g.dot.reset.sub"), button: T("g.dot.reset.btn"), confirm: T("g.dot.reset.confirm"), done: T("g.dot.reset.done"), nowKey: "g.dot.reset.now" },
    chart: { key: "pics", label: T("g.dot.chart"), unit: T("g.dot.unit") },
    describe: (e) => T("g.dot.describe", { n: e.pics || DATA.picsPerGame, m: e.mistakes || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.dot.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board, mem = ctx.mem;
      board.classList.add("dt-board");
      const pad = h("div", { class: "dt-pad", role: "group", "aria-label": T("g.dot.pad.aria") });
      const caption = h("div", { class: "dt-cap", "aria-live": "polite" });
      board.append(pad, caption);
      const order = shuffle(st.pool.slice()).slice(0, DATA.picsPerGame);
      while (order.length < DATA.picsPerGame) order.push(pick(st.pool));
      let picNo = 0, pic = null, nextI = 0, mistakes = 0, hints = 0, busy = true, ended = false, dots = [], hit = 40;
      const prog = h("span", { class: "qprog" });
      /* 크레용 상자 (상태 칸): 크레용 그림 + n/12 */
      const crNow = () => Math.max(0, Math.min(CR_MAX, mem.crayons | 0));
      const crTxt = h("span", { class: "dt-crn" }), crIcon = h("i", { class: "cr-i", "aria-hidden": "true", svg: CR_ICON });
      const crChip = h("span", { class: "dt-cr" }, crIcon, crTxt);
      const paintCR = () => { crTxt.textContent = crNow() + "/" + CR_MAX; crChip.setAttribute("aria-label", T("g.dot.cr.aria", { n: crNow(), max: CR_MAX })); };
      paintCR(); ctx.status(h("span", { class: "dt-stat" }, prog, crChip));
      let crGot = 0, completed = false, doneCard = null;
      const nudge = U.nudge(ctx, () => (!busy && dots[nextI] ? dots[nextI] : null),
        { side: () => { const sp = pic && labelSpots(pic.pts)[nextI]; return sp && sp[1] > pic.pts[nextI][1] + 2 ? "up" : "down"; } });   // 숫자가 점 아래에 있으면 손은 위에서 와요
      const lab = (i) => (st.ganada ? GANADA[i] : String(i + 1));

      function svgFor() {
        const p = pic.pts, done = p.slice(0, nextI);
        let b = "";
        if (nextI >= p.length) b += `<polygon class="dt-fill" points="${p.map((q) => q.join(",")).join(" ")}" fill="${pic.fill}"/>`;
        if (done.length > 1) b += `<polyline class="dt-line" points="${done.map((q) => q.join(",")).join(" ")}${nextI >= p.length ? " " + p[0].join(",") : ""}"/>`;
        const spots = labelSpots(p);
        p.forEach((q, i) => { const [lx, ly] = spots[i]; b += `<text class="dt-lab${i < nextI ? " got" : ""}" x="${lx}" y="${ly}" text-anchor="middle">${lab(i)}</text>`; });
        return `<svg class="dt-svg" viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
      }
      function paint() {
        const old = pad.querySelector(".dt-svg");
        const tmp = document.createElement("div"); tmp.innerHTML = svgFor();
        if (old) old.replaceWith(tmp.firstChild); else pad.prepend(tmp.firstChild);
        dots.forEach((d, i) => {
          d.classList.toggle("got", i < nextI);
          d.classList.toggle("next", i === nextI && (mode === "always" || i === 0));
        });
      }
      function layout() {
        const W = board.clientWidth - 16, H = board.clientHeight - 16 - (caption.offsetHeight || 30);
        const S = Math.max(150, Math.floor(Math.min(W, H, 620)));
        pad.style.width = pad.style.height = S + "px";
        if (pic) { hit = Math.round(Math.max(30, Math.min(58, minDist(pic.pts) * S / 100 * 0.9))); dots.forEach((d) => { d.style.width = d.style.height = hit + "px"; }); }
      }
      function nextPic() {
        if (!ctx.alive()) return;
        if (picNo >= DATA.picsPerGame) return end();
        const name = order[picNo];
        pic = Object.assign({ name }, PICS[name]); nextI = 0; busy = false;
        prog.textContent = (picNo + 1) + " / " + DATA.picsPerGame;
        pad.querySelectorAll(".dt-dot").forEach((d) => d.remove());
        dots = pic.pts.map(([x, y], i) => {
          const d = h("span", { class: "dt-dot", role: "button", tabindex: "0", "data-i": String(i), "aria-label": T("g.dot.dot.aria", { l: lab(i) }) });
          d.style.left = x + "%"; d.style.top = y + "%";
          d.addEventListener("pointerdown", (e) => { e.preventDefault(); tap(i); });
          d.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(i); } });
          pad.appendChild(d);
          return d;
        });
        caption.textContent = T("g.dot.cap.start", { l: lab(0) });
        paint(); layout();
        ctx.say(T(st.ganada ? "g.dot.say.startK" : "g.dot.say.start"));
        nudge.arm();
      }
      function tap(i) {
        if (busy) return;
        if (i < nextI) return;                         // 이미 이은 점: 그냥 둬요
        if (i !== nextI) {
          mistakes++; nudge.wrong();
          const d = dots[i]; d.classList.remove("no"); void d.offsetWidth; d.classList.add("no");
          ctx.later(() => d.classList.remove("no"), 500);
          if (mode === "always") { caption.textContent = T("g.dot.cap.next", { l: lab(nextI) }); dots[nextI].classList.add("next"); }
          else caption.textContent = T("g.dot.cap.miss");
          return;
        }
        nextI++; nudge.ok(); ctx.sound("tap");
        if (nextI >= pic.pts.length) {
          busy = true; nudge.stop(); paint(); ctx.sound("ok");
          const nm = pic.name;
          caption.textContent = T("g.dot.cap.done", { name: nm });
          ctx.say(T("g.dot.say.done", { name: nm }));
          pad.classList.add("shown");
          picNo++;
          ctx.later(() => { pad.classList.remove("shown"); nextPic(); }, DATA.timing.showPicMs / JN.TIME_SCALE);
          return;
        }
        caption.textContent = T("g.dot.cap.next", { l: lab(nextI) });
        paint();
      }
      function addCrayon() {   // 상자에 크레용 하나 (12개가 다 모였으면 그대로)
        const n = crNow();
        if (n >= CR_MAX) return false;
        mem.crayons = n + 1; ctx.saveMem(); crGot++; if (n + 1 >= CR_MAX) completed = true;
        paintCR(); crIcon.innerHTML = crayonSvg(n); crIcon.classList.add("pop");
        ctx.later(() => { crIcon.classList.remove("pop"); }, 900);
        return true;
      }
      function end() {
        if (ended) return;
        ended = true; busy = true; nudge.stop();
        const time = ctx.timer.stop();
        const grew = addCrayon(), n = crNow();
        const crLine = T(completed ? "g.dot.cr.line.full" : grew ? "g.dot.cr.line.got" : "g.dot.cr.line.again", { n, max: CR_MAX });
        const fin = () => ctx.finish({ cleared: mistakes <= DATA.passMistakes, time, mistakes, hints, metrics: { pics: DATA.picsPerGame, mistakes },
          title: T("g.dot.title", { n: DATA.picsPerGame }), line: T("g.dot.line") + " · " + crLine,
          bestKey: st.id, bestValue: time, higherBetter: false });
        if (completed) ctx.later(() => showDone(fin), Math.max(JN.ms(900), 40)); else fin();
      }
      /* 크레용 상자 완성 카드: 크레용 12개가 정해진 자리에 꽂힌 그림 + 따뜻한 말. '고마워요' 단추 하나. 저절로 새로 시작하지 않아요 */
      function showDone(nextFn) {
        if (!ctx.alive()) return;
        const ok = h("button", { type: "button", class: "jn-btn jn-btn--big", id: "dtDoneOk" }, T("g.dot.done.ok"));
        doneCard = h("div", { class: "dw-done dt-done", id: "dtDone", role: "group", "aria-label": T("g.dot.done.title") },
          h("div", { class: "dw-donecard" }, h("h2", { text: T("g.dot.done.title") }), h("div", { class: "dt-donebox", "aria-hidden": "true", svg: boxSvg() }), h("p", { text: T("g.dot.done.body") }), ok));
        board.appendChild(doneCard);
        U.onTap(ok, () => { if (doneCard && doneCard.isConnected) { doneCard.remove(); doneCard = null; nextFn(); } });
        ctx.say(T("g.dot.done.say"));
        try { ok.focus({ preventScroll: true }); } catch (e) { /* 포커스는 없어도 돼요 */ }
      }
      ctx.hint(mode === "button", () => {
        if (busy || !dots[nextI]) return;
        hints++;
        const d = dots[nextI]; d.classList.remove("pulse"); void d.offsetWidth; d.classList.add("pulse");
        caption.textContent = T("g.dot.cap.next", { l: lab(nextI) });
        ctx.later(() => d.classList.remove("pulse"), 2600);
      });
      return {
        start() { ctx.timer.start(); nextPic(); },
        resize: layout,
        destroy() { busy = true; nudge.stop(); },
        test: {
          state: () => ({ picNo, next: nextI, n: pic ? pic.pts.length : 0, name: pic ? pic.name : "", busy, mistakes, hints, hit, ganada: !!st.ganada,
            phase: ended ? "end" : busy ? "wait" : "tap", crayons: crNow(), crGot, completed, card: !!(doneCard && doneCard.isConnected), nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          minDists: () => Object.keys(PICS).map((k) => [k, Math.round(minDist(PICS[k].pts) * 10) / 10, PICS[k].pts.length]),
        },
      };
    },
  });
})();
