# 擅用 AI 进行模组开发
AI 已经是写 Minecraft 模组非常好用的辅助手段，不管是生成基础模板、补全注册代码、调试报错、写 Markdown 文档，还是写模型导出脚本，都可以大幅节省时间。下面列出主流 AI 编程工具，按**免费起步 → 付费**排序，附带额度、速度、代码能力对比。

> 备注：额度、速度、模型能力属于工具公开套餐与普遍体验，官方策略随时调整，以官网实时为准；代码能力打分参考通用代码、Java（Forge/NeoForge）、资源 JSON 编写能力。

| 工具                         | 免费方案简述                                               | 免费额度                                       | 模型响应速度（主观）           | 代码能力（10 分） |
| :--------------------------- | :--------------------------------------------------------- | :--------------------------------------------- | :----------------------------- | :---------------- |
| **Trae**                     | 国内直连，原生中文，下载即用，自带 Agent，无需自备 API Key | 国内免费版每月 500 积分，补全单独额度          | 国内稳定，高峰会排队，整体流畅 | 8.5               |
| Codeium                      | 个人永久免费基础版                                         | 补全宽松，对话 Agent 有限额                    | 补全很快                       | 7.5               |
| GitHub Copilot Free          | GitHub 账号直接开启，VSCode 插件                           | 每月 2000 次补全、50 次高级对话                | 补全瞬时快，对话高峰波动       | 8                 |
| Cursor                       | Hobby 免费版                                               | 每月有限 Agent 额度 + 补全额度                 | 常规请求快，大 Agent 任务排队  | 8.5               |
| Windsurf（Codeium）          | 免费基础版                                                 | 少量 Agent 免费额度，补全宽松                  | 流畅，流式输出舒服             | 8                 |
| OpenAI Codex（新版）         | 内置在 ChatGPT 桌面端；大陆无法直连                        | Free 套餐有少量 Codex 额度，Cloud 功能需要付费 | 直连不通，中转看线路           | 9                 |
| Claude Code                  | 官方网页 / CLI 在中国大陆不能直接使用                      | 官方无国内直免额度，中转渠道看对应平台规则     | 直连不通，中转取决于服务商线路 | 9                 |
| Cline（VSCode 插件，本地向） | 插件免费，模型自己提供（Ollama / 第三方 API）              | 插件本身无额度，消耗你自己的模型配额           | 速度取决于你选用的模型         | 8                 |

## 选型小建议（针对你的模组开发）
1. **强烈推荐Trae！！：**豆包沙但是code不是闹着玩的
2. **Codeium / Copilot Free**：适合习惯 VS Code，只想要代码补全，不想换编辑器的人，上手简单，但 Agent 批量处理偏弱。
3. **Cursor / Windsurf**：VS Code 同类风格，上手不算难，但国内访问经常不稳定，适合有代理基础的。
4. **OpenAI Codex、Claude Code**：代码能力上限很高，但官方在大陆没有直连服务，注册、网络、支付都有门槛；适合有稳定中转、处理复杂疑难逻辑时使用。
5. **Cline（放末尾）**：自由度最高，本地部署路线，但是上手门槛偏高，要自己对接 Ollama 或者 API，适合愿意折腾本地模型的人。**本地模型需要强大的电脑性能笔记本玩家请直接放弃**

## AI 写模组的几个实用原则
- 给 AI 明确：MC 版本 + 加载器（Forge / NeoForge / Fabric）+ MDK 版本，不然很容易给过时代码。

- 不要一次性丢“写一个模组”；拆分：注册物品 → 写模型路径 → 写交互逻辑 → 调试崩溃。

- AI 代码一定要自己在开发环境 `runClient` 验证，AI 经常会忽略版本差异、注册表变更、多端同步坑。

- 资源文件（模型 json、语言文件）也可以交给 AI 批量生成，减少重复工作量。

  ### **如果看不下去直接从这开始实践**

  > ai开发mod参考：[https://www.bilibili.com/video/BV16Rjz6dE3U/]https://www.bilibili.com/video/BV16Rjz6dE3U/
  >
  > 学完这个就差不多了

  不知道 mdk 是什么、怎么下载的看这篇：[Minecraft 模组开发通用流程教程](mdk.md)

  > trae教程参考：[https://space.bilibili.com/2884629/lists/9694521?type=season]https://space.bilibili.com/2884629/lists/9694521?type=season
  >
  > up最喜欢的老师了，从小学就看他的视频了

  ## Trae 编写模组提示词注意事项

  Trae 的 Agent 能力很强，但输出质量高度取决于提示词信息完整度，做 Minecraft 模组开发务必遵守下面要点：

  1. **版本环境信息必须写全** 每次下达模组相关指令，明确给出：Minecraft 版本、加载器（Forge / NeoForge / Fabric）、MDK 版本、模组 ID。

  > 错误示例：帮我写一个新物品。 
  >
  > 正确示例：`MC 1.12.2 Forge，modid:demo_mod，MDK版本14.23.5.2860，帮我注册一个新的铜制物品，设置最大堆叠64，无特殊效果。` 
  >
  > 缺少版本信息，AI 极容易输出高版本 API 代码，直接编译报错。

  1. **建议 !!!**对话达到接近 50 轮的时候新开对话。每次新开对话的第一句，让 AI 学习当前项目目录（直接在对话框输入：**学习** 即可）；如果是这个项目的第一个对话，可以让 AI 输出一份交接文档，后续新对话读取这份文档，就能清楚项目现状、规范和待做事项。 AI 每次输出的交接文档措辞会有差异，但项目基础信息一般都能保证完整。

     可选附加约束，可以按需加到提示词里：

     1. **自动编译并部署到 mods 文件夹** 让编译输出的 jar 自动复制到本地游戏的 mods 目录，省去手动复制文件的步骤，改完代码之后可以快速进游戏测试。
     2. **优先本地编译** 优先在本地 Gradle 环境执行构建，不要尝试走云端远程构建。原因：Gradle 经常遇到仓库拉取超时、连接中断、依赖下载失败的问题；本地可以自己配置镜像、代理，反复重试，排错更可控。如果交给 AI 云端编译，网络链路不受你控制，卡依赖的时候很难干预。

  2. **任务要拆分，拒绝 “一键写完整模组”** 不要一次性让 AI 完成整个模组。优先拆分：注册物品 → 编写模型 JSON → 写交互逻辑 → 处理配方。大任务拆解成小步骤，每完成一部分就本地运行`runClient`验证。

  3. **约束文件路径与命名规范** 明确告知资源存放路径、文件命名风格，强制 AI 遵循 Minecraft 资源命名规范（全部小写，下划线分隔，禁止中文文件名），避免贴图、模型找不到。

  4. **明确区分客户端 / 服务端逻辑** 提示词中主动提醒：**渲染代码只能跑在客户端，游戏逻辑注意网络包同步**。AI 经常忽略 MC 多端分离特性，写出客户端假象 bug。

  5. **带上约束条件** 例如：不要使用已经废弃的 API、不要直接复制 Mojang 原版源码片段、输出代码附带简要注释。

  6. **报错反馈尽量完整 !!!** 出现崩溃、编译失败，把完整控制台日志、堆栈信息直接粘贴给 Trae，不要只描述 “游戏崩了”。

  7. **不要直接信任生成结果** AI 代码仅作为辅助参考。生成完成后必须人工审阅代码逻辑、资源文件，再在开发环境测试，不能直接拿来打包发布。

  ## AI 生成模组内容版权归属说明

  1. Trae 用户协议约定：在遵守平台协议前提下，**AI 生成产出的知识产权归使用者，Trae 不占有你生成的代码版权**[TRAE](https://www.trae.cn/terms-of-service/cn?f_link_type=f_linkinlinenote&flow_extra=eyJkb2NfcG9zaXRpb24iOjAsImRvY19pZCI6IjE0MjdhODE5NzdjYTk5YzYtZjM3ZmVlNWIxM2U4MzBmMSIsImlubGluZV9kaXNwbGF5X3Bvc2l0aW9uIjowfQ%3D%3D)。但 AI 本身不具备著作权主体资格，版权成立的前提是你投入实质性的人工构思、调参、修改、调试工作，简单一句指令直接生成的内容不受著作权保护[广州市司法...](https://sfj.gz.gov.cn/gzssfj/flfw/pf/yasf/content/post_10791276.html?f_link_type=f_linkinlinenote&flow_extra=eyJpbmxpbmVfZGlzcGxheV9wb3NpdGlvbiI6MCwiZG9jX3Bvc2l0aW9uIjowLCJkb2NfaWQiOiI3NjY2M2NhZGNjNDk0ZmY0LTlhZjFiOTZmMWQ5MzExNmEifQ%3D%3D)。
  2. 你拥有**自己修改、二次加工之后的模组代码、自定义资源**；但是不拥有 Mojang/Minecraft 原版的代码、贴图、素材。
  3. 风险提醒：AI 有概率抄袭互联网开源项目代码，发布前请自行排查，避免无意识抄袭其他开源模组造成侵权纠纷。
  4. 对外发布模组时，建议给模组写明开源协议（MIT/Apache 等），明确他人使用你的模组的权限。

  ## Mojang EULA 与社区精神（模组开发必须遵守）[Minecraft](https://www.minecraft.net/zh-hans/eula?f_link_type=f_linkinlinenote&flow_extra=eyJpbmxpbmVfZGlzcGxheV9wb3NpdGlvbiI6MCwiZG9jX3Bvc2l0aW9uIjowLCJkb2NfaWQiOiJkNzIyNmFiODJjYWZkMmY2LWIyZmRhMjFkNTZiNmM2ZDUifQ%3D%3D)

  1. 你可以创作、分发模组，但**只能发布模组 jar，禁止分发整合后的修改版 Minecraft 游戏客户端**。
  2. 模组属于你的原创作品，**不能直接复制、包含 Mojang 原版受版权保护的代码、资源的实质部分**，只允许调用官方公开 API 进行扩展。
  3. 不要利用模组设置 “付费解锁游戏内功能” 的机制，不能将游戏内内容和游戏外付费条件进行绑定，这违反 Mojang 创作者使用指南[Minecraft](https://www.minecraft.net/zh-hans/usage-guidelines?f_link_type=f_linkinlinenote&flow_extra=eyJkb2NfcG9zaXRpb24iOjAsImRvY19pZCI6ImNhYjJjYjA4MjIxOTkxNWUtN2E2NTUyMGZlMTYwOTRkMCIsImlubGluZV9kaXNwbGF5X3Bvc2l0aW9uIjowfQ%3D%3D&spm_id_from=333.1387.0.0)。
  4. 第三方 AI 工具生成的模组**不代表 Mojang 官方**，发布时不要暗示该模组属于官方内容。
  5. EULA 允许你从零创作模组；无论是否借助 AI，你依旧要对自己发布的全部模组内容负全部责任。

  > 简单理解：AI 只是你的写代码工具，模组的责任、版权、合规义务全部落到开发者本人身上。
