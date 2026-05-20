# 关键要点

## 1. 论文的问题意识

作者的核心判断是：agent 训练数据已经不少，但没有被充分利用。真正阻碍大规模 agent SFT 的，是数据格式碎片化。

不同数据集往往有不同的轨迹结构、动作空间、观察格式、工具调用表达、环境反馈表示。一个数据集可能是网页点击轨迹，另一个是代码执行对话，另一个是 SWE-agent 的文件编辑和 shell 操作。没有统一中间层时，每个数据集都要为每个 agent 框架单独写转换逻辑，工程成本接近 `O(D * A)`。

## 2. ADP 的核心抽象

ADP 把 agent 交互压缩为一个统一概念：`Trajectory`。

每条轨迹包含三部分：

- `id`：轨迹标识。
- `content`：按时间排列的 Action 和 Observation 序列。
- `details`：保留数据集特有元信息。

Action 分为三类：

- `APIAction`：结构化工具调用，例如浏览器 `goto(url=...)` 或文件操作。
- `CodeAction`：代码生成与执行，例如 Python、bash 或其他语言代码。
- `MessageAction`：自然语言回复、解释、澄清或最终回答。

Observation 分为两类：

- `TextObservation`：用户输入、环境反馈、执行结果等文本。
- `WebObservation`：网页 HTML、accessibility tree、URL、viewport、截图等浏览器状态。

这个抽象的关键假设是：表面上再复杂的 agent 数据，本质上都可以拆成“模型做了什么”和“环境返回了什么”。

## 3. 转换流程

论文提出三阶段 pipeline：

1. Raw to ADP：把每个原始数据集映射到统一 ADP schema。
2. ADP to SFT：把 ADP 轨迹转换到某个具体 agent harness 的训练格式。
3. Quality Assurance：用自动校验检查工具调用格式、思考字段、对话结束方式等质量问题。

这个设计把转换成本从“每个数据集 x 每个 agent”变成“每个数据集转一次 + 每个 agent 写一次适配器”。论文估算，13 个数据集的 Raw-to-ADP 转换代码总计约 4892 LOC，而 ADP-to-SFT 的 agent 适配器平均只有约 77 LOC。

## 4. 数据集规模与组成

作者把 13 个已有 agent 数据集转换成 ADP，覆盖四类任务：

- Coding：代码生成、代码修复、命令行编程等。
- Software Engineering：仓库级 bug 修复、功能实现、重构、依赖管理等。
- API/Tool Use：数据库、文件系统、自定义 API 等工具使用。
- Web Browsing：网页导航、购物、论坛、地图等 GUI 交互。

代表数据集包括 AgentInstruct、Code-Feedback、CodeActInstruct、Go-Browse、Mind2Web、Nebius SWE trajectories、NNetNav、OpenHands feedback、Orca AgentInstruct、SWE-Gym、SWE-smith、Synatra 等。总规模约 1.3M 条轨迹。

作者还做了跨数据集统计：平均轨迹长度为 10.1 轮，动作分布整体约为 53% APIAction、24% CodeAction、23% MessageAction。不同领域动作分布差异明显：网页任务更多 APIAction，代码任务更多 CodeAction，SWE 任务混合两者。

## 5. 实验设置

基础模型主要使用 Qwen2.5-Coder-Instruct 系列，规模包括 7B、14B、32B；部分迁移实验还使用 Qwen3-8B。

使用的 agent harness 包括：

- OpenHands CodeActAgent：偏通用软件开发与工具执行。
- SWE-Agent：偏仓库级软件工程。
- AgentLab：偏网页浏览任务。

评测 benchmark 包括：

- SWE-Bench Verified：真实 GitHub 仓库 bug 修复。
- WebArena：真实网站环境中的网页任务。
- AgentBench OS：操作系统与工具使用能力。
- GAIA：多步推理、工具使用和通用 assistant 任务。

## 6. 主要结果

ADP SFT 在多任务、多模型规模、多 agent harness 上普遍提升。

典型结果：

- SWE-Bench Verified，SWE-Agent + Qwen2.5-7B-Coder：0.4% 提升到 20.2%。
- SWE-Bench Verified，SWE-Agent + Qwen2.5-14B-Coder：2.0% 提升到 34.4%。
- SWE-Bench Verified，SWE-Agent + Qwen2.5-32B-Coder：2.2% 提升到 40.3%。
- WebArena，AgentLab + Qwen2.5-7B-Coder：4.5% 提升到 21.0%。
- AgentBench OS，OpenHands + Qwen2.5-7B-Coder：3.5% 提升到 27.1%。
- GAIA，OpenHands + Qwen2.5-7B-Instruct：7.3% 提升到 9.1%。

论文强调，ADP 数据带来的提升不仅来自数据量，也来自数据多样性。附录中等规模对照显示，Qwen3-8B 在 SWE-Bench 上用 upsample 后的 SWE-smith 约 30K 数据训练得到 11.0%，而用同等规模 ADP 数据训练得到 16.6%。

## 7. 跨任务迁移

一个重要发现是：混合 ADP 数据通常优于单一领域数据。

例如：

- SWE-Bench 上，Qwen3-8B 使用 SWE-smith Only 得到 11.0%，使用 ADP Data 得到 16.6%。
- WebArena 上，Go-Browse Only 得到 16.0%，ADP Data 得到 20.1%。
- AgentBench OS 上，AgentInstruct Only 得到 21.5%，ADP Data 得到 25.7%。
- GAIA 上，AgentInstruct Only 只有 0.6%，ADP Data 为 9.1%。

这支持作者的观点：agent 能力需要多种交互经验共同塑造，单域数据容易形成负迁移或能力狭窄化。
