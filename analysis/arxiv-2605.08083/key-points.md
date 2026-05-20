# 关键要点

## 1. 问题判断：TTS 设计是“手艺活”，不是科学

作者一开始就指出现状：现有 test-time scaling 方法都是手工设计的，研究员凭直觉决定 controller 在什么时候 branch、deepen、probe、prune、stop，再 grid-search 几个阈值。每篇 TTS 论文几乎都在重复同一件事——设计一种新启发式、写代码、调参、报告 Pareto 曲线。

把这堆方法放在一起看，会发现它们本质上都活在一个共同的 **width–depth 控制空间**里：
- SC@64 占据了固定满预算角落。
- ASC、ESC 只沿宽度方向上做自适应。
- Answer Consistency 只沿深度方向做单链早停。
- ST-BoN 先扩宽再剪到一支再深入。
- Parallel-Probe 起手宽，边深入边渐进剪枝。

这意味着 TTS 设计可以重新被理解成 “在一个结构化控制空间里搜策略”，而不是一个个孤立的灵感。

## 2. 核心提议：换设计对象，从 controller 换成 environment

AutoTTS 的口号很直接：don't design controllers, design environments.

具体来说，研究员的工作从“设计某种启发式”改成“定义一个 discovery environment”——指定状态、动作集、反馈信号、目标函数。然后 explorer LLM（论文中是 Claude Code）在这个环境里反复提出 controller 代码、跑评测、看反馈、修改代码。

这背后的方法论假设是：
- 控制空间是结构化且可被 LLM 阅读的（动作集、状态变量都明确）。
- LLM 现在已经强到可以胜任 controller synthesis 这个 program search 任务。
- 只要环境构造得便宜、反馈细致，就可以负担多轮 search。

## 3. 形式化：Controller synthesis over MDP-like state space

论文把 TTS 写成一个 MDP 风格的过程：

- 状态 s_t 包括问题、当前活跃分支集合、各分支的深度、各分支已生成的 prefix、已经 probe 过的中间答案。
- 动作集 A(s_t) = {BRANCH, CONTINUE(i), PROBE(i), PRUNE(i), ANSWER}。
- 一个 BRANCH 起一条新链，CONTINUE 在某条链上多生成一个固定长度的 interval，PROBE 暴露当前 prefix 的中间答案而不前进，PRUNE 把链从活跃集移除但保留信息，ANSWER 终止并触发聚合。
- 计算成本 = 所有分支累计深度（按 interval 计），可选地加上 probe 成本。

要找的是一个 **代码定义的策略 π(·| s, β)** 加聚合规则 Agg，使得 accuracy 减去 γ·cost 的期望最大。每条 candidate controller 是一段可以被 explorer agent 直接编辑的 Python 代码。

这个形式化的主要价值不是数学严谨度，而是把所有现有 TTS 方法都装进了同一个抽象，让“search over methods”变得可表达。

## 4. 让 search 跑得起来的三把钥匙

### 4.1 离线 replay 环境

这是整个方案能跑的工程前提。要在线评估一个 controller 就得真去调 LLM 生成轨迹，五轮 search × 多个 β × 多个数据集 × 多个模型，成本立刻爆炸。

AutoTTS 的做法是：先按 Parallel-Probe 的协议为每个问题预采样 128 条独立的 reasoning 轨迹（temperature 0.7，每 500 token 设一个 probe 点），把这些 prefix 和中间答案全部存下来。之后 controller 的 BRANCH/CONTINUE/PROBE/PRUNE 决策都从这堆预采样数据里读，不再调 LLM。

每个 controller 还会被独立评估 64 次，每次随机抽 trajectory 子集，结果取平均，降低方差。这一招把整轮 search 的代价压到 39.9 美金、160 分钟。

### 4.2 Beta 参数化

作者在初步实验里发现，agent 倾向于提出最多 10 个超参的 controller。在 5 轮 search 这种短预算下，这种高维空间会让 agent 陷入“在搜索集上找到一个 sharp threshold 就胜利”的过拟合。

解决办法是强制每个 controller 只暴露一个标量 β，并要求 controller 自己写一个**单调映射函数** β → 所有内部超参，且更大的 β 必须对应更大的 token 预算。这把搜索空间塌缩成 1D，并且把“调阈值赢搜索集”的 shortcut 切掉了。

值得注意的是这个映射函数本身也是 agent 写出来的——也就是说，agent 在不断改进 controller 的同时也在改进自己的“调参方式”。

### 4.3 执行轨迹反馈

只看 accuracy 和 token 这种标量数字，agent 知道 controller “没赢”，但不知道“为什么没赢”。AutoTTS 把每个 controller 的完整执行轨迹（每一步开了哪条分支、剪了哪条、停在哪一步、当时的 evidence 是什么）作为反馈历史 H 的一部分。

agent 每轮先读 H——里面有所有以前的 controller 代码、accuracy/cost 曲线、执行轨迹——再分析“上轮哪里出了问题”，然后写下新 controller。这种细粒度反馈在论文 ablation 里被证明是关键：去掉执行轨迹后平均精度从 53.1 掉到 51.6，token 反而上升 43%。

## 5. 实验设置

- 模型：Qwen3 系列 0.6B / 1.7B / 4B / 8B 四个规模。
- 搜索集：AIME24（math 推理）。
- 留出集：AIME25、HMMT25。
- 离线 replay：每问题预采样 128 条轨迹，500 token 一个 probe 点。
- 每 controller 跑 64 次 trajectory 子集采样取平均。
- 5 轮 discovery，Claude Code 作为 explorer。
- 选最终 controller 的标准是 AIME24 上 accuracy 最高。
- 一旦 controller 选定就被冻结，直接用于其他场景。

baseline：SC@64、ASC（threshold 0.95）、ESC（chunk size 8）、Parallel-Probe。

## 6. 主结果

发现的 controller 在 4 个模型中 3 个（0.6B、1.7B、4B）的留出集平均精度超过所有手工 baseline，在 8B 上和 SC@64 持平（62.7 vs 62.8）。但精度只是其中一面，token 节省更夸张：

- β=0.5 时，平均跨 4 个模型 token 消耗比 SC@64 少约 69.5%，accuracy 持平（45.3 vs 45.2）。
- β=1.0 时，8 个 (model, dataset) 组合中 5 个把 peak accuracy 推到所有手工方法之上。

代表性数字：
- Qwen3-1.7B 的 HMMT25：SC@64 是 24.2%，AutoTTS β=1 提升到 32.1%，token 从 1132K 降到 679K。
- Qwen3-4B 的 AIME24：从 80.0 提升到 83.5，token 从 886K 降到 424K。
- Qwen3-8B 的 AIME24：从 80.4 提升到 85.8，token 从 910K 降到 467K。

## 7. 跨模型与跨任务迁移

作者用同一个在 AIME24+Qwen3 上搜出来的 controller 测了两个迁移设置：

- DeepSeek-R1-Distill-Llama-8B 在 HMMT25：β=1 取得最高 accuracy（27.2 vs SC@64 的 26.7），token 从 985K 降到 533K；β=0.5 进一步降到 279K。
- Qwen3-1.7B 在 GPQA-Diamond（非数学）：β=1 和 β=0.5 都达到或略超 SC@64 的 41.3%（41.6%），token 从 510K 降到 270K 或 151K。

这个迁移结果本身比主表更有意义。一个在 AIME24 这种纯数学题上搜出来的 controller，能直接迁移到不同模型族（Llama-distill）和非数学任务（GPQA），说明它学到的不是“怎么解 AIME 题”，而是“在 reasoning 任务里怎么分配预算”这种更抽象的策略。

## 8. Ablation：两个设计都关键

- 去掉 Beta 参数化：accuracy 从 53.1 掉到 49.0，token 看起来骤降（575K 到 93K），但这是 agent 学会了 over-aggressive pruning 的过拟合伪降本，留出集上精度全面崩盘。
- 去掉执行轨迹反馈：accuracy 从 53.1 掉到 51.6，token 反而升到 824K。说明只靠标量反馈，agent 没办法理解为什么前一轮失败，只能瞎试。

## 9. 发现出来的 controller：Confidence Momentum Controller

作者把最终 controller 称为 Confidence Momentum Controller (CMC)，它有四个 non-obvious 的机制：

- **趋势判停**：维护一个 EMA 的 pool confidence，只有当 EMA 水平高且趋势非负时才停，避免被瞬时 confidence spike 误骗。
- **耦合宽度-深度控制**：宽度和深度通过同一个 EMA delta 信号联动——confidence 增长很猛时压制开新分支、停滞或回落时反过来扩宽。
- **对齐感知深度分配**：每轮里答案和当前 pool winner 一致的分支会得到 burst-aligned 的额外 probe 步，把算力压到正在形成共识的分支上。
- **保守剪枝**：一个分支必须连续若干轮持续偏离才被放弃，且至少保留两条活跃分支。

四个机制单独看都不算革命，但把它们组合起来形成一个互相牵制的反馈回路——这正是手工设计很难一次到位的地方。

## 10. 局限

- 只在 width-depth 这一类 TTS 上做了实验，没有覆盖 tree search、verifier-guided refinement 等更复杂的结构。
- 只用了 Claude Code 一个 explorer，是否开源 coding agent 也行未知。
- 5 轮搜索短，长 horizon 的 search 是否会带来更好结果尚未验证。
- replay 数据本身的预采样规模（每题 128 条）会影响搜索结果，论文没系统扫描这个超参。
- 真实部署时，replay 环境是“静态采样”，可能错过那些“不同 controller 会引导 LLM 走出不同样本”的反事实。
