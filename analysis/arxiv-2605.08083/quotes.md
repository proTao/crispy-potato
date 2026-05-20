# 重要引用片段

> Test-time scaling has emerged as a powerful paradigm for improving large language model performance by allocating additional computation during inference. However, performance depends not just on the amount of computation used, but on how it is allocated.

把 test-time scaling 的两个维度——“多少算力”和“怎么分配算力”——明确分开。论文的攻击面是后者。

> Existing strategies are largely hand-crafted: researchers manually hypothesize heuristics for when to branch, deepen, probe, prune, or stop reasoning trajectories, implement them, and tune thresholds by intuition.

一句话总结当前 TTS 研究的现状：手工艺。这是论文要打破的对象。

> Many of them can be interpreted as manually specified policies within some underlying computation-allocation space.

把现有方法重新叙述成共享同一个控制空间的不同手工策略，是这篇论文最关键的视角转换。

> AutoTTS shifts the human role to constructing discovery environments, where humans define the control space through states, actions, feedback, and objectives, and agents search within this space for effective allocation policies.

论文最核心的设计原则：人改成做 environment，agent 来搜 strategy。

> The key challenge is making the search over code-defined policies tractable: evaluating a candidate policy online requires generating token interval and probing answer on demand, which is prohibitively expensive at search time.

把工程难点说得很直白：online 评估太贵，所以必须把 LLM 调用前置到 replay 阶段。

> Each controller decision is then executed against this pre-collected data rather than invoking the LLM, making repeated controller evaluation affordable.

离线 replay 的设计核心。replay 把动态 LLM 调用换成静态查表。

> While scalar outcomes such as accuracy and token usage provide a coarse signal of whether a proposed controller is good enough, they reveal little about why a controller fails.

对 agent-as-researcher 的反馈设计提出明确判断：标量分数不够，必须给过程证据。

> With only five discovery rounds, navigating this high-dimensional space causes the agent to collapse onto extreme solutions—such as overly aggressive pruning thresholds—that happen to minimize token cost on the search set but fail to represent robust allocation strategies.

承认 agent 在多维超参空间里会过拟合 sharp threshold，自然引出 beta parameterization 的解法。

> Each controller must expose only a single hyperparameter β and implement a map function from β to all internal hyperparameters. We further require this map to be monotone, such that larger β corresponds to larger token budget.

beta 参数化的具体形式：1D + 单调。这是一种很优雅的搜索空间正则化。

> The discovered controllers generalize from the search benchmark to held-out benchmarks and across model scales, while the entire discovery process remains affordable due to fixed replay.

主结果一句话：迁移性强，搜索过程便宜。

> The discovered controller can better identify noisy or unproductive branches and redirect computation toward branches that contribute useful reasoning signals.

对发现出来的 controller 的本质刻画：它在动态地把算力从噪声分支挪向有信号的分支。

> Together, these mechanisms represent a level of coordinated complexity that would be difficult to arrive at through manual intuition alone.

对 4 机制 controller 的总结。这是一句很自信的论断：手工设计很难一次设计出这种 coordinated complexity。

> The right place to invest human effort is in environment design, not strategy design.

整篇论文的方法论口号，也是它的赌注。

> The one-time discovery cost of \$39.87 and 160 minutes demonstrates that environment-driven discovery is practical today, paving the way for a new paradigm where TTS research advances through environment design rather than strategy design.

结尾的把所有论点压缩成一段：成本已经低到这个范式不再是“未来工作”，而是“现在可做”。
