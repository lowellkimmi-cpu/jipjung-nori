/* 앱으로 설치 도우미 (index.html 과 install.html 이 같이 써요)
   - 안드로이드 크롬·PC 크롬/엣지: 브라우저가 "설치할 수 있어요"라고 알려 주면(beforeinstallprompt) 단추로 바로 설치
   - 아이폰·아이패드 사파리: 그런 신호가 없어서 안내 글만 보여 줘요
   - 바깥으로 보내는 것은 없어요. 기기 종류는 브라우저 정보로 화면에 보여 주는 데만 쓰고 저장하지 않아요. */
(function () {
  "use strict";
  window.JN = window.JN || {};
  let deferred = null;
  const subs = [];
  const notify = () => subs.forEach((fn) => { try { fn(); } catch (e) { /* 화면 갱신 실패는 무시 */ } });

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; notify(); });
  window.addEventListener("appinstalled", () => { deferred = null; notify(); });

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }
  function device() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return "ios";   // 아이패드(데스크톱 모드 표시)
    if (/Android/i.test(ua)) return "android";
    return "pc";
  }
  /* 카카오톡·네이버·인스타 같은 앱 안의 화면(인앱 브라우저)은 '앱으로 설치'를 아예 못 해요 (2026-12-01 갤럭시 폴드 카카오톡에서 확인) */
  function inApp() {
    const ua = navigator.userAgent || "";
    if (/KAKAOTALK/i.test(ua)) return "kakao";
    if (/NAVER\(inapp|NAVER\/|Whale\/.*NAVER/i.test(ua)) return "naver";
    if (/Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|BAND\//i.test(ua)) return "other";
    return "";
  }
  function isSamsung() { return /SamsungBrowser/i.test(navigator.userAgent || ""); }
  /* 바깥 브라우저(크롬·사파리)로 다시 여는 주소. 누를 때만 써요. 웹 주소(https)일 때만 만들어요 */
  function externalUrl() {
    if (!/^https:$/.test(location.protocol)) return "";
    const app = inApp(), dev = device(), here = location.origin + location.pathname;   // # 과 ? 는 빼요(남이 붙인 #Intent; 가 끼어들지 않게)
    if (app === "kakao") return "kakaotalk://web/openExternal?url=" + encodeURIComponent(here);
    if (app && dev === "android") return "intent://" + location.host + location.pathname + "#Intent;scheme=https;package=com.android.chrome;end";
    return "";
  }
  function canWork() { return /^https?:$/.test(location.protocol) && window.isSecureContext; }

  /* 카카오톡 등 앱 안의 화면은 아래 도구 막대(뒤로·새로고침)가 화면 맨 아래를 덮을 수 있어요 (2026-12-01 폴드 접은 화면에서 아래가 잘렸어요).
     html 에 in-app 표시를 붙이면 css/app.css 가 놀이 화면 아래에 여유를 줘요 */
  try { if (inApp()) document.documentElement.classList.add("in-app"); } catch (e) { /* 표시는 없어도 돼요 */ }
  window.JN.Install = {
    device, isStandalone, inApp, isSamsung, externalUrl,
    canPrompt() { return !!deferred; },
    /* 웹 주소(https)로 열었는지: file:// 이나 http(내 PC 밖) 에서는 설치가 안 돼요 */
    canWork,
    onChange(fn) { subs.push(fn); },
    async prompt() {
      if (!deferred) return "none";
      const ev = deferred; deferred = null; notify();
      try { await ev.prompt(); const r = await ev.userChoice; return r && r.outcome ? r.outcome : "done"; }
      catch (e) { return "error"; }
    },
  };
})();
