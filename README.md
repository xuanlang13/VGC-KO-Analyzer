# VGC KO Analyzer

面向 Pokémon Champions M-D 双打的伤害与击倒概率分析工具。选定宝可梦和招式，一眼比较常见对手的斩杀线，再结合双方配置与场地条件查看具体对局。

**v0.13 · Beta 内测**

## 界面展示

**KO 概率分析**

青草场地中的轰擂金刚猩使用青草滑梯，对环境目标的 1KO、2KO 和 3KO 概率分列显示。

![KO 概率分析主界面](docs/images/ko-probability.png)

**宝可梦详细配置与 Showdown 队伍预览**

<table>
  <tr>
    <td width="50%" valign="top"><strong>宝可梦详细配置</strong><br><img src="docs/images/pokemon-configuration.png" alt="轰擂金刚猩的性格、特性、能力点数和招式配置" width="420"></td>
    <td width="50%" valign="top"><strong>Showdown 本地队伍预览</strong><br><img src="docs/images/showdown-team-preview.png" alt="M-D 双打演示队伍的三名队员及配置" width="420"></td>
  </tr>
</table>

**对手招式伤害分析**

以巨沼怪对轰擂金刚猩为例，逐招式显示普通与要害伤害范围，以及对应的击倒概率。

![对手招式伤害分析](docs/images/opponent-damage.png)

## 核心功能

**比较斩杀线。** 在同一张图中查看环境对手的 1／2／3KO 概率，搜索并定位指定形态，也可临时加入额外对手。

**调整对战条件。** 编辑双方的性格、特性、道具、能力点数、能力等级与 HP，比较天气、场地、帮助、屏障等条件对伤害的影响。

**查看反向伤害。** 选中对手后，逐招式检查其对己方的伤害区间及击倒概率，并独立调整反向伤害条件。

**管理本地队伍。** 支持手动编辑、粘贴 Showdown 文本，或通过浏览器扩展预览并导入本地 VGC 队伍。宝可梦可按中文、英文、拼音和常见别名检索。

## 当前开发状态

当前为 **Beta 内测**，主要覆盖 Pokémon Champions M-D 双打。连续 KO 按固定单次伤害分布估计；多段招式与部分随回合变化的效果暂未逐回合模拟。

部分国内网络可能无法正常获取在线环境统计，更新失败时会保留已有本地缓存。

## 数据来源与第三方致谢

实机双打环境数据来自 [Gheist23 / pokemonbattledata](https://github.com/Gheist23/pokemonbattledata)。性格与能力点数的联合统计来自 [Smogon 1760 BO1](https://www.smogon.com/stats/)，历史数据回退来源为 [Nolelle / pokemon-vgc-ai](https://github.com/Nolelle/pokemon-vgc-ai)。实机与模拟器统计采用各自的使用率口径。

感谢 [Smogon Damage Calculator](https://github.com/smogon/damage-calc)（MIT）、[radiantwf 中文词库](https://github.com/radiantwf/vgc-damage-calc)、[pinyin-pro](https://github.com/zh-lx/pinyin-pro)（MIT）、[Pokémon Showdown](https://pokemonshowdown.com/) 和 [Champions 图标备用来源](https://github.com/KevinToodlepoot/pokemon-champions-sprites)。详见[第三方声明](THIRD_PARTY_NOTICES.md)。

本项目为非官方工具。宝可梦相关名称、商标与图像归各权利方所有；截图中的图标用于展示实际界面。项目自身暂未指定开源许可证。
