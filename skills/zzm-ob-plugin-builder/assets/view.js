/*
  [INPUT]: 依赖 intake.html 里带 data-view 的区块、data-go 的切换按钮与教程区的锚点；读写浏览器本地的 zzm-ob-view。
  [OUTPUT]: 在「看使用教程」与「填写需求」之间切换。没去过填写区的先显示教程，去过的直接显示填写区；两边各记住滚动位置；点到教程小节的链接时自动切回教程。另负责教程里安装提示词的复制。
  [POS]: intake.html 两个区的切换。不碰表单数据，表单逻辑见 intake.js。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
(() => {
  const GUIDE = 'guide';
  const FORM = 'form';
  const KEY = 'zzm-ob-view';
  const $ = (id) => document.getElementById(id);
  const been = () => { try { return localStorage.getItem(KEY) === FORM; } catch { return false; } };
  const scrolled = { [GUIDE]: 0, [FORM]: 0 };
  let view = null;

  function show(next, anchor) {
    if (view) scrolled[view] = window.scrollY;
    view = next;
    for (const el of document.querySelectorAll('[data-view]')) el.hidden = el.dataset.view !== view;
    for (const tab of document.querySelectorAll('.switch [data-go]')) {
      const here = tab.dataset.go === view;
      tab.classList.toggle('zzm-btn--primary', here);
      if (here) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    }
    if (view === FORM) try { localStorage.setItem(KEY, FORM); } catch {}
    if (been()) { $('bar-text').textContent = '看完了，回去接着填。填过的内容都还在。'; $('bar-go').textContent = '回到填写需求 →'; }
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: scrolled[view], behavior: 'instant' });
  }

  for (const button of document.querySelectorAll('[data-go]')) button.addEventListener('click', () => show(button.dataset.go));
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && $(link.hash.slice(1));
    if (view === FORM && target?.closest(`[data-view="${GUIDE}"]`)) { event.preventDefault(); show(GUIDE, target); }
  });
  show(been() ? FORM : GUIDE);

  // ============================================================
  //  教程第 1 步：复制安装提示词，剪贴板不可用时选中全文
  // ============================================================
  const copy = $('install-copy');
  const label = copy.textContent;
  copy.addEventListener('click', async () => {
    const source = $('install');
    try { await navigator.clipboard.writeText(source.textContent); copy.textContent = '已复制'; }
    catch {
      getSelection().selectAllChildren(source);
      copy.textContent = '已选中，请手动复制';
    }
    setTimeout(() => { copy.textContent = label; }, 2000);
  });
})();
