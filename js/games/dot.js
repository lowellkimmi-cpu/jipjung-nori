/* 점 잇기 (그리기 놀이 방, 2026-11-30) — 숫자(높은 단계는 가나다) 순서대로 점을 톡톡 이으면 그림이 나와요
   - 그림은 이 파일 안의 점 좌표(가로·세로 0~100)로만 그려요. 새 그림 파일·새 캐릭터 없음.
   - 단계: 점 4~6개 → 7~8개 → 10~11개 → 12~15개 → 가나다 순서(점 7~11개)
   - 한 판 = 그림 3장. 벌 없음: 순서가 아닌 점을 누르면 그 점만 살짝 흔들리고, 다시 고르면 돼요.
   - 이미 이은 점을 다시 누르는 건 틀린 것으로 세지 않아요. 마지막 점을 이으면 첫 점으로 저절로 닫히고 그림에 색이 칠해져요.
   - 첫 판 손짓 도우미: 처음 하는 아이에게만, 두 번 막히거나 한참 가만있으면 손 그림이 다음 점을 가리켜요.
   - 모으기(수집) 장치는 아직 없어요 → 업무목록 '(이어서)' 줄. 점수·순위 없음. */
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
    chart: { key: "pics", label: T("g.dot.chart"), unit: T("g.dot.unit") },
    describe: (e) => T("g.dot.describe", { n: e.pics || DATA.picsPerGame, m: e.mistakes || 0, time: U.fmtTime(e.time) }),
    intro: () => T("g.dot.intro"),
    mount(ctx) {
      const st = ctx.stage, mode = ctx.settings.hintMode, board = ctx.board;
      board.classList.add("dt-board");
      const pad = h("div", { class: "dt-pad", role: "group", "aria-label": T("g.dot.pad.aria") });
      const caption = h("div", { class: "dt-cap", "aria-live": "polite" });
      board.append(pad, caption);
      const order = shuffle(st.pool.slice()).slice(0, DATA.picsPerGame);
      while (order.length < DATA.picsPerGame) order.push(pick(st.pool));
      let picNo = 0, pic = null, nextI = 0, mistakes = 0, hints = 0, busy = true, ended = false, dots = [], hit = 40;
      const prog = h("span", { class: "qprog" });
      ctx.status(prog);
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
      function end() {
        if (ended) return;
        ended = true; busy = true; nudge.stop();
        const time = ctx.timer.stop();
        ctx.finish({ cleared: mistakes <= DATA.passMistakes, time, mistakes, hints, metrics: { pics: DATA.picsPerGame, mistakes },
          title: T("g.dot.title", { n: DATA.picsPerGame }), line: T("g.dot.line"),
          bestKey: st.id, bestValue: time, higherBetter: false });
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
            phase: ended ? "end" : busy ? "wait" : "tap", nudgeShown: nudge.shown(), nudgeVisible: nudge.visible() }),
          minDists: () => Object.keys(PICS).map((k) => [k, Math.round(minDist(PICS[k].pts) * 10) / 10, PICS[k].pts.length]),
        },
      };
    },
  });
})();
