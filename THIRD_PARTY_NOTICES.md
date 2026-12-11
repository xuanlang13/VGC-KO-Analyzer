# 第三方来源与分发范围

Smogon Damage Calculator：MIT，Copyright (c) 2013–2025 Honko and other contributors。安装脚本从上游获取固定提交 `e47f4745ce51d1c562af977101a4841cdecf9479`，并在本地编译；上游许可保留在下载目录。仓库仅提供本项目的引擎接入与本地补丁，详见[上游许可](https://github.com/smogon/damage-calc/blob/e47f4745ce51d1c562af977101a4841cdecf9479/LICENSE)。

pinyin-pro：MIT，Copyright (c) 2022-present zh-lx。由 npm 按锁文件安装，发行包自带 LICENSE，本仓库不提交依赖副本。

中文词库：radiantwf/vgc-damage-calc，固定提交 `09278b3186ee198ad1585ea739d7eb17a931238f`。该提交未发现明确的再分发许可，词库及上游源码由用户安装时获取，公开提交不包含副本。

图标：浏览器请求 Pokémon Showdown 的 sprites 资源，备用为 KevinToodlepoot/pokemon-champions-sprites（上游说明来源于 Bulbapedia）。本仓库不分发图片资产，也不对其授予许可。

环境统计：Gheist23/pokemonbattledata、Smogon 月度统计及 Nolelle/pokemon-vgc-ai 历史数据通过上游获取。现有环境快照及运行缓存仅保留在本地。Gheist23 的 LICENSING.md 描述其产品授权密钥流程，未发现覆盖本项目快照再分发的声明。
