#!/usr/bin/env node
/*
  [INPUT]: 依赖同目录 obsidian.mjs 的 PROJECTS；读取 Obsidian 官方插件目录与下载量、GitHub 仓库，连不上 GitHub 时改走 jsDelivr。参数为插件名、插件市场链接或 GitHub 地址。
  [OUTPUT]: 找到唯一一款时，把它的源码与文档存进「Obsidian插件/参考插件/<作者>--<仓库>/」，打印版本、许可证、能否用原代码和先看哪几个文件，退出码 0。有多款相近、目录里没有或下载失败时，列出候选或写明怎么办，退出码 1。
  [POS]: 参考插件的唯一下载入口。references/reference-plugin.md 第 1 节调用它。只存文本，不执行下载来的任何代码。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { PROJECTS } from './obsidian.mjs';

const DIRECTORY = 'obsidianmd/obsidian-releases';
const CANDIDATES = 8;
const MAX_FILE = 1024 * 1024; // 再大的多半是打包产物或数据
const MAX_REPO = 512 * 1024 * 1024; // 解压上限
const OFFLINE = '连不上 GitHub 和备用线路。检查网络或代理后再试。仍然不行时，请用户在浏览器打开仓库页，点「Code → Download ZIP」，解压后把文件夹路径发过来，直接读那个文件夹。';

class Stop extends Error {}
const stop = (message) => { throw new Stop(message); };

// ============================================================
//  下载：逐条线路试，全部失败时区分「不存在」与「连不上」
// ============================================================
async function download(urls, { seconds = 60, missing = OFFLINE } = {}) {
  let notFound = false;
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(seconds * 1000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      notFound ||= res.status === 404;
    } catch { /* 换下一条线路 */ }
  }
  return stop(notFound ? missing : OFFLINE);
}
const rawUrls = (repo, path) => [
  `https://raw.githubusercontent.com/${repo}/HEAD/${path}`,
  `https://cdn.jsdelivr.net/gh/${repo}@HEAD/${path}`,
  `https://fastly.jsdelivr.net/gh/${repo}@HEAD/${path}`,
];

// ============================================================
//  认出用户给的是什么：GitHub 地址、插件市场链接，还是插件名
// ============================================================
function parse(text) {
  const repo = text.match(/github\.com[/:]([\w-]+)\/([\w.-]+)/i) ?? text.match(/^([\w-]+)\/([\w.-]+)$/);
  if (repo) return { repo: `${repo[1]}/${repo[2].replace(/(\.git|\.)$/, '')}` };
  const id = text.match(/(?:show-plugin\?id=|obsidian\.md\/plugins(?:\?id=|\/))([\w-]+)/i);
  if (id) return { name: id[1] };
  if (/^https?:/i.test(text)) stop('这个链接既不是 GitHub 仓库，也不是 Obsidian 插件市场的插件页。请用户给插件名或 GitHub 地址。');
  return { name: text };
}

// ============================================================
//  按名字在官方目录里找：先认完全相同，再认去掉空格、连字符和 obsidian 字样后相同，最后列相近的
// ============================================================
const squash = (text) => text.toLowerCase().replace(/obsidian|plugin|插件/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const wordsOf = (text) => text.toLowerCase().split(/\s+/).filter((w) => w && !['obsidian', 'plugin', '插件'].includes(w));
const hasWords = (text, words) => words.every((w) => text.toLowerCase().includes(w));

async function findByName(name) {
  const [list, stats] = await Promise.all([
    download(rawUrls(DIRECTORY, 'community-plugins.json')).then(JSON.parse),
    download(rawUrls(DIRECTORY, 'community-plugin-stats.json')).then(JSON.parse).catch(() => ({})), // 下载量只用来排序
  ]);
  const plugins = list.map((p) => ({ ...p, downloads: stats[p.id]?.downloads ?? 0 }));
  const key = squash(name);
  const same = (test) => plugins.filter((p) => test(p.name) || test(p.id));
  for (const hits of [same((t) => t.toLowerCase() === name.toLowerCase()), key ? same((t) => squash(t) === key) : []]) {
    if (hits.length === 1) return hits[0];
    if (hits.length) return stop(listCandidates(name, hits));
  }
  const words = wordsOf(name);
  const inName = (p) => hasWords(`${p.name} ${p.id}`, words);
  const near = words.length ? plugins.filter((p) => hasWords(`${p.name} ${p.id} ${p.description}`, words)) : [];
  near.sort((a, b) => inName(b) - inName(a) || b.downloads - a.downloads);
  return stop(near.length ? listCandidates(name, near) : await searchGitHub(name));
}

const NEXT = '按用户要的功能挑一款，用它的 GitHub 地址重新运行；拿不准时，把候选列给用户选。';
const TRANSLATE = /\p{Script=Han}/u;
function listCandidates(name, hits) {
  const rows = hits.slice(0, CANDIDATES).map((p) => `  ${p.name}，作者 ${p.author}，下载 ${p.downloads.toLocaleString('en-US')} 次\n     https://github.com/${p.repo}\n     ${p.description}`);
  const tip = TRANSLATE.test(name) ? '\n官方目录里多是英文名。把中文叫法换成英文名或功能词再查一次，例如「看板」查 kanban。' : '';
  return `官方目录里没有唯一对应「${name}」的插件，相近的有 ${hits.length} 款：\n${rows.join('\n')}\n${NEXT}${tip}`;
}
async function searchGitHub(name) {
  const url = `https://api.github.com/search/repositories?per_page=${CANDIDATES}&q=${encodeURIComponent(`${name} obsidian`)}`;
  const found = await download([url]).then((b) => JSON.parse(b).items, () => null);
  const tip = TRANSLATE.test(name) ? '先把中文叫法换成英文名或功能词再查一次，例如「看板」查 kanban。' : '';
  if (!found?.length) return `${found ? '官方目录和 GitHub 搜索里都没有' : 'GitHub 搜索连不上，官方目录里没有'}「${name}」。${tip || '请用户给出 GitHub 地址，或插件在 Obsidian 里显示的准确名称。'}`;
  const rows = found.map((r) => `  ${r.full_name}，${r.stargazers_count} 星\n     ${r.html_url}\n     ${r.description ?? '没有说明'}`);
  return `官方目录里没有「${name}」。${tip}GitHub 上搜到：\n${rows.join('\n')}\n${NEXT}`;
}

// ============================================================
//  取源码：整包下载，连不上时按文件逐个取。只留源码、样式与文档
// ============================================================
const CODE = /\.([cm]?[jt]sx?|svelte|vue)$/i;
const TEXT = /(\.(css|scss|less|json|md|txt)|(^|\/)(licen[sc]e|copying|unlicense)[^/]*)$/i;
// 点开头的目录、依赖、构建产物、锁文件；写给 AI 工具的说明会被自动读成指令，也不要
const NOISE = /(^|\/)(\.|node_modules\/|dist\/|(CLAUDE|AGENTS|GEMINI)\.md$|(package-lock|npm-shrinkwrap)\.json$)|\.min\.|[\\:*?"<>|]/i;
const wanted = (path, size) => (CODE.test(path) || TEXT.test(path)) && !NOISE.test(path) && size <= MAX_FILE;

function* untar(buf) {
  const text = (at, length) => buf.toString('utf8', at, at + length).replace(/\0[\s\S]*$/, '');
  let longPath = '';
  for (let at = 0; at + 512 <= buf.length && buf[at];) {
    const size = parseInt(text(at + 124, 12), 8) || 0;
    const type = String.fromCharCode(buf[at + 156]);
    const body = buf.subarray(at + 512, at + 512 + size);
    if (type === 'x') longPath = body.toString().match(/^\d+ path=(.*)$/m)?.[1] ?? ''; // 超过 100 字节的路径写在前一条里
    else {
      const prefix = text(at + 345, 155);
      if (type === '0') yield { path: longPath || `${prefix && `${prefix}/`}${text(at, 100)}`, body };
      longPath = '';
    }
    at += 512 + Math.ceil(size / 512) * 512;
  }
}

async function fromGitHub(repo) {
  const pack = await download([`https://codeload.github.com/${repo}/tar.gz/HEAD`], { seconds: 180, missing: `GitHub 上没有公开的仓库 ${repo}。请用户核对地址。` });
  const files = new Map();
  for (const { path, body } of untar(gunzipSync(pack, { maxOutputLength: MAX_REPO }))) {
    const inner = path.slice(path.indexOf('/') + 1); // 去掉「仓库-版本」这一层
    if (wanted(inner, body.length)) files.set(inner, body);
  }
  return files;
}
async function fromMirror(repo) {
  const listing = JSON.parse(await download([`https://data.jsdelivr.com/v1/packages/gh/${repo}@HEAD?structure=flat`]));
  const queue = listing.files.map((f) => ({ path: f.name.slice(1), size: f.size })).filter((f) => wanted(f.path, f.size));
  const files = new Map();
  const worker = async () => { for (let f = queue.pop(); f; f = queue.pop()) files.set(f.path, await download(rawUrls(repo, encodeURI(f.path)).slice(1))); };
  await Promise.all(Array.from({ length: 12 }, worker));
  return files;
}
async function fetchSource(repo) {
  try { return await fromGitHub(repo); } catch (e) {
    if (e instanceof Stop && e.message !== OFFLINE) throw e;
    return fromMirror(repo);
  }
}

// ============================================================
//  许可证：只看开头，正文里会提到别的许可证
// ============================================================
const KEEP = '可以用原代码，要保留原作者的版权声明';
const SAME = '用了原代码，就要用同一种许可证公开源码';
const NONE = '只能学做法，不能用原代码';
const LICENSES = [
  [/GNU AFFERO GENERAL PUBLIC LICENSE/i, 'AGPL', SAME],
  [/GNU LESSER GENERAL PUBLIC LICENSE/i, 'LGPL', SAME],
  [/GNU GENERAL PUBLIC LICENSE/i, 'GPL', SAME],
  [/Mozilla Public License/i, 'MPL', SAME],
  [/Apache License/i, 'Apache-2.0', KEEP],
  [/Permission is hereby granted, free of charge/i, 'MIT', KEEP],
  [/Permission to use, copy, modify, and(\/or)? distribute/i, 'ISC', KEEP],
  [/Redistribution and use in source and binary forms/i, 'BSD', KEEP],
  [/free and unencumbered software|CC0 1\.0/i, '公有领域', KEEP],
];
function licenseOf(files, declared) {
  const path = [...files.keys()].find((p) => /^(licen[sc]e|copying|unlicense)[^/]*$/i.test(p));
  if (!path) return `没有许可证文件${declared ? `，package.json 写着 ${declared}` : ''}。${NONE}`;
  const head = files.get(path).toString().slice(0, 1500);
  const [, name, rule] = LICENSES.find(([pattern]) => pattern.test(head)) ?? [];
  return name ? `${name}。${rule}` : `认不出来，自己读 ${path}。读不准时${NONE}`;
}

// ============================================================
//  入口
// ============================================================
const BUNDLE = 'main.js'; // 发布用的打包产物；只用 JavaScript 写的插件，它也是源码
const PLUGIN_CLASS = /\bextends\s+(\w+\.)?Plugin\b/; // 每款插件都从这个类开始运行
const NOT_PLUGIN_CODE = /(^|\/)((scripts?|tests?|__tests__|__mocks__|docs?|examples?)\/|[\w-]+\.config\.|version-bump\.|[\w.-]+\.test\.)/i;
const readJson = (files, path) => { try { return JSON.parse(files.get(path)); } catch { return {}; } };
// 同类文件有几个时，先取 src/ 里的，再取路径最短的
const inSrc = (path) => /(^|\/)src\//.test(path);
const nearest = (paths) => [...paths].sort((a, b) => inSrc(b) - inSrc(a) || a.length - b.length)[0];

async function main(query) {
  if (!query) stop('用法：node find-plugin.mjs "<插件名、插件市场链接或 GitHub 地址>"');
  const target = parse(query);
  const listed = target.repo ? null : await findByName(target.name);
  const repo = target.repo ?? listed.repo;
  const files = await fetchSource(repo);

  const dir = join(PROJECTS, '参考插件', repo.replace('/', '--'));
  rmSync(dir, { recursive: true, force: true });
  for (const [path, body] of files) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }

  const paths = [...files.keys()];
  const manifest = readJson(files, 'manifest.json');
  const source = paths.filter((p) => CODE.test(p) && p !== BUNDLE && !NOT_PLUGIN_CODE.test(p));
  const entry = nearest(source.filter((p) => PLUGIN_CLASS.test(files.get(p)))) ?? paths.find((p) => p === BUNDLE);
  console.log([
    `${manifest.name ?? listed?.name ?? repo}${manifest.version ? ` ${manifest.version}` : ''}${listed ? `，作者 ${listed.author}，下载 ${listed.downloads.toLocaleString('en-US')} 次` : ''}`,
    `  仓库：https://github.com/${repo}`,
    `  许可证：${licenseOf(files, readJson(files, 'package.json').license)}`,
    `  已存到：${dir}（${paths.length} 个文件，代码 ${source.length} 个）`,
    `  先看：${[nearest(paths.filter((p) => /^readme[^/]*\.md$/i.test(p))), entry].filter(Boolean).join('、') || '没有找到说明和入口文件'}`,
    ...(manifest.id ? [] : ['  注意：根目录没有 manifest.json，它可能不是 Obsidian 插件。和用户核对。']),
    ...(source.length ? [] : [entry
      ? `  注意：代码只有 ${entry}。变量名和注释正常时照读；压缩成几行时，源码没有公开，只能从说明文档学用法。`
      : '  注意：仓库里没有代码，源码没有公开。只能从说明文档学用法，并告诉用户。']),
  ].join('\n'));
}

try { await main(process.argv.slice(2).join(' ').trim()); } catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.log(e.message);
  process.exitCode = 1;
}
