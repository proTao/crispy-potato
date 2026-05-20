---
title: "Agent Data Protocol: Unifying Datasets for Diverse, Effective Fine-tuning of LLM Agents"
arxiv_id: "2510.24702"
source_url: "https://arxiv.org/pdf/2510.24702"
tags:
  - agent
  - fine-tuning
  - dataset
  - protocol
---

# 简要总结

这篇论文提出 **Agent Data Protocol (ADP)**：一种面向 LLM Agent 训练数据的轻量统一表示协议。作者认为 agent SFT 的瓶颈不只是缺少数据，而是现有数据分散在不同格式、工具接口和轨迹表示中，导致多个数据集难以混合训练、复用和比较。

ADP 把异构 agent 数据统一成 `Trajectory`，核心由 `Action` 和 `Observation` 交替组成；其中 Action 覆盖 API 调用、代码执行、自然语言消息，Observation 覆盖文本和网页状态。作者将 13 个现有 agent 数据集转换为 ADP，得到约 1.3M 条训练轨迹，并能进一步转换到 OpenHands、SWE-Agent、AgentLab 等不同 agent harness 的 SFT 格式。

实验显示，基于 ADP 数据做 SFT 后，Qwen2.5 系列模型在 SWE-Bench Verified、WebArena、AgentBench OS、GAIA 等任务上普遍提升，平均约 20%。论文最有价值的地方不是提出一个复杂新模型，而是把 agent 训练的数据标准化问题明确化，并展示“统一协议 + 多源数据混合”可以显著降低工程成本、提升跨任务迁移。
