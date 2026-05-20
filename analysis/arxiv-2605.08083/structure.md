# 文章结构解析

## 1. Introduction

切入角度是“TTS 设计一直是手工艺”。开篇先讲现状：现有 TTS 方法各自为政，研究员凭直觉设计 branching、pruning、stopping 启发式，再调阈值。

紧接着抛出一个再框架的视角：尽管这些方法在形式上差异很大，**很多都可以看作是 width-depth 控制空间里手工指定的特例**——SC、ASC、ESC、ST-BoN、Parallel-Probe 都被画在同一张图上，对应不同的“穿越路径”。这一段图（Figure 2）非常直观，是论文最有说服力的视觉论据之一：把所有现有方法都摆在同一坐标系上，自然引出“为什么不直接搜这个空间”。

随后作者提出 AutoTTS：把人的工作从“设计 controller”转成“构造 environment”，让 explorer LLM 在环境里搜索。proof-of-concept 是 width-depth controller synthesis；难点是 search 空间大且只能拿到标量反馈，对应论文的两个核心补丁——beta parameterization 和 execution trace feedback。

intro 的结尾是论文的最强一句话：“the right place to invest human effort is in environment design, not strategy design.” 这把全文的方法论立场摆得很清楚。

## 2. Test-Time Scaling as Algorithmic Search（problem_setup.tex）

这一节用统一的形式语言重写了 TTS。状态、动作、转移、聚合规则、目标函数全部写出来，让所有现有方法都成为这个 controller 空间的特定 instantiation。

值得注意的几点：
- 状态显式包含每条 branch 的 prefix 和已 probe 过的中间答案。
- 动作集只有 5 个原子动作（BRANCH、CONTINUE、PROBE、PRUNE、ANSWER）。
- 控制器是“代码定义的策略” π(·|s, β)，加自带的聚合规则 Agg。
- 优化目标是 accuracy 减去 γ·cost 的期望最大化。

这种数学形式化的目标不是为了证明定理，而是为了让 controller search 这件事可以被精确地放进 explorer 的 prompt 里。所有现有方法都是这个空间里的一些点；AutoTTS 要让 agent 在这个空间里自己找到更好的点。

## 3. AutoTTS: Environment-Driven Discovery（method.tex）

这一节给了三个子组件，对应三个工程难题。

- **Replay Environment Construction**：把所有 LLM 调用前置到 search 之前，搜索期间 controller 的 BRANCH/CONTINUE/PROBE 都从存储的 trajectory 数据里读，单次评估几乎无成本。
- **Discovery Loop**：每轮 explorer 读历史 H、改 controller 代码、跑评测、把结果（标量曲线 + 执行轨迹）追加进 H，5 轮后选 search 集上 accuracy 最高的 controller。
- **Beta Parameterization**：强制 controller 只暴露一个标量 β，并提供从 β 到所有内部超参的单调映射，让 search 空间塌缩成 1D。

这三个组件分别解决了 search 太贵、反馈太稀疏、空间太宽这三个独立的问题。论文写得很务实，没有过度概念化。

## 4. Experimental Setup（experiment_setup.tex）

实验设置交代得很清楚：4 个 Qwen3 规模，AIME24 作为 search 集，AIME25 + HMMT25 作为 held-out。每问题预采样 128 条轨迹，500 token 一个 interval。每 controller 跑 64 次随机抽 32 条子集取平均降方差。

baseline 是 4 种 representative 手工方法：SC@64、ASC、ESC、Parallel-Probe，覆盖了 fixed-budget 与 dynamic budget 两类。

## 5. Results and Analysis（experiment.tex）

实验部分按递进展开：

- **Main results**：在 4 个模型 × 3 个数据集上比手工 baseline，AutoTTS β=0.5 给出大幅 token 节省与持平精度，β=1.0 给出更高峰值精度。
- **Scaling curves**：用 β 扫描出 accuracy-token 曲线，整个曲线压在所有手工 baseline 之上。重点是 AutoTTS 不只是同 accuracy 下少花 token，它在 peak accuracy 上也更高。
- **Generalization**：跨模型族（DeepSeek-R1-Distill-Llama-8B）、跨任务（GPQA-Diamond 非数学）依然有效。
- **Ablation**：beta 参数化和执行轨迹反馈都被证明是关键。
- **Efficiency**：5 轮 discovery 一共 39.9 美金、160 分钟。
- **Evolution of discovery**：可视化 5 轮 search 过程，前期 over-aggressive 被反馈纠偏，后期做精细调整。
- **Analysis of discovered controller**：四个 non-obvious 机制——EMA 趋势判停、宽度-深度耦合、对齐感知深度、保守剪枝。

整个实验的递进顺序是：先 main metric 击败 baseline，再 scaling curve 证明帕累托优势，再迁移证明不是过拟合 search 集，再 ablation 证明每个设计选择都有效，再分析发现出来的 controller 来给读者一个 takeaway。

## 6. Related Work

把 AutoTTS 放在两条线之间：
- **TTS 这条线**（efficient parallel reasoning + efficient sequential reasoning）：所有方法都是手工设计。
- **AutoML / 算法发现这条线**（FunSearch、EoH、AlphaEvolve、ADAS、Meta-Harness、TTT-Discover、ThetaEvolve）：在数学、AI 模型架构、test-time training 上把算法 search 自动化了。

作者明确写：TTS 这一线还没人把它当作 algorithm discovery 问题。AutoTTS 的核心 reframing 是把 TTS 转成 controller synthesis over replay MDP，这又借用了 AutoML 这一线的 agentic search 工具。

## 7. Conclusion

非常 take-away 风格：人类工作从“调启发式”转向“做发现环境”，agent 自己合成出来的 controller 已经能超越手工设计。一次性 39.87 美金 + 160 分钟说明这个范式现在就跑得起来。最后一句是“TTS 研究可以通过环境设计而不是策略设计来推进”，这是这篇论文的口号也是它的赌注。

## 整体节奏

论文的写法很 NeurIPS：先 reframing 问题、再给统一形式化、再给三个工程要点、再用一个有说服力的实验组合证明可行。和 ADP（agent 数据协议）那篇有点像，本质上都不是“发明新算法”，而是“发明一个让算法被自动发现的环境”。这种类型的论文一旦立得住，往往会引出一个新的 sub-area。
