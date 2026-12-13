#!/usr/bin/env node
/*
  [INPUT]: 依赖同 Skill 的 assets/plan-report.html（#audit-catalog）、references/question-method.md、references/plugin-types.md 与 scripts/obsidian.mjs 的 VAULT_NEW；可选参数为一份方案报告路径。
  [OUTPUT]: 无参数时核对编号表与两份参考文档一致、两页都引用共用外壳、填写表与脚本对「没有测试库」「参考插件」写法相同、填写表每一步都有问号说明且说明里点名的选项真实存在、文档与网页里的相对链接、成员清单都与文件一致；带参数时核对方案报告的 #plan 数据完整、自查齐全、设置页分不分标签页有结论、参考插件学了什么有交代、编号表未被改动、外壳文件与 Skill 同版本，并把同目录上一版的 #plan 嵌入报告的 #prev，供页面对比标红。发现问题时逐条列出并以退出码 1 结束。
  [POS]: Skill 的方案报告门禁。SKILL.md 第 2 节要求打开报告前先跑它；改动清单编号后也跑它。只用 Node 内置模块。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VAULT_NEW } from './obsidian.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(p, 'utf8');
const block = (html, id) => {
  const m = html.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`));
  if (!m) throw new Error(`找不到 #${id} 数据块`);
  return JSON.parse(m[1]);
};
const catalog = block(read(join(ROOT, 'assets/plan-report.html')), 'audit-catalog');
const errors = [];
// 报告与填写表共用的设计系统与页头文件，报告所在目录必须带着同版本的副本
const SHELL = ['zzm.css', 'ob-shell.css', 'ob-shell.js', 'logo.png'];
const fail = (msg) => errors.push(msg);
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const REF_LABEL = '参考插件'; // 需求单里每款参考插件以它开头

// ============================================================
//  自检：编号表 ⇔ question-method.md / plugin-types.md
// ============================================================
function selfCheck() {
  const qm = read(join(ROOT, 'references/question-method.md'));
  const docU = Object.fromEntries([...qm.matchAll(/^## (U\d+) (.+)$/gm)].map((m) => [m[1], m[2].trim()]));
  const sameMap = (label, a, b) => {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[k] !== b[k]) fail(`${label} ${k}：文档写「${a[k] ?? '无'}」，编号表写「${b[k] ?? '无'}」`);
    }
  };
  sameMap('维度', docU, catalog.universal);

  const pt = read(join(ROOT, 'references/plugin-types.md'));
  const docTypes = {};
  for (const sec of pt.split(/^## /m).slice(1)) {
    const name = sec.split('\n')[0].trim();
    const items = [...sec.matchAll(/^- ([A-Z]\d+) ([^：]+)：/gm)].map((m) => [m[1], m[2].trim()]);
    if (items.length) docTypes[name] = Object.fromEntries(items);
  }
  const tableTypes = [...pt.matchAll(/^\| (\S+) \| .+ \|$/gm)].map((m) => m[1]).filter((t) => t !== '类型' && !/^-+$/.test(t));
  for (const t of new Set([...Object.keys(docTypes), ...Object.keys(catalog.types), ...tableTypes])) {
    if (!docTypes[t]) fail(`类型「${t}」：plugin-types.md 缺少专项小节`);
    else if (!catalog.types[t]) fail(`类型「${t}」：编号表缺少`);
    else sameMap(`类型「${t}」`, docTypes[t], catalog.types[t]);
    if (!tableTypes.includes(t)) fail(`类型「${t}」：plugin-types.md 的判断表缺少这一行`);
  }
  for (const page of ['intake.html', 'plan-report.html']) {
    const html = read(join(ROOT, 'assets', page));
    for (const f of SHELL) if (!html.includes(`"${f}"`)) fail(`assets/${page} 没有引用 ${f}，两页页头会不一致`);
  }
  const form = read(join(ROOT, 'assets/intake.js'));
  if (!form.includes(`VAULT_NEW = '${VAULT_NEW}'`)) fail(`填写表里「没有测试库」的写法与 scripts/obsidian.mjs 不同，应为「${VAULT_NEW}」`);
  if (!form.includes(`REF_LABEL = '${REF_LABEL}'`)) fail(`填写表里参考插件的开头与本脚本不同，应为「${REF_LABEL}」`);
  checkHelp(read(join(ROOT, 'assets/intake.html')), form);
  checkDocs();
  const ids = [...Object.keys(catalog.universal), ...Object.values(catalog.types).flatMap(Object.keys)];
  ids.filter((id, i) => ids.indexOf(id) !== i).forEach((id) => fail(`编号 ${id} 重复`));
}

// ============================================================
//  填写表的问号说明：一步一份；「拿不准时」点名的选项或按钮，页面上要有同名的
// ============================================================
function checkHelp(html, form) {
  for (const [, step] of html.matchAll(/data-step="(\w+)"/g)) {
    if (!html.includes(`aria-controls="help-${step}"`) || !html.includes(`id="help-${step}"`)) fail(`assets/intake.html 的「${step}」一步缺少问号说明`);
  }
  for (const [, tip] of html.matchAll(/<p class="unsure">(.*?)<\/p>/g)) {
    for (const [, name] of tip.matchAll(/「([^」]+)」/g)) if (!form.includes(`label: '${name}'`) && !html.includes(`>${name}</button>`)) fail(`assets/intake.html 的问号说明提到「${name}」，填写表里没有这一项`);
  }
}

// ============================================================
//  文档 ⇔ 文件：相对链接都能打开；CLAUDE.md 的成员清单不缺、不多
// ============================================================
function checkDocs() {
  const docs = ['SKILL.md', ...readdirSync(join(ROOT, 'references')).filter((f) => f.endsWith('.md')).map((f) => `references/${f}`)];
  for (const doc of docs) {
    for (const [, link] of read(join(ROOT, doc)).matchAll(/\]\((?!https?:)([^)#]+)\)/g)) if (!existsSync(join(ROOT, dirname(doc), link))) fail(`${doc} 里的链接 ${link} 打不开`);
  }
  const pages = readdirSync(join(ROOT, 'assets')).filter((f) => f.endsWith('.html'));
  for (const page of pages) {
    for (const [, link] of read(join(ROOT, 'assets', page)).matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="(?![a-z]+:|#)([^"#]+)/g)) if (!existsSync(join(ROOT, 'assets', link))) fail(`assets/${page} 里的链接 ${link} 打不开`);
  }
  const files = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).filter((f) => f.name !== '.DS_Store' && f.name !== '.impeccable').flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
  const listed = [...read(join(ROOT, 'CLAUDE.md')).matchAll(/^- `([^`]+)`/gm)].map((m) => m[1]).filter((m) => m.includes('/'));
  const actual = ['assets', 'references', 'scripts'].flatMap(files);
  actual.filter((f) => !listed.some((m) => f === m || (m.endsWith('/') && f.startsWith(m)))).forEach((f) => fail(`CLAUDE.md 没有列出 ${f}`));
  listed.filter((m) => !existsSync(join(ROOT, m))).forEach((m) => fail(`CLAUDE.md 列出的 ${m} 已不存在`));
}

// ============================================================
//  版本对比：把上一版的 #plan 写进本版 #prev，页面据此在原位置标注改动
// ============================================================
const PREV = /(<script type="application\/json" id="prev">)[\s\S]*?(<\/script>)/;
const reviewed = ({ version, date, changes, audit, ...content }) => JSON.stringify(content);
function embedPrev(file, html, plan) {
  if (!PREV.test(html)) { fail('页面是旧模板，缺 #prev：重新从 Skill 复制模板，再把 #plan 放进去'); return; }
  let prev = null;
  if (plan.version > 1) {
    const name = `plan-v${plan.version - 1}.html`;
    const prevFile = join(dirname(file), name);
    if (!existsSync(prevFile)) { fail(`找不到上一版 ${name}：每一版都留在同一个 plan/ 目录，页面要靠它标出改动`); return; }
    try { prev = block(read(prevFile), 'plan'); } catch (e) { fail(`上一版 ${name} 无法读取：${e.message}`); return; }
    if (prev.version !== plan.version - 1) { fail(`${name} 里的 version 是 ${prev.version}，应为 ${plan.version - 1}：不要覆盖旧版报告`); return; }
    if (reviewed(prev) === reviewed(plan)) fail('内容与上一版完全相同：把用户的反馈改进 pairs、scenes、approach 等部分');
  }
  const json = JSON.stringify(prev).replace(/</g, '\\u003c');
  const next = html.replace(PREV, (_, open, close) => open + json + close);
  if (next !== html) writeFileSync(file, next);
}

// ============================================================
//  方案报告：#plan 数据与自查
// ============================================================
function checkPlan(file) {
  const html = read(file);
  let plan;
  try { plan = block(html, 'plan'); } catch (e) { fail(`#plan 无法解析：${e.message}`); return; }
  try {
    if (JSON.stringify(block(html, 'audit-catalog')) !== JSON.stringify(catalog)) fail('#audit-catalog 被改动过。重新从 Skill 的模板复制，只改 #plan。');
  } catch (e) { fail(`#audit-catalog 无法解析：${e.message}`); }

  for (const f of SHELL) {
    const local = join(dirname(file), f);
    if (!existsSync(local)) fail(`报告旁边缺少 ${f}：从 Skill 的 assets/ 复制过来`);
    else if (!readFileSync(local).equals(readFileSync(join(ROOT, 'assets', f)))) fail(`报告旁边的 ${f} 与 Skill 里的版本不同：重新复制`);
  }

  if (!Number.isInteger(plan.version) || plan.version < 1) fail('version 应为从 1 开始的整数');
  if (!nonEmpty(plan.name)) fail('name 为空');
  if (plan.version > 1 && !(plan.changes || []).length) fail('v2 起 changes 要列出本版改动');
  embedPrev(file, html, plan);

  const types = plan.types || [];
  if (!types.length) fail('types 为空：按 plugin-types.md 判断插件属于哪几类');
  types.filter((t) => !catalog.types[t]).forEach((t) => fail(`types 里的「${t}」不在类型清单中`));

  const pairs = plan.pairs || [];
  if (!pairs.length) fail('pairs 为空：把用户原话按句拆开');
  if (!pairs.some((p) => nonEmpty(p.said))) fail('pairs 里没有用户原话');
  pairs.forEach((p, i) => { if (!nonEmpty(p.understood)) fail(`第 ${i + 1} 句没有写 AI 的理解`); });

  const scenes = plan.scenes || [];
  if (scenes.length < 2) fail('scenes 至少两个：正常使用，加最可能出错的一种情况');
  scenes.forEach((s, i) => {
    if (!nonEmpty(s.title) || !(s.steps || []).length) fail(`场景 ${i + 1} 缺标题或步骤`);
    (s.steps || []).forEach((st, j) => {
      if (!['you', 'plugin', 'see'].includes(st.who)) fail(`场景「${s.title}」第 ${j + 1} 步的 who 应为 you / plugin / see`);
      if (!nonEmpty(st.text)) fail(`场景「${s.title}」第 ${j + 1} 步没有内容`);
    });
  });
  if (!(plan.approach || []).length) fail('approach 为空：写清 AI 打算怎么做');
  if (!(plan.checks || []).length) fail('checks 为空：写清做好的标准');

  const qs = plan.questions || [];
  const qids = new Set();
  qs.forEach((q) => {
    if (!/^Q\d+$/.test(q.id || '') || qids.has(q.id)) fail(`选择题编号「${q.id}」无效或重复`);
    qids.add(q.id);
    if (!nonEmpty(q.title) || !nonEmpty(q.why)) fail(`${q.id} 缺题目或提问理由`);
    const opts = q.options || [];
    if (opts.length < 2) fail(`${q.id} 至少两个选项`);
    if (new Set(opts.map((o) => o.key)).size !== opts.length) fail(`${q.id} 选项字母重复`);
    if (!opts.some((o) => o.rec)) fail(`${q.id} 没有标推荐项`);
    if (q.from != null && !(Number.isInteger(q.from) && q.from >= 1 && q.from <= pairs.length)) fail(`${q.id} 的 from 不是有效的句子编号`);
  });

  checkSettings(plan, pairs);
  checkRefs(plan, pairs);

  const required = { ...catalog.universal };
  types.forEach((t) => Object.assign(required, catalog.types[t] || {}));
  const audit = plan.audit || {};
  for (const [k, name] of Object.entries(required)) {
    const v = String(audit[k] || '').trim();
    if (!v) { fail(`自查缺 ${k} ${name}`); continue; }
    if (/^不适用/.test(v) && !/^不适用[：:].{2,}/.test(v)) fail(`${k} 写了不适用，但没写原因`);
    for (const ref of v.match(/Q\d+/g) || []) if (!qids.has(ref)) fail(`${k} 引用的 ${ref} 已不在选择题里，改成它落在哪一句或哪步做法`);
    for (const m of v.matchAll(/第 ?(\d+) ?句/g)) if (+m[1] > pairs.length) fail(`${k} 引用的第 ${m[1]} 句不存在`);
  }
  Object.keys(audit).filter((k) => !required[k]).forEach((k) => fail(`audit 里的 ${k} 不属于所选类型，删掉或补上对应类型`));
}

// ============================================================
//  设置页：分不分标签页必须有结论，规则见 references/settings-page.md
// ============================================================
const MAX_TABS = 6;
function checkSettings(plan, pairs) {
  const settings = plan.settings || [];
  if (!settings.length) return;
  const named = settings.filter((s) => typeof s.tab === 'string' && s.tab.trim());
  if (!named.length) {
    if (!/不分标签页[：:].{2,}/.test(String(plan.audit?.U11 || ''))) fail('设置页没有判断要不要分标签页：要分就给 settings 每项写 tab；不分就在 U11 写「不分标签页：原因」');
    return;
  }
  settings.filter((s) => !named.includes(s)).forEach((s) => fail(`设置项「${s.item}」没写 tab：分标签页时每项都要写属于哪一页`));
  const tabs = new Set(named.map((s) => s.tab.trim()));
  if (tabs.size === 1) fail('只有一个标签页，等于没分：去掉 tab，或按功能分开');
  if (tabs.size > MAX_TABS) fail(`标签页有 ${tabs.size} 个，最多 ${MAX_TABS} 个：合并相近的功能`);
  if (!pairs.some((p) => /标签页/.test(p.understood || '') && [...tabs].every((t) => p.understood.includes(t)))) fail('pairs 里要有一句写明设置页分哪几个标签页、每页放什么，让用户可以纠正');
}

// ============================================================
//  参考插件：点了名就要有出处，学来的动作要让用户能纠正，规则见 references/reference-plugin.md
// ============================================================
function checkRefs(plan, pairs) {
  const refs = plan.refs || [];
  const asked = pairs.filter((p) => (p.said || '').includes(REF_LABEL)).length;
  if (refs.length < asked) fail(`用户点名了 ${asked} 款参考插件，refs 只有 ${refs.length} 条：按 references/reference-plugin.md 读完源码再补上`);
  refs.forEach((r, i) => {
    const lack = ['name', 'repo', 'license', 'learned'].filter((k) => !nonEmpty(r[k]));
    if (lack.length) { fail(`refs 第 ${i + 1} 条缺 ${lack.join('、')}`); return; }
    if (!/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(r.repo)) fail(`refs「${r.name}」的 repo 应为 https://github.com/作者/仓库`);
    if (!pairs.some((p) => (p.understood || '').includes(r.name))) fail(`pairs 里要有一句理解点名「${r.name}」，写清从它学来的动作，让用户可以纠正`);
  });
}

// ============================================================
//  入口
// ============================================================
const target = process.argv[2];
try {
  selfCheck();
  if (target) checkPlan(target);
} catch (e) {
  fail(e.message);
}
if (errors.length) {
  console.error(`未通过，共 ${errors.length} 处：`);
  errors.forEach((e, i) => console.error(`${i + 1}. ${e}`));
  process.exit(1);
}
console.log(target ? `通过：${target}` : '通过：编号表、参考文档、问号说明、链接与成员清单一致');
