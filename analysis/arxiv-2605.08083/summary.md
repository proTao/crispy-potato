---
title: "AutoTTS: LLMs Improving LLMs — Agentic Discovery for Test-Time Scaling"
arxiv_id: "2605.08083"
source_url: "https://arxiv.org/pdf/2605.08083"
venue: "NeurIPS 2026 (preprint)"
tags:
  - test-time-scaling
  - agentic-discovery
  - llm
  - reasoning
  - parallel-reasoning
  - automl
---

# 简要总结

这篇论文提出 **AutoTTS**，把 test-time scaling（TTS）策略的设计从“研究员手工设计启发式”改造成“研究员构造发现环境，让 LLM agent 自动搜出策略”。

作者的核心判断是：现有 TTS 方法（self-consistency、ASC、ESC、ST-BoN、Parallel-Probe 等）虽然形式各异，本质上都可以看作是一个 width–depth 控制空间里的不同手工策略——什么时候开新分支、什么时候继续生成、什么时候探一下中间答案、什么时候剪枝、什么时候停止。这个空间到目前为止没有被系统搜索过，全靠研究员凭直觉调阈值。

AutoTTS 的关键设计是：把 TTS 形式化成一个 controller synthesis 问题，让 Claude Code 风格的 explorer agent 在一个**离线 replay 环境**里反复提出代码控制器并打分。三个工程要点让这件事变得可行：

1. **离线 replay 环境**：每个问题预采样 128 条 reasoning 轨迹，每 500 token 设一个 probe 点，所有评测都从预采样数据中读，单轮 controller 评估不再需要重新调 LLM。
2. **Beta 参数化**：每个 controller 只暴露一个标量 β，所有内部超参由 β 单调映射出来，避免 agent 在多维超参里过拟合到搜索集上的 sharp threshold。
3. **执行轨迹反馈**：除了 accuracy/cost 这种标量信号，把 controller 的完整决策序列也喂回给 explorer，让它能诊断为什么上一轮失败而不是只看一个数字。

在 4 个 Qwen3 模型（0.6B / 1.7B / 4B / 8B）和 AIME24 / AIME25 / HMMT25 上的实验里，AutoTTS 在 AIME24 上搜出的 controller 直接迁移到 AIME25 和 HMMT25 不重搜，4 个模型中 3 个的平均准确率超过所有手工 baseline；β=0.5 时 token 消耗比 SC@64 少约 69.5% 但精度持平，β=1.0 时 8 个 case 里有 5 个把峰值精度推到所有手工方法之上。整个发现过程 **一次性花费 39.9 美金、160 分钟**。

最有意思的是发现出来的 controller 本身——作者称之为 Confidence Momentum Controller，它在 EMA 动量上做趋势判停、把宽度和深度通过共享 evidence 信号耦合起来、对齐多数答案的分支多分配 probe 步、对持续偏离的分支才慢慢放弃。这种“四个机制合在一起”的设计，作者直白地说，是手工设计很难一次设计出来的。

论文的真实贡献不在于又一个 TTS 算法，而在于把“TTS 设计”整体从 manual 转成 environment design + agentic search，这个范式如果成立，对 inference-time 算法这一整类研究都会有方法论级别的影响。
