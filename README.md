# VGC KO Analyzer v0.13 beta

面向 Pokémon Champions M-D 双打的本地伤害与击倒概率分析工具。当前为内测阶段，本仓库提供源码、安装脚本、测试和 Showdown 队伍桥接扩展。

## 当前功能

选定己方宝可梦及招式，在环境目标图中比较伤害和 1／2／3 次攻击击倒概率，分别查看普通与要害伤害。可搜索、选中或临时添加对手，编辑双方配置，并查看对手招式对当前己方的反向伤害。

支持中文、英文、拼音、首字母和常见别名检索，支持 Mega 形态、能力点数、能力等级、天气、场地、帮助和屏障等条件。v0.13 的攻击标题仅展示会改变当前伤害分布的场地相关效果。

队伍可手动编辑、粘贴 Showdown 文本导入，或从已打开的 Showdown 页面导入。队伍保存在本机浏览器。连续 KO 使用固定单次伤害分布；多段招式和部分随回合变化的效果尚未逐回合模拟。

## 安装与启动

准备 Git、Bash、Node.js 22 或更新版本及 npm。Windows 可在 WSL 中运行。已有 Conda 环境时，可在进入项目之前执行 `conda activate vgc`。

```bash
git clone https://github.com/xuanlang13/VGC-KO-Analyzer.git
cd VGC-KO-Analyzer
bash setup.sh
npm start
```

浏览器打开 <http://127.0.0.1:8767>，使用期间保持服务运行。首次安装从上游下载固定版本的伤害引擎、中文词库和首份双打统计，现有快照会保留。部分国内网络可能无法正常获取在线环境统计；已有缓存可继续使用。若初始化时统计下载失败，可在网络可用后执行 `node fetch-meta.mjs` 和 `npm run verify`。

`npm test` 运行 Node 单元测试；`npm run verify` 核验真实引擎和本地数据。另有 `python test/ui_fixture.py`，需要 Python Playwright 与 Chromium，用于模拟接口的页面回归。

## Showdown 本地队伍

1. 在 Chrome 或 Edge 打开扩展管理页（`chrome://extensions/` 或 `edge://extensions/`），启用开发者模式。

2. 选择“加载已解压的扩展”，选择项目中的 `showdown-bridge` 文件夹。

3. 保持存有队伍的 Pokémon Showdown 标签页打开，刷新分析器，在“我的队伍”中点击“本地队伍”，预览并确认导入。扩展按操作读取本地 VGC 队伍，原队伍保持不变；也可改用手动文本导入。

## 数据与版权

实机双打环境数据来自 [Gheist23 / pokemonbattledata](https://github.com/Gheist23/pokemonbattledata)。性格与能力点数的联合使用率来自 [Smogon 1760 BO1](https://www.smogon.com/stats/)，部分历史回退来自 [Nolelle / pokemon-vgc-ai](https://github.com/Nolelle/pokemon-vgc-ai)。实机与模拟器统计口径分别展示。更新失败时保留本地缓存。

感谢 [Smogon Damage Calculator](https://github.com/smogon/damage-calc)、[radiantwf 中文词库](https://github.com/radiantwf/vgc-damage-calc)、[pinyin-pro](https://github.com/zh-lx/pinyin-pro)、[Pokémon Showdown](https://pokemonshowdown.com/) 和 [Champions 图标备用来源](https://github.com/KevinToodlepoot/pokemon-champions-sprites)。具体版本与分发范围见 [第三方声明](THIRD_PARTY_NOTICES.md)。

这是非官方工具。宝可梦相关名称、商标与图像归各权利方所有。项目自身暂未指定开源许可证。
