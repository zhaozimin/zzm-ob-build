/*
  [INPUT]: 依赖 intake.html 里每一步标题旁的问号 .help-btn，以及它用 aria-controls 指向的说明框 .help-pop。
  [OUTPUT]: 鼠标移到问号上就弹出这一步的说明，移开后收起；移进说明框里不收起，可以点里面的链接。点一下问号固定住，触屏和键盘用这种方式打开。再点一下、点别处、按 Esc、换到别的输入位置或换一步时收起。
  [POS]: intake.html 填写区的步骤说明。说明文字写在 intake.html，样式在 intake.css。不读写表单数据。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
(() => {
  const CLOSE_DELAY = 160; // 毫秒。鼠标从问号移到说明框要经过一段空隙
  let open = null;         // 正在显示的一份：{ button, pop, pinned }
  let timer = 0;

  function hide() {
    clearTimeout(timer);
    if (!open) return;
    open.pop.hidden = true;
    open.button.setAttribute('aria-expanded', 'false');
    open = null;
  }
  function show(button, pop, pinned) {
    if (open?.pop !== pop) hide();
    clearTimeout(timer);
    open = { button, pop, pinned };
    pop.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  }
  const outside = (node) => open && !open.button.contains(node) && !open.pop.contains(node);

  for (const button of document.querySelectorAll('.help-btn')) {
    const pop = document.getElementById(button.getAttribute('aria-controls'));
    const pinned = () => open?.pop === pop && open.pinned;
    for (const el of [button, pop]) {
      el.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') show(button, pop, pinned()); });
      el.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse' && !pinned()) timer = setTimeout(hide, CLOSE_DELAY); });
    }
    button.addEventListener('click', () => { if (pinned()) hide(); else show(button, pop, true); });
    pop.addEventListener('click', (event) => { if (event.target.closest('a')) hide(); });
  }

  for (const type of ['pointerdown', 'focusin']) document.addEventListener(type, (event) => { if (outside(event.target)) hide(); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    if (open.pop.contains(document.activeElement)) open.button.focus();
    hide();
  });
})();
