# 文章结构解析

## 1. Introduction

论文从 LLM 训练数据的差异讲起：预训练有互联网规模数据，而 post-training 尤其是 agent SFT 更难，因为 agent 数据不是静态输入输出对，而是多步交互轨迹。

作者提出核心论点：agent 数据不是不存在，而是被异构格式分散了。不同数据集有不同工具接口、动作空间、观察方式和对话结构，导致大规模组合训练很难。

这一节给出 ADP 的定位：一种轻量、表达力足够强的中间表示语言，把不同 agent 数据统一到相同 schema，再输出到不同 agent 框架的 SFT 格式。

## 2. Related Work

相关工作分为 agent 数据收集方法和现有挑战。

数据收集方法包括：

- 人工标注或专家演示。
- LLM 合成轨迹。
- 记录已有 agent rollout。

挑战包括：

- 数据构造复杂且昂贵。
- 数据格式高度异构。
- 不同数据集难以系统比较和分析。

这一节的作用是把 ADP 放在“数据标准化”而不是“数据生成”或“agent 架构改进”的位置上。

## 3. The Agent Data Protocol

这是方法部分。

作者先给出三个设计原则：

- Simplicity：结构简单，减少每个数据集的专门工程。
- Standardization：统一不同数据集格式。
- Expressiveness：足以表达复杂 agent 轨迹，不丢关键语义。

随后定义 ADP schema：

- `Trajectory`：一条完整 agent 轨迹。
- `Action`：agent 的行为，包括 APIAction、CodeAction、MessageAction。
- `Observation`：agent 看到的环境反馈，包括 TextObservation、WebObservation。

最后给出转换 pipeline：Raw to ADP、ADP to SFT、Quality Assurance。

## 4. Cross Dataset Analysis

这一节用 ADP 统一格式带来的副产品做分析：不同数据集可以被放在同一坐标系下比较。

作者统计了平均轮数、Action 类型分布、function thought 覆盖率。结论是不同领域轨迹差异很大，但统一为 Action/Observation 后仍能被比较。

这部分的意义在于：ADP 不只是训练前的数据中转格式，也可以成为分析 agent 数据生态的度量框架。

## 5. Experimental Setup

实验部分说明训练数据、模型、agent 框架和 benchmark。

训练数据来自 13 个数据集，总计约 1.3M 轨迹。为了避免大数据集压倒小数据集，作者使用 sampling multiplier 做上采样和下采样。例如 Orca AgentInstruct 被强烈下采样，SWE-Gym 被上采样。

模型主要是 Qwen2.5-Coder-Instruct 7B、14B、32B，训练 pipeline 使用 LLaMA-Factory。agent 框架包括 OpenHands、SWE-Agent、AgentLab。评测覆盖 SWE-Bench Verified、WebArena、AgentBench OS、GAIA。

## 6. Experimental Results

结果分三层。

第一层是主结果：ADP 数据 SFT 在多个 benchmark 上显著提升，并且随模型规模扩大保持收益。

第二层是跨任务迁移：混合 ADP 数据通常优于单一任务数据，说明多源轨迹不仅提供规模，也提供可迁移的 agent 行为模式。

第三层是工程成本：ADP 把数据集和 agent harness 的转换关系从多对多变成 hub-and-spoke。论文用 LOC 粗略估计，100 个 harness 的假设下，无 ADP 约需 489,200 LOC，有 ADP 约需 12,592 LOC。

## 7. Conclusion and Future Work

结论部分把 ADP 总结为 agent 数据的 interlingua。未来方向包括：

- 扩展到多模态数据，如图像、录屏、界面截图等。
- 把标准化思想用于 evaluation 和环境设置。
- 继续开放数据、增强自动校验，甚至自动数据转换。

整体上，论文结构很清楚：先指出数据生态问题，再提出统一协议，再用大规模转换和 SFT 实验证明协议有实际收益。
