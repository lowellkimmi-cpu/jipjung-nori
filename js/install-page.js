/* install.html 화면 동작: 지금 기기 알아보기 · 설치 단추 · 내 기기 안내를 맨 위로 */
(function () {
  "use strict";
  const I = window.JN.Install;
  const $ = (id) => document.getElementById(id);
  const btn = $("installBtn"), text = $("stateText"), result = $("installResult"), ext = $("openExternal");
  let waited = false;   // 설치 단추를 몇 초 기다려도 안 오면 '메뉴로 설치' 안내로 바꿔요

  function render() {
    const dev = I.device();
    for (const sec of document.querySelectorAll("[data-dev]")) {
      const mine = sec.dataset.dev === dev;
      sec.classList.toggle("mine", mine);
      const tag = sec.querySelector(".mine-tag");
      if (tag) tag.hidden = !mine;
    }
    btn.hidden = true;
    if (ext) ext.hidden = true;
    const T = window.JN.t;   // 글자는 lang/ko.js 에서
    if (I.isStandalone()) {
      text.textContent = T("inst.state.standalone");
    } else if (I.inApp()) {
      text.textContent = T(I.inApp() === "kakao" ? "inst.state.kakao" : "inst.state.inapp");
      const url = I.externalUrl();
      if (ext && url) { ext.href = url; ext.hidden = false; }
    } else if (!I.canWork()) {
      text.textContent = T("inst.state.nowork");
    } else if (I.canPrompt()) {
      text.textContent = T("inst.state.can");
      btn.hidden = false;
    } else if (dev === "ios") {
      text.textContent = T("inst.state.ios");
    } else if (!waited) {
      text.textContent = T("inst.state.wait");
    } else {
      text.textContent = T(I.isSamsung() ? "inst.state.samsung" : dev === "android" ? "inst.state.menu" : "inst.state.menuPc");
    }
  }

  btn.addEventListener("click", async () => {
    const r = await I.prompt();
    result.textContent = r === "accepted" ? window.JN.t("inst.result.ok") : r === "dismissed" ? window.JN.t("inst.result.no") : "";
  });
  /* 옛 화면이 폰에 남지 않게 (2026-12-01, 폴드+카카오톡에서 옛 설치 화면이 계속 보였어요):
     이 화면엔 놀이가 없으니 새 버전이 받아져 있으면 바로 바꾸고 한 번만 새로 읽어요. 다른 창이 열려 있으면 서비스워커가 기다려요. */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js").then((reg) => {
      const nudgeSw = (w) => { if (w && navigator.serviceWorker.controller) w.postMessage({ type: "SKIP_WAITING_IF_ALONE" }); };
      if (reg.waiting) nudgeSw(reg.waiting);
      reg.addEventListener("updatefound", () => { const w = reg.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed") nudgeSw(w); }); });
      reg.update().catch(() => {});
    }).catch(() => {});
  }
  I.onChange(render);
  render();
  setTimeout(() => { waited = true; render(); }, 4000);
})();
