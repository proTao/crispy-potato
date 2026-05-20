# 让 agent 自己搜推理策略：读懂 AutoTTS

过去三年，几乎所有玩 LLM 推理的人都在做同一件事：堆 test-time scaling（TTS）。给模型更多算力，让它在推理时生成多条思路、互相对照、剪枝失败分支、提炼最优答案。从最简单的 self-consistency，到 Adaptive Self-Consistency（ASC）、Early Stopping Consistency（ESC）、Self-Truncated Best-of-N、Parallel-Probe、Answer Consistency、DeepPrune……名字越来越多，论文越来越厚，但骨子里的形态高度相似：研究员凭直觉设计一种新启发式，写代码、调几个阈值、画一条 accuracy-token 曲线、号称比上一篇更好。

这个研究模式可以走多远？

NeurIPS 2026 投稿的 *AutoTTS: LLMs Improving LLMs — Agentic Discovery for Test-Time Scaling*（arXiv 2605.08083）给了一个非常激进的答案：走到头了。论文的核心论点不是又一个新算法，而是这一句话——研究员该花力气的地方不是设计 controller，而是设计能让 controller 被自动发现的环境。它把 TTS 从手工艺推到一种 search-able 的范式，并把这件事的工程门槛压到一晚 GPU 加 40 美金。

我读完之后的感受是：这篇论文真正的贡献不是它最终交付的那个 controller，而是它重塑了 “TTS 设计” 这件事本身。下面我从问题判断、方法论、工程实现、实验结果、边界与启示几个角度梳理一遍。

## 一、把现有 TTS 都画到一张图上

论文最有说服力的视角转换出现在导言里。作者把若干代表性 TTS 方法都画在同一张 width-depth 控制空间图上。横轴是宽度——并行采样了多少条 reasoning 分支；纵轴是深度——每条分支被深入到第几个 token interval。每个方法在这张图上对应一条独特的路径。

SC@64 占据的是固定满预算角落，宽 64、每条都跑满。ASC、ESC 只在宽度上自适应，跑到一定共识就停。Answer Consistency 反过来，只沿深度方向单链早停。ST-BoN 先扩到很宽，剪到一支再深入下去。Parallel-Probe 起手宽，边深入边渐进剪枝。这些方法在文献里被介绍时形式差异很大，引用网络也几乎不重叠，但放在同一坐标系里，它们其实只是同一个控制空间里被不同研究员手工指定的少量点。

这个统一视角带来一个非常自然的问题：既然有一个明确的控制空间，为什么没有人系统地搜索它？为什么这个空间里只有十几个被人工设计过的点？

作者给的答案有两层。第一层是技术——搜索任何一个 candidate controller 都意味着重新跑 LLM 生成大量 trajectory，成本高到没法 iterate。第二层是范式——做 TTS 的人习惯把自己当作算法设计者，从来没把“调度算力”当作可被 search 的程序合成问题。

AutoTTS 同时拆掉这两层障碍。

## 二、不是新算法，而是“让算法被自动发现”

AutoTTS 的方法论可以被压缩成一句话：把 controller 重写成代码，把 controller 的优化重写成 program search，把 program search 的评估重写成在 replay 数据上的查表。研究员的工作是搭好这套环境，剩下的让一个 explorer LLM 自己来。

具体来说，作者把 TTS 形式化为 MDP 风格的过程。状态包括问题本身、当前活跃分支集合、各分支已经生成到第几个 token interval、已经 probe 过哪些中间答案、各分支当前的 prefix 文本。动作集只有五种原子操作——开一条新分支、在某条分支上多跑一个 interval、暴露某条分支当前的中间答案、剪掉一条分支、终止推理并触发聚合。一个控制器就是一段代码，输入是上述状态加一个标量参数，输出是要采取的动作分布。

形式化本身没有太多新东西。重要的是这个形式化让 controller 变成一个完全可被 LLM 阅读和编辑的对象。Claude Code 拿到这个 schema 后，可以读懂自己上一轮写的代码、修改其中的判断逻辑、提交新版本去跑评测。整个 search 就这么循环起来。

但要真的让它跑起来，三件事必须解决：评估太贵、搜索空间太宽、反馈太稀疏。论文用三把工程钥匙分别处理这三件事。

## 三、第一把钥匙：把 LLM 调用挪到 search 之前

最大的成本来源是每次评估一个 controller 都要重新跑一次 LLM 生成。要支持五轮 search、每轮要 sweep 多个 β、再乘上多个模型和多个数据集，naive 实现的总 LLM 调用次数是天文数字。

AutoTTS 的解法朴素到几乎让人怀疑“这就行了？”——它把所有 LLM 调用都前置到 discovery 之前。

具体做法是按照 Parallel-Probe 的协议，对每个搜索题目预采样 128 条独立 reasoning 轨迹，每 500 个 token 设一个 probe 点，把每个 probe 点上的 prefix 和对应的中间答案都存下来。这样就构造出了一个静态的 replay 矩阵。之后 controller 的所有决策——开新分支、继续生成、读中间答案、剪枝——都不再调 LLM，全部从这堆预存数据里读。一次 PROBE 动作就是去查表，零成本。

这一招带来的变化是数量级的。原本指数增长的 search 成本被压成一次性的预采样开销，之后无论 controller 怎么迭代，单次评估都极便宜。论文报告整个 5 轮 discovery 一共 39.9 美金、160 分钟，几乎全部花在初始预采样上。

这个 trick 看起来朴素，但它实际上重新定义了 search 的经济结构。它和强化学习里 offline RL 的精神类似——用固定数据集换掉昂贵的 online interaction，把昂贵动作转移到一次性预处理。这种思路在 inference-time 研究里其实有很多潜在应用，不只是 TTS。

当然，replay 也带来一个根本性限制：所有 candidate controller 都只能在这堆静态轨迹上玩。后面会回到这一点。

## 四、第二把钥匙：用单个标量塌缩搜索空间

第二个麻烦稍微 subtle 一点。作者做初步实验时发现，agent 倾向于提出超参很多的 controller——最多能堆到 10 个 magic number。这本是一件“可解释性差但表达力强”的事，但放在 5 轮 search、每轮只有几个 candidate 评估机会的短预算下，会产生一个非常糟糕的失败模式：agent 学会了在搜索集上找到 sharp threshold 的组合，让 token 大幅下降，但这种组合根本经不起留出集的考验。

这是一种很经典的 hyperparameter overfit。在传统 ML 里你会用 cross-validation、early-stopping、隐式正则化来缓解；但在这里 agent 自己定义模型空间，传统手段都不太适用。

AutoTTS 的解法很别致：强制 controller 只暴露一个标量 β，剩下所有内部超参必须由 controller 自己写一个从 β 到那些超参的映射函数推导出来，并且这个映射必须是单调的——更大的 β 必须对应更大的 token 预算。

这一招把 search 空间从十几维塌缩成 1D，同时禁掉了 agent 在多维空间里找到 sharp threshold 的可能性。它还有一个意外的副产品：最终 controller 自带可调节的 budget knob，部署时只需要扫 β 就能在 accuracy-token 上滑动。

更有意思的是，这个映射函数本身也是 explorer 写的。也就是说，agent 不只在搜 controller，它同时也在搜 “这个 controller 的调度参数应该怎么响应预算变化”。这是一种 meta 层面的程序合成，传统 AutoML 几乎不会处理这类问题。

ablation 里这件事的影响也很明确：去掉 beta 参数化之后，accuracy 从 53.1 掉到 49.0，token 看起来骤降但其实是过拟合伪降本。这条 ablation 行写得很有意思——它告诉我们 agent 的 reward hacking 在没有约束时会立刻爆发，而单调 1D 约束是阻止它的最低成本干预。

## 五、第三把钥匙：execution trace 作为一等反馈

最后一个问题是反馈结构。如果每轮 explorer 只能拿到 accuracy 和 token 两个数字，它不知道为什么上一版失败，下一步只能瞎试。

AutoTTS 把每个 controller 的完整执行轨迹也喂回去——controller 在每道题上是怎么决策的、什么时候开了第二条分支、什么时候第三条、何时 probe、何时剪、最后怎么聚合。所有这些过程信号都被写进历史 H，下一轮 explorer 读 H 时既看见 accuracy 曲线，也看见决策时间线。

这一点和最近 agent 工作里反复浮现的一个共识很一致：标量分数不够，过程反馈才能让 LLM 做 causal attribution。Meta-Harness 这类工作里也强调同样的事情。AutoTTS 在 ablation 里把它量化了：去掉执行轨迹后 accuracy 从 53.1 掉到 51.6，token 反而上升到 824K，几乎涨了 50%。这说明 agent 在没有过程信号时找不到方向，只能盲目堆算力。

把视角拉远一点，这其实是一条非常通用的方法论原则。任何让 LLM agent 去优化或迭代的系统——RLHF 的 reward 设计、coding agent 的 test feedback、auto-eval 的 judge——都应该把过程轨迹作为反馈的一等公民，而不是只给标量分数。AutoTTS 是这条原则在 TTS 设计上的一个具体落地。

## 六、实验：跨模型 + 跨任务 + 单次成本 40 美金

实验设置非常工程化。模型用 4 个 Qwen3 规模——0.6B、1.7B、4B、8B。搜索集是 AIME24，留出集是 AIME25 加 HMMT25，全部是数学竞赛风格的 reasoning 题。每题预采样 128 条 trajectory，500 token 一个 probe interval。每个 controller 评估时再独立跑 64 次随机抽 trajectory 子集取平均降方差。

5 轮 discovery，Claude Code 当 explorer，每轮提一个新 controller，跑评测，把结果喂回历史。

主结果分两个方向看。第一个方向是同 accuracy 下省 token：β=0.5 时跨 4 个模型平均 token 比 SC@64 少约 69.5%，accuracy 持平在 45.3 vs 45.2。第二个方向是同 token 下提精度：β=1.0 时 8 个 (model, dataset) 组合中 5 个把峰值精度推到所有手工 baseline 之上，比如 Qwen3-4B 的 AIME24 从 80.0 提到 83.5、Qwen3-8B 的 AIME24 从 80.4 提到 85.8。

更让人侧目的是迁移结果。同一个在 AIME24 + Qwen3 上搜出来的 controller，搬到 DeepSeek-R1-Distill-Llama-8B 上跑 HMMT25 拿到 27.2%、token 只用 SC@64 的 54%；搬到完全非数学的 GPQA-Diamond 上 token 只用 30%、精度还提了一点。一个在数学题上搜出来的 controller 跨模型族、跨任务类型依然有效，意味着它学到的不是“怎么解 AIME”，而是“怎么管理一群 evidence 来源、什么时候相信共识、什么时候继续探索”。这种抽象能力是手工设计 controller 时最容易被低估的部分。

整个 discovery 一次性 39.9 美金、160 分钟。这不是论文用来炫的数字，而是用来表态的——这种范式现在就跑得起来，不是“未来工作”，是“每个研究方向都可以试一试”。

## 七、发现出来的那个 controller 是什么样

附录里详细描述了最终选出来的 controller，作者称之为 Confidence Momentum Controller。它由四个机制组成，每一个都不算革命，但放在一起形成了一个互相牵制的反馈回路。

第一个机制是**趋势判停**。controller 维护一个 pool confidence 的 EMA 信号，停止条件不是“当前 confidence 高”，而是“EMA 水平高且趋势非负”。这一条直接挡掉了一类常见失败——某一轮里所有分支偶然同意一个错误答案，confidence 瞬时飙到 0.9，naive 早停会立刻终止，CMC 看到趋势没站稳就继续跑下去。

第二个机制是**宽度和深度通过同一信号耦合**。当 EMA delta 增长很猛、说明共识在快速形成时，controller 压制开新分支、把算力压在当前分支上深入；当 EMA delta 停滞或者回落、说明现有分支跑不出共识时，反过来扩宽。这种 width-depth 联动是所有手工 baseline 都没有的——传统方法要么只调宽要么只调深。

第三个机制是**对齐感知深度分配**。每轮 controller 会看哪条分支当前的答案和 pool winner 一致，给这些分支额外的 probe 步——把算力压向正在形成共识的分支，同时维持其他分支的最低活跃度。

第四个机制是**保守剪枝**。一条分支只有连续多轮持续偏离 pool winner 才被放弃，并且永远保留至少两条活跃分支。这避免了 over-aggressive pruning 这种最常见的失败模式。

把这四件事写出来不算难，难的是协调它们之间的耦合关系——EMA 阈值多少、burst 步数多少、abandon patience 几轮、最少保留几条分支，每个参数都要相互配合。手工设计很难一次设计出这种 coordinated complexity，作者直白地写了这句话。

我倾向于相信他们。这种四机制 controller 看起来就像是某种自然选择的产物——五轮 search、每轮观察上一版失败模式做局部修正，最后慢慢演化出来一个互相补位的结构。

## 八、几个值得追问的边界

论文整体我评价很高，但有几个地方仍然值得追问。

第一个边界是 replay 的反事实问题。离线 replay 的便宜来自“静态”——所有 trajectory 都是预采样的。这意味着 controller 永远不能改变 LLM 的生成倾向。如果一个理论上更好的策略需要在 prompt 里加 meta-instruction、或者让 LLM 知道当前是第几次重试，它就跳出了 replay 矩阵覆盖的范围，AutoTTS 的搜索看不到这种解。此外 replay 假设不同分支独立——但真实 inference 中分支之间会共享 KV cache、共享 prompt、甚至共享 hidden state。

第二个边界是 search 长度。5 轮真的很短。和 AlphaEvolve、FunSearch 那种几千轮 evolutionary search 比，AutoTTS 更像是“可行性证明”。这一方面说明 frontier coding agent 已经强到能在 5 轮里做出明显改进，另一方面也意味着这块上限远未触及。把 budget 拉到 50 轮、100 轮会发生什么？会发现更精致的 controller 还是会陷入局部最优？这是非常自然的下一步。

第三个边界是控制空间本身。论文只搜了 width-depth 这一类 TTS。tree search、verifier-guided refinement、self-refine 这些更复杂的控制结构没在这次的环境里。每加一类结构都需要重新设计动作集和 replay 协议，工作量不小。

第四个边界是 explorer 的依赖。整个 search 用的是 Claude Code 一个 frontier coding agent。如果换成开源模型，发现能力会下降多少？这是论文坦诚承认的局限。

这些边界并不削弱论文的核心论点，只是说明这套范式还有很长的路可以走。

## 九、对其他 inference-time 研究的方法论启示

把视角从 TTS 拉远，AutoTTS 给做 inference-time 算法的人提供了几条可以借鉴的范式。

第一条是用统一控制空间重新审视既有方法。当一个研究方向出现大量看似不同的启发式，最有价值的工作往往是把它们都画到同一张图上，问一句——既然这是一个空间，为什么没人系统搜过它？TTS 的 width-depth 空间是一个典型例子，但同类视角可以扩展到 agent harness 设计、tool selection、retrieval 策略、planning 模板。

第二条是用 replay 把贵的 online 评估换成静态查表。任何需要反复评估某种策略的研究，只要策略空间和数据采样可以解耦，都可以考虑预采样 + replay 的工程结构。这不是新思路（offline RL 早就用），但 AutoTTS 提醒大家这一招对 inference-time 设计同样适用。

第三条是用单标量约束 search 空间。当你让 LLM agent 自由提超参时，agent 几乎一定会过拟合到搜索集上。强制只有一个 scalar、要求单调映射，是一种成本极低的正则化。

第四条是把过程反馈作为一等公民。在任何 LLM-as-researcher 的 setup 里，给 agent 完整的执行轨迹、过程日志、失败案例的中间状态，会显著提升迭代效率。给标量分数只能让 agent 瞎试。

这四条加在一起，就是 “environment-driven discovery” 这种范式的工程骨架。AutoTTS 是它在 TTS 上的具体实例，但骨架本身可以泛化到很多场景。

## 十、结尾：环境设计是新一代研究的杠杆

回看这两年 AI 研究里那些 traction 最强的范式转换——RLHF 把反馈对齐成 reward model、scaling law 把模型设计成数据问题、agent 框架把工具使用变成可学习行为——它们都有一个共同点：把人类原本直接做的事，转换成了人类设计环境、机器在环境里搜索的形式。

AutoTTS 是把这个模式套到 TTS 算法设计上的尝试。它的赌注是：研究员手工设计 controller 的时代结束了；新研究员的工作是设计 environment，让 explorer agent 在里面自动搜出更好的 controller。

这个赌注会赢吗？现在还不好说，但论文给的几个信号让人愿意相信它有戏。第一，发现出来的 controller 真的比所有手工方法好，并且能跨模型族、跨任务迁移。第二，整个发现过程便宜到 40 美金，意味着这种实验可以被每个 lab 重复，不会卡在算力门槛上。第三，发现出来的四机制 controller 确实有 coordinated complexity，是手工设计不容易达到的。

更长远地看，这种 environment-driven discovery 可能会改变 inference-time 研究的论文形态。我们可能会看到更少“一种新启发式”、更多“一种新发现环境”；评测会从 “algorithm vs baseline” 变成 “environment-A 下 agent 发现的 strategy 比 environment-B 下 agent 发现的 strategy 好”；论文署名里会出现一种新角色——environment designer，他们的贡献是定义状态、动作、反馈、目标，不是写算法。

这条路是不是历史的必然？我没有答案。但 AutoTTS 至少展示了一件事：当你愿意停下来，问一句“我是不是应该花两天搭好发现环境而不是再调一次阈值”，得到的回报可能远大于多写十个手工启发式。这是这篇论文留给做推理研究的人的最大启发。

下次准备给 TTS 加新启发式之前，也许值得先停一下，把现有方法画到一张控制图上，问问自己——我是不是该让 agent 去搜，而不是自己手调？
