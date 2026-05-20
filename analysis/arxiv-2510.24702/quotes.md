# 重要引用片段

> Public research results on large-scale supervised finetuning of AI agents remain relatively rare, since the collection of agent training data presents unique challenges.

大规模 agent SFT 的公开研究仍然少，因为 agent 训练数据采集和组织比普通输入输出数据更复杂。

> We argue that the bottleneck is not a lack of underlying data sources, but that a large variety of data is fragmented across heterogeneous formats, tools, and interfaces.

论文最核心的问题判断：瓶颈不是没有数据，而是数据被异构格式、工具和接口切碎了。

> Existing datasets are fragmented, with inconsistent formats and representations, making it difficult to combine, share, and leverage them effectively.

这句话概括了 ADP 要解决的工程问题：数据集之间难以组合、共享和有效利用。

> ADP is implemented as Pydantic schemas that express actions and observations corresponding to common agent use cases such as communicating, browsing, coding, and miscellaneous tool calling.

ADP 的实现不是重型系统，而是基于 Pydantic schema，把常见 agent 行为表达为 Action 和 Observation。

> The core insight behind ADP is that despite the surface-level diversity in agent datasets, most agentic interactions can be decomposed into a sequence of actions taken by the agent and observations received from the environment.

这是 ADP 抽象的关键：各种 agent 数据表面上差异很大，但都可以拆成 agent action 和 environment observation 的序列。

> Without ADP, each of D-many datasets needs a custom Raw-to-SFT converter for each of A-many agentic formats; with ADP, each dataset is converted once and each agent only requires one converter.

这句话对应论文的工程成本论证：ADP 把转换成本从 `O(D * A)` 降为 `O(D + A)`。

> Training on standardized ADP data yields substantial gains across 7B, 14B, and 32B models on several popular evaluation benchmarks.

主实验结论：ADP 标准化数据在不同模型规模和多个 benchmark 上都带来显著提升。

> ADP consistently outperforms task-specific tuning on the target task and, critically, avoids the negative transfer that single-domain tuning often induces on other tasks.

跨任务实验的核心发现：多源 ADP 数据不仅提升目标任务，还减少单一领域微调可能带来的负迁移。

> ADP provides a practical, lightweight “interlingua” that unifies heterogeneous datasets into a single schema consumable by many agent harnesses.

作者对 ADP 的总结：它是 agent 数据集之间的轻量“中介语言”。

> Looking ahead, we see three immediate directions: multimodality, standardized evaluation, and community growth and data quality.

未来方向包括多模态、标准化评估，以及社区数据质量建设。
