# 电气时代模组（前置沉浸铁路）

## 简介

**IR_ElectricAge** 是 [Immersive Railroading](https://www.curseforge.com/minecraft/mc-mods/immersive-railroading) 的电力牵引扩展模组，把 IR 的铁路从"烧燃料"升级为**电气化铁路**。

发布地址：[https://github.com/xoao-zhu-dick/Minecraft_ImmersiveRailroading_PowerAge/releases](https://github.com/xoao-zhu-dick/Minecraft_ImmersiveRailroading_PowerAge/releases/tag/v1.0.0)

![2026-12-12_13.45.50](..\..\media\posts\articles\2026-12-12_13.45.50-1.png)

它由三部分组成：

- **电力牵引**：机车通过 IR 的 rolling stock 标签声明为 **EC（受电弓）** 或 **CC（超级电容）**。EC 机车只在带电区段才有牵引力；CC 机车可以储电，驶离电网后靠储能继续行驶。
- **供电区段**：哪些轨道通电完全由服务端按维度管理，用命令标记/解除，不需要额外方块，也不影响原有存档。
- **接触网建造**：提供一整套架空接触网构件——支柱、定位杆、馈线架、下锚、跳线、软横跨，以及高压开关，可自由组合成真实铁路的电气化形态。

依赖：Minecraft **1.21.1** / NeoForge **21.1.267+** / Immersive Railroading **1.11.0+**。

## 新增物品与方块

| 名称           | ID                          | 作用                                                   |
| -------------- | --------------------------- | ------------------------------------------------------ |
| 接触网支柱     | `support_pole`（方块+物品） | 电气化线路的基础支撑柱，可挂载定位杆、馈线、下锚等附件 |
| 接触网支柱工具 | `catenary_pole`             | 配置并放置接触网支柱（选择支柱类型、节点、单/双侧）    |
| 架线杆工具     | `registration_arm_tool`     | 给支柱加装定位杆，把接触线固定到指定位置               |
| 馈线架工具     | `feeder_tool`               | 给支柱加装供电回路（馈线架）                           |
| 堕轮工具       | `anchor_tool`               | 给端头支柱加装下锚补偿装置                             |
| 跳线工具       | `grip_tool`                 | 在接触线上放置跳线网格，并与高压开关连接               |
| 高压开关       | `high_voltage_switch`       | 安装在柱顶的高压开关模型，支持点击切换与左键拖拽操作   |
| 架线工具       | `catenary_wrench`           | 设置轨道段使用的线网类型（简单/重型/刚性/紧线/细节等） |
| 软横跨工具     | `catenary_frame_tool`       | 在两根支柱之间架设软横跨                               |
| 软横跨柱       | `frame_pole`（方块）        | 软横跨的端点支柱                                       |

## 新增机制

- **EC / CC 两种电力机车**：由 IR 机车定义中的标签决定，非法定义（同时标 EC 和 CC）会被识别为无效。
- **供电区段管理**：`/irelectricage electrified` / `unelectrified` / `status` 标记、解除、查询某段轨道是否带电。
- **线网类型**：同一段轨道可选择不同悬挂形式，含带垂度的软线、刚性接触线、无垂度紧线等。
- **轨道类型适配**：架线时可选择标准轨、窄轨、布鲁内尔轨、Minecraft 轨、模型轨等，接触网会按对应轨距对齐。
- **可交互开关**：道岔/开关模型支持原版 IR 的 animatrix 动画与 READOUT 控制，门可左键拖拽开合，状态保存到方块并同步给其他玩家。
- **追加包**：模型与贴图全部由 `irelectricage-pack` 提供，玩家可自制模型包替换，无需改代码。