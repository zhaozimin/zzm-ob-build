/*
  [INPUT]: 依赖 esbuild；读取 src/main.ts。参数 production 表示正式构建。
  [OUTPUT]: 生成 main.js。正式构建压缩代码；不带参数时持续监听并重新生成。
  [POS]: 插件工程的唯一构建入口，由 package.json 的 dev 与 build 调用。obsidian、electron 与编辑器内核由 Obsidian 提供，不打包。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import esbuild from 'esbuild';
import { builtinModules } from 'node:module';

const production = process.argv[2] === 'production';
const context = await esbuild.context({
	entryPoints: ['src/main.ts'],
	outfile: 'main.js',
	bundle: true,
	format: 'cjs',
	target: 'es2022',
	external: ['obsidian', 'electron', '@codemirror/*', '@lezer/*', ...builtinModules],
	minify: production,
	sourcemap: production ? false : 'inline',
	logLevel: 'info',
});

if (production) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}
