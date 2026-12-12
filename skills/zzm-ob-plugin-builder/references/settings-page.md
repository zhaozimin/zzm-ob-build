# 设置页排法

插件有设置页时，先判断要不要分标签页，再写方案。目标：用户打开设置页，不用翻很久就找到要改的那一项。

## 1. 要不要分标签页

先把可改项按功能归类，数出每类在界面上实际占几行。一张可增删的表格、一组规则开关，按展开后的行数算，不算一项。设置窗口一屏约放 7 行（带说明文字，默认窗口大小）。

| 情况 | 排法 |
|---|---|
| 两个以上功能各有自己的设置，合计超过 7 行 | 分标签页，一个功能一个标签页 |
| 两个以上功能，合计不超过 7 行 | 不分，一页放下，用分组标题隔开 |
| 只有一个功能 | 不分。超过 7 行时用分组标题隔开 |
| 功能超过 6 个 | 先合并相近的功能。仍超过 6 个时，用官方子页面 `type: 'page'` |

用户明确说了要分或不分时，照用户说的做。

## 2. 怎么分

- 标签名用功能名，2 到 6 个字，与需求里的叫法一致。例：「新建项目」「卡片笔记」「格式整理」。名称里不加「设置」二字。
- 一个可改项只放在一个标签页。几个功能共用的项放进第一个标签页「通用」。没有共用项时不建「通用」。
- 只有一项的功能不单独成页，并入「通用」或最相近的功能。
- 标签页的先后按用户使用的先后排，常用的在前。
- 一个标签页内超过 7 行时，再用分组标题隔开。

## 3. 写进方案报告

- `settings` 每一项写 `tab`，值为标签名。不分标签页时都不写。报告的设置项前面会显示它在哪个标签页。
- `pairs` 加一行「AI 补充」，写明分几个标签页、每页放什么，让用户可以纠正。例：「设置页分三个标签页：新建项目（保存路径、模板、属性）、卡片笔记（模板、属性）、格式整理（11 条规则开关）。」
- `audit` 的 U11 写明落在第几句。不分时写「不分标签页：原因」。改用子页面时写「不分标签页：功能超过 6 个，用子页面」。
- `checks` 加一条：每个标签页都能打开，改一项后重启 Obsidian，值还在。

`scripts/check-plan.mjs` 会核对以上写法。

## 4. 怎么实现

Obsidian 1.13 起，`getSettingDefinitions()` 返回内容后，`display()` 不再被调用。新插件把 `minAppVersion` 设为 `1.13.0` 或更高，用下面的写法。要支持更早的版本时，按 [官方迁移说明](https://docs.obsidian.md/Plugins/Guides/Migrate+to+declarative+settings) 另写 `display()`。

标签页用 CSS 隐藏，不用 `visible`。`visible` 为假的设置项不进 Obsidian 的设置搜索，用户会搜不到。

```ts
import { type App, type Plugin, PluginSettingTab, type Setting, type SettingDefinitionItem, type SettingGroupItem } from 'obsidian';

interface Panel { id: string; name: string; items: SettingGroupItem[] }

export abstract class TabbedSettingTab extends PluginSettingTab {
  private active = '';
  private observer: MutationObserver | null = null;

  constructor(app: App, plugin: Plugin) { super(app, plugin); }

  abstract panels(): Panel[];

  getSettingDefinitions(): SettingDefinitionItem[] {
    const panels = this.panels();
    this.active ||= panels[0].id;
    return [
      { name: '设置分类', searchable: false, render: (setting: Setting) => this.renderTabs(setting, panels) },
      ...panels.map((p): SettingDefinitionItem => ({ type: 'group', id: p.id, cls: `zzm-panel zzm-panel-${p.id}`, items: p.items })),
    ];
  }

  hide(): void {
    this.observer?.disconnect();
    super.hide();
  }

  private renderTabs(setting: Setting, panels: Panel[]): void {
    setting.settingEl.empty();
    const bar = setting.settingEl.createDiv({ cls: 'zzm-tabs', attr: { role: 'tablist' } });
    const buttons = panels.map((p) => bar.createEl('button', { text: p.name, attr: { role: 'tab' } }));
    const select = (id: string) => {
      this.active = id;
      panels.forEach((p, i) => {
        const on = p.id === id;
        buttons[i].setAttribute('aria-selected', String(on));
        buttons[i].tabIndex = on ? 0 : -1;
        buttons[i].toggleClass('mod-cta', on);
        this.containerEl.toggleClass(`zzm-show-${p.id}`, on);
      });
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => select(panels[i].id)));
    bar.addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = (panels.findIndex((p) => p.id === this.active) + step + panels.length) % panels.length;
      select(panels[next].id);
      buttons[next].focus();
    });
    select(this.active);

    // 从设置搜索点进来时，Obsidian 让目标行闪烁。目标在别的标签页时，切过去并滚到它
    this.observer?.disconnect();
    this.observer = new MutationObserver((records) => {
      for (const { target } of records) {
        const row = target as HTMLElement;
        const hit = row.hasClass('is-flashing') && panels.find((p) => row.closest(`.zzm-panel-${p.id}`));
        if (hit && hit.id !== this.active) { select(hit.id); row.scrollIntoView({ block: 'center' }); }
      }
    });
    this.observer.observe(this.containerEl, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
}
```

`styles.css` 为每个标签页写一条显示规则。`zzm` 换成本插件的前缀，避免与其他插件冲突：

```css
.zzm-tabs { display: flex; flex-wrap: wrap; gap: var(--size-4-2); }
.zzm-panel { display: none; }
.zzm-show-project .zzm-panel-project,
.zzm-show-card .zzm-panel-card,
.zzm-show-format .zzm-panel-format { display: block; }
```

## 5. 怎么验

在测试库的设置窗口里逐条核对。新版 Obsidian 的设置是独立窗口，自动化检查要连到那个窗口。

1. 逐个点标签页，只显示该页的设置。键盘左右方向键也能切换。
2. 在每个标签页改一项。关闭设置再打开，值还在。重启 Obsidian 后值还在。
3. 在左上角的设置搜索框搜一个当前没打开的标签页里的设置。能搜到，点击后切到对应标签页。
4. 把窗口缩窄。标签自动换行，文字不被截断。
