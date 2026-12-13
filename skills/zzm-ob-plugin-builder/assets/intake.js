/*
  [INPUT]: 依赖 intake.html 填写区的表单元素；草稿、当前步骤与上一份需求单存在浏览器本地。
  [OUTPUT]: 渲染选项与步骤，逐步校验，点亮位置示意，生成并复制需求单提示词。VAULT_NEW 与 REF_LABEL 是需求单里的固定写法，check-plan.mjs 核对。
  [POS]: intake.html 填写区的全部逻辑。教程与填写之间的切换见 view.js。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
// ============================================================
//  选项数据：spot 对应左侧示意图的位置点
// ============================================================
const TRIGGERS = [
  { value: 'ribbon', label: '左侧功能栏图标', hint: '点一下图标就运行', spot: 'ribbon' },
  { value: 'command', label: '命令面板', hint: '⌘/Ctrl+P 搜命令，可绑快捷键', spot: 'palette' },
  { value: 'viewAction', label: '笔记右上角按钮', hint: '笔记标题栏的小图标', spot: 'view-action' },
  { value: 'editorMenu', label: '正文右键菜单', hint: '在笔记正文里右键', spot: 'editor-menu' },
  { value: 'fileMenu', label: '文件右键菜单', hint: '在文件列表里右键某个文件', spot: 'file-menu' },
  { value: 'statusClick', label: '点击状态栏', hint: '点右下角的状态文字', spot: 'statusbar' },
  { value: 'auto', label: '自动运行', hint: '打开、保存笔记等时机自动触发', spot: 'auto' },
];
const DISPLAYS = [
  { value: 'statusbar', label: '右下角状态栏', hint: '一行短信息，例如计数', spot: 'statusbar' },
  { value: 'rightPanel', label: '右侧边栏面板', hint: '笔记旁边的一整块内容', spot: 'right-panel' },
  { value: 'leftPanel', label: '左侧边栏面板', hint: '和文件列表并排的面板', spot: 'left-panel' },
  { value: 'tab', label: '新标签页', hint: '像笔记一样占满主区域', spot: 'tab' },
  { value: 'modal', label: '弹窗', hint: '居中弹出，用完关掉', spot: 'modal' },
  { value: 'notice', label: '右上角提示', hint: '几秒后自动消失的通知', spot: 'notice' },
  { value: 'inNote', label: '直接改笔记内容', hint: '结果写进笔记正文或属性', spot: 'note' },
];
const SETTINGS = [
  { value: 'no', label: '不需要设置页' },
  { value: 'ai', label: '交给 AI 判断' },
  { value: 'list', label: '我自己列' },
];
// 没有测试库的用户由 AI 带着新建，需求单里写 VAULT_NEW；SKILL.md 与 check-plan.mjs 认这句话
const VAULT_NEW = '还没有，请带我新建';
const VAULT_MODES = [
  { value: 'new', label: '还没有', hint: 'AI 带你新建一个，点几下就好' },
  { value: 'have', label: '已经有了', hint: '填它的名字或文件夹路径' },
];
const MODES = [{ value: 'template', label: '按问题填' }, { value: 'free', label: '自由描述' }];
// ============================================================
//  调用区：Skill ID + 中文名，不加 / 或 $，各家 AI 工具通用
//  未安装时给出 GitHub 与国内线路（Gitee 仓库 + npmmirror 下载源）；-g 装到用户目录 ~/.agents/skills，各工具共用；-y 跳过确认
//  装好后当前会话未必已加载新 Skill，故要求直接读 SKILL.md
// ============================================================
const SKILL_ID = 'zzm-ob-plugin-builder';
const SKILL_NAME = 'zzm-ob做插件';
const INVOKE_LINES = [
  `请使用 ${SKILL_ID}（${SKILL_NAME}）这个 Skill，按下方需求制作插件，并在指定测试库验证。`,
  `如果你还没有这个 Skill，先安装再继续：执行 npx skills add zhaozimin/zzm-ob-build -g -y；`
    + `装不上时改用国内线路 npx --registry=https://registry.npmmirror.com skills add https://gitee.com/ziminzhao/zzm-ob-build.git -g -y。`
    + `装到用户目录 ~/.agents/skills，让所有 AI 工具共用，不要装进当前项目，也不要只装给某一个工具。`
    + `装好后读取 ~/.agents/skills/${SKILL_ID}/SKILL.md，按其中的说明执行。`,
];
const DEFAULTS = { mode: 'template', refs: [] };
const ROUTES = [
  { value: 'local', label: '本地自用', hint: '装进你平时用的库' },
  { value: 'share', label: '发给别人用', hint: '打包好，解压就能装' },
  { value: 'market', label: '社区上架', hint: '按官方规则准备提交材料' },
];
// ============================================================
//  参考插件：数量不限，一款一行。每款都要写明想要哪个功能，AI 只学这一个
//  需求单里每款以 REF_LABEL 开头；SKILL.md 与 check-plan.mjs 认这四个字
// ============================================================
const REF_LABEL = '参考插件';
const REF_FIELDS = [
  { key: 'source', label: '插件名或 GitHub 地址', example: '例如 Kanban' },
  { key: 'want', label: '想要它的哪个功能', example: '例如 把卡片拖到另一列，笔记跟着改' },
];
const refsOf = (s) => s.refs ?? [];

// 「按问题填」的两问：要解决的问题 + 一个具体运作例子（例子直接作为验收条件）
// 有参考插件时，例子可留空，由 AI 读完源码后写进方案
const QUESTIONS = [
  { name: 'goal', label: '这个插件想解决什么问题？', required: () => true, example: '我每次都要手动给笔记补复习状态，希望插件帮我填。' },
  { name: 'walkthrough', label: '启动插件后会发生什么？用一个具体例子讲讲', required: (s) => !refsOf(s).length,
    example: '我打开一篇没有属性的笔记，点左侧图标。插件发现缺少 review 属性，就填入 review: todo，状态栏变成「待复习 3 篇」。已有 review: done 的笔记，点了也保持原样。' },
];
const SAMPLE = {
  trigger: ['ribbon', 'command'], display: ['inNote', 'statusbar'], settings: 'list',
  settingsItems: '默认复习状态，初始是 todo。', name: '复习状态助手', vaultMode: 'new', route: 'local',
};
const STORE_KEY = 'zzm-ob-intake-v4';
const form = document.getElementById('sheet');
const $ = (id) => document.getElementById(id);
const labelOf = (list, value) => list.find((o) => o.value === value)?.label ?? '';
const listOf = (values, source) => values.map((v) => labelOf(source, v)).join('、');

// ============================================================
//  步骤定义：ok 判定是否完成，miss 是未完成时的提示
// ============================================================
const needText = (s) => [
  ...(s.mode === 'free' ? [s.free] : QUESTIONS.filter((q) => s[q.name]).map((q) => `${q.label}\n${s[q.name]}`)),
  ...refsOf(s).map((r) => `${REF_LABEL}：${r.source}\n想要它的功能：${r.want}`),
].filter(Boolean).join('\n\n');
const STEPS = [
  { id: 'need', label: '具体需求', miss: '请填完标「必填」的问题。写了参考插件时，每一款都要写明是哪款、要哪个功能。',
    ok: (s) => (s.mode === 'free' ? Boolean(s.free) : QUESTIONS.every((q) => !q.required(s) || s[q.name]))
      && refsOf(s).every((r) => r.source && r.want) },
  { id: 'trigger', label: '启动方式', miss: '请至少选一个启动方式。',
    ok: (s) => s.trigger.length > 0 },
  { id: 'display', label: '显示位置', miss: '请至少选一个显示位置。',
    ok: (s) => s.display.length > 0 },
  { id: 'settings', label: '可改项', miss: '请选一项；选「我自己列」时写下想改的地方。',
    ok: (s) => s.settings === 'no' || s.settings === 'ai' || (s.settings === 'list' && Boolean(s.settingsItems)) },
  { id: 'finish', label: '名称与测试库', miss: '请选测试库和交付方式。选「已经有了」时填它的名字或路径。插件名称可留空。',
    ok: (s) => (s.vaultMode === 'new' || (s.vaultMode === 'have' && Boolean(s.vault))) && Boolean(s.route) },
  { id: 'review', label: '复制提示词', ok: () => false },
];
let current = 0;

// ============================================================
//  渲染
// ============================================================
function addCards(containerId, name, list, type) {
  const box = $(containerId);
  for (const opt of list) {
    const label = document.createElement('label');
    label.className = 'card';
    if (opt.spot) label.dataset.spot = opt.spot;
    const input = Object.assign(document.createElement('input'), { type, name, value: opt.value });
    const text = document.createElement('span');
    text.textContent = opt.label;
    if (opt.hint) text.append(Object.assign(document.createElement('small'), { textContent: opt.hint }));
    label.append(input, text);
    box.append(label);
  }
}

function renderQuestions() {
  for (const q of QUESTIONS) {
    const field = document.createElement('div');
    field.className = 'field';
    const label = Object.assign(document.createElement('label'), { htmlFor: `q-${q.name}`, textContent: q.label });
    label.append(Object.assign(document.createElement('span'), { className: 'req', id: `req-${q.name}` }));
    const input = Object.assign(document.createElement('textarea'), {
      id: `q-${q.name}`, name: q.name, className: 'zzm-input', placeholder: `例如：${q.example}`,
    });
    field.append(label, input);
    $('template-fields').append(field);
  }
}

let refCount = 0; // 只用来给输入框编不重复的 id
function addRef(ref = {}) {
  refCount += 1;
  const row = Object.assign(document.createElement('div'), { className: 'ref-row' });
  for (const f of REF_FIELDS) {
    const id = `ref-${f.key}-${refCount}`;
    const field = Object.assign(document.createElement('div'), { className: 'field' });
    const input = Object.assign(document.createElement('input'), { type: 'text', id, className: 'zzm-input', placeholder: f.example, value: ref[f.key] ?? '' });
    input.dataset.ref = f.key;
    field.append(Object.assign(document.createElement('label'), { htmlFor: id, textContent: f.label }), input);
    row.append(field);
  }
  const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'zzm-btn zzm-btn--sm zzm-btn--ghost ref-remove', textContent: '删掉' });
  remove.setAttribute('aria-label', '删掉这一款参考插件');
  remove.addEventListener('click', () => { row.remove(); edited(); $('ref-add').focus(); });
  row.append(remove);
  $('ref-rows').append(row);
  return row;
}
const refInput = (row, key) => row.querySelector(`[data-ref="${key}"]`);
const refValue = (row) => Object.fromEntries(REF_FIELDS.map((f) => [f.key, refInput(row, f.key).value.trim()]));
const refRows = () => [...$('ref-rows').children];
const refUsed = (ref) => Boolean(ref.source || ref.want);

function renderStepList() {
  STEPS.forEach((step, i) => {
    const li = document.createElement('li');
    const btn = Object.assign(document.createElement('button'), { type: 'button' });
    btn.innerHTML = '<span class="no"></span><span class="name"></span>';
    btn.querySelector('.no').textContent = i + 1;
    btn.querySelector('.name').textContent = step.label;
    btn.addEventListener('click', () => go(i));
    li.append(btn);
    $('steps').append(li);
    form.querySelector(`[data-step="${step.id}"] .step-count`).textContent = `第 ${i + 1} 步 / 共 ${STEPS.length} 步`;
  });
}

// ============================================================
//  状态读写：表单是唯一数据源
// ============================================================
function readState() {
  const s = { trigger: [], display: [], refs: refRows().map(refValue).filter(refUsed) };
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') { if (el.checked) s[el.name].push(el.value); }
    else if (el.type === 'radio') { if (el.checked) s[el.name] = el.value; else s[el.name] ??= ''; }
    else s[el.name] = el.value.trim();
  }
  return s;
}

function writeState(data) {
  for (const el of form.elements) {
    if (!el.name || !(el.name in data)) continue;
    const v = data[el.name];
    if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.includes(el.value);
    else if (el.type === 'radio') el.checked = v === el.value;
    else el.value = v ?? '';
  }
  if (data.refs) {
    $('ref-rows').replaceChildren();
    (data.refs.length ? data.refs : [{}]).forEach((ref) => addRef(ref)); // 至少留一行空的
  }
}

// copied：这份需求单已复制给 AI。previous：被清空或被新插件替换下来的上一份，可换回
let copied = false;
let previous = null;
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ state: readState(), step: current, copied, previous })); } catch {}
}
function load() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { return null; }
}

// ============================================================
//  换份：清空、做下一个插件、换回上一份共用这一条路径。换下来的内容都留在 previous，不会丢
// ============================================================
const written = (s) => Boolean(needText(s) || s.name);
function swapTo(next, step) {
  const s = readState();
  if (written(s)) previous = s;
  else if (next === previous) previous = null;
  copied = false;
  form.reset();
  writeState({ ...DEFAULTS, ...next });
  go(step);
}
function furthest() {
  const s = readState();
  let i = STEPS.length - 1;
  while (i > 0 && !reachable(i, s)) i -= 1;
  return i;
}

// ============================================================
//  提示词：格式与 SKILL.md「收需求」一节对齐
// ============================================================
function buildPrompt(s) {
  const settingsLine = {
    no: '不需要', ai: '交给 AI 判断', list: `需要，可改：${s.settingsItems || '（未填）'}`,
  }[s.settings] ?? '（未选）';
  return [
    ...INVOKE_LINES,
    '', 'Obsidian 插件需求单', '',
    `插件名称：${s.name || '（交给 AI 起名）'}`,
    `测试库：${s.vaultMode === 'new' ? VAULT_NEW : s.vault || '（未填）'}`,
    `触发入口：${listOf(s.trigger, TRIGGERS) || '（未选）'}`,
    `显示位置：${listOf(s.display, DISPLAYS) || '（未选）'}`,
    `设置页：${settingsLine}`,
    `交付方式：${labelOf(ROUTES, s.route) || '（未选）'}`,
    '', '功能需求', needText(s) || '（未填）',
  ].join('\n');
}

// ============================================================
//  导航：第 i 步可达 ⇔ 前面各步均已完成
// ============================================================
const reachable = (i, s) => STEPS.slice(0, i).every((step) => step.ok(s));

function go(i) {
  if (!reachable(i, readState())) return;
  current = i;
  for (const sec of form.querySelectorAll('[data-step]')) sec.hidden = sec.dataset.step !== STEPS[i].id;
  $('step-error').textContent = '';
  $('copy-status').textContent = '';
  $('after-copy').hidden = true;
  $('manual').hidden = true;
  refresh();
  save();
  form.querySelector(`[data-step="${STEPS[i].id}"] h1`).focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function next() {
  const s = readState();
  const step = STEPS[current];
  if (!step.ok(s)) { $('step-error').textContent = step.miss; return; }
  go(current + 1);
}

// ============================================================
//  刷新：条件字段、示意图、步骤进度、导航按钮、提示词
// ============================================================
function refresh() {
  const s = readState();
  $('settings-items-field').hidden = s.settings !== 'list';
  $('vault-field').hidden = s.vaultMode !== 'have';
  $('template-fields').hidden = s.mode === 'free';
  $('free-field').hidden = s.mode !== 'free';
  for (const q of QUESTIONS) $(`req-${q.name}`).textContent = q.required(s) ? '必填' : '选填，留空时照参考插件来';
  $('restore').hidden = !previous;
  if (previous) $('restore-text').textContent = `上一份需求单${previous.name ? `「${previous.name}」` : ''}还留着，随时可以换回来改。`;
  if (STEPS[current].id === 'settings') $('need-recap').textContent = needText(s) || '（第 1 步还没写需求）';

  const lit = new Set([
    ...s.trigger.map((v) => TRIGGERS.find((o) => o.value === v).spot),
    ...s.display.map((v) => DISPLAYS.find((o) => o.value === v).spot),
  ]);
  if (s.settings && s.settings !== 'no') lit.add('settings');
  for (const el of document.querySelectorAll('.app [data-spot]')) el.classList.toggle('on', lit.has(el.dataset.spot));

  const items = $('steps').children;
  STEPS.forEach((step, i) => {
    const li = items[i];
    li.dataset.ok = step.ok(s);
    if (i === current) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    li.querySelector('button').disabled = !reachable(i, s);
  });
  const done = STEPS.filter((step) => step.ok(s)).length;
  $('progress-text').textContent = `${done}/${STEPS.length - 1}`;

  const last = current === STEPS.length - 1;
  $('prev').hidden = current === 0;
  $('next').hidden = last;
  $('copy').hidden = !last;
  $('next').textContent = current === STEPS.length - 2 ? '完成，去核对 →' : '下一步 →';
  if (last) $('prompt').textContent = buildPrompt(s);
  if (STEPS[current].ok(s)) $('step-error').textContent = '';
}

// ============================================================
//  复制：剪贴板失败时退回手动选择
// ============================================================
async function copyPrompt() {
  const text = buildPrompt(readState());
  copied = true;
  save();
  $('after-copy').hidden = false;
  try {
    await navigator.clipboard.writeText(text);
    $('copy-status').textContent = '已复制。回到 AI 对话框粘贴即可。';
  } catch {
    const manual = $('manual');
    manual.value = text;
    manual.hidden = false;
    manual.select();
    const ok = document.execCommand && document.execCommand('copy');
    $('copy-status').textContent = ok ? '已复制。回到 AI 对话框粘贴即可。' : '浏览器拦截了剪贴板。下方文字已选中，请按 ⌘/Ctrl+C。';
  }
}

// ============================================================
//  启动：恢复草稿，回到上次所在且可达的步骤
// ============================================================
addCards('trigger-options', 'trigger', TRIGGERS, 'checkbox');
addCards('display-options', 'display', DISPLAYS, 'checkbox');
addCards('settings-options', 'settings', SETTINGS, 'radio');
addCards('mode-options', 'mode', MODES, 'radio');
addCards('vault-options', 'vaultMode', VAULT_MODES, 'radio');
addCards('route-options', 'route', ROUTES, 'radio');
renderQuestions();
renderStepList();
const saved = load();
// 旧三问草稿（behavior / example）并入 walkthrough，避免已写内容丢失
if (saved?.state && !saved.state.walkthrough && (saved.state.behavior || saved.state.example)) {
  saved.state.walkthrough = [saved.state.behavior, saved.state.example].filter(Boolean).join('\n');
}
// 旧草稿没有 vaultMode：填过测试库的视为「已经有了」
if (saved?.state?.vault) saved.state.vaultMode ??= 'have';
previous = saved?.previous ?? null;
writeState({ ...DEFAULTS, ...saved?.state });
if (saved?.copied) {
  // 上一份已交给 AI，这次打开是做下一个插件：换成空白表单，只沿用测试库
  const { vaultMode, vault } = saved.state;
  swapTo(vaultMode === 'have' ? { vaultMode, vault } : {}, 0);
} else {
  go(Math.min(saved?.step ?? 0, furthest()));
}

const edited = () => { copied = false; refresh(); save(); };
form.addEventListener('input', edited);
form.addEventListener('change', edited);
form.addEventListener('submit', (event) => { event.preventDefault(); next(); });
// 已有空行时直接用它，不再多加。加完让按钮留在视野里，方便接着加
$('ref-add').addEventListener('click', () => {
  refInput(refRows().find((row) => !refUsed(refValue(row))) ?? addRef(), 'source').focus();
  $('ref-add').scrollIntoView({ block: 'nearest' });
});
$('prev').addEventListener('click', () => go(current - 1));
$('copy').addEventListener('click', copyPrompt);
for (const card of document.querySelectorAll('.card[data-spot]')) {
  const targets = () => document.querySelectorAll(`.app [data-spot="${card.dataset.spot}"]`);
  card.addEventListener('mouseenter', () => targets().forEach((el) => el.classList.add('peek')));
  card.addEventListener('mouseleave', () => targets().forEach((el) => el.classList.remove('peek')));
}
$('fill-example').addEventListener('click', () => {
  const s = readState();
  const patch = {};
  for (const [k, v] of Object.entries(SAMPLE)) if (Array.isArray(v) ? !s[k].length : !s[k]) patch[k] = v;
  for (const q of QUESTIONS) if (!s[q.name]) patch[q.name] = q.example;
  if (s.mode === 'free' && !s.free) patch.free = QUESTIONS.map((q) => q.example).join('\n');
  writeState(patch);
  edited();
});
$('reset').addEventListener('click', () => swapTo({}, 0));
$('restore-btn').addEventListener('click', () => { swapTo(previous, 0); go(furthest()); });
