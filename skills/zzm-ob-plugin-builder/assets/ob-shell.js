/*
  [INPUT]: 依赖页面中 id="trial" 的试课票根链接；读取浏览器时区与语言，探测 edu 两站的连通速度。
  [OUTPUT]: 把票根链接改成当前网络更快的 edu 站体验课页，并带来源标记 src=ob-skill。
  [POS]: intake.html 与 plan-report.html 共用的页头脚本，与 ob-shell.css 配套。无其他职责。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
(() => {
  const trial = document.getElementById('trial');
  if (!trial) return;
  // ============================================================
  //  试课入口：时区先猜 .cn/.com，再用两站测速纠正
  //  与官网 cnHint.js 同一判定：大陆时区为主，简体中文偏好兜底
  // ============================================================
  const EDU = { com: 'https://edu.zhaozimin.com/', cn: 'https://edu.zhaozimin.cn/' };
  // ?p=u = 30 天体验课页；src=ob-skill 供 edu 记录注册来源「插件 skill」
  const TRIAL_QUERY = '?p=u&src=ob-skill';
  const CN_TIMEZONES = new Set(['Asia/Shanghai', 'Asia/Urumqi', 'Asia/Chongqing', 'Asia/Harbin', 'PRC']);

  function guessEdu() {
    let tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
    if (tz) return CN_TIMEZONES.has(tz) ? EDU.cn : EDU.com;
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
    return langs.some((l) => /^zh(?:[-_](?:cn|hans)(?:[-_].*)?)?$/i.test(l)) ? EDU.cn : EDU.com;
  }

  // 图片探测不受跨域限制；先加载成功的站点即当前网络更快的站点
  function probe(origin, timeout = 4000) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const timer = setTimeout(() => { img.src = ''; reject(); }, timeout);
      img.onload = () => { clearTimeout(timer); resolve(origin); };
      img.onerror = () => { clearTimeout(timer); reject(); };
      img.src = `${origin}favicon.png?probe=${Date.now()}`;
    });
  }

  function setTrial(origin) {
    trial.href = origin + TRIAL_QUERY;
    trial.title = `打开 ${new URL(origin).host} 的 30 天体验课`;
  }


  setTrial(guessEdu());
  Promise.any([probe(EDU.com), probe(EDU.cn)]).then(setTrial).catch(() => {});
})();
