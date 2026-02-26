---
source: https://thestacks.org/publications/idea-prospective-biology
---

# 重要引用

## 关于核心论点

**"Since biological data are often non-independent, more data doesn't always mean more insight. We argue that a prospective approach is needed to uncover the deepest principles of life."**

由于生物数据往往是非独立的，更多的数据并不总是意味着更多的洞见。我们认为，需要一种前瞻性方法来揭示生命最深层 的原则。这是全文的核心论点，开篇即亮出。

**"Biology needs to become prospective."**

生物学必须变得前瞻性。这是全文的主旨口号，简洁有力地概括了作者的主张。

**"There's no excuse to gather data blindly; biology must become prospective."**

没有理由盲目收集数据；生物学必须变得前瞻性。作者用这个有力的断言结束了开篇部分，为全文定下基调。

---

## 关于BFMs与数据非独立性

**"BFMs are a fitting culmination of biology's first big data era. They may well also be the harbinger of its end."**

BFMs是生物学第一波大数据时代的合适巅峰。它们也很可能是其终结的预兆。作者用这个优雅的比喻指出BFMs既是顶峰也是终结。

**"The utility of BFMs depends not only on the volume of data but also on its composition."**

BFMs的实用性不仅取决于数据量，还取决于其组成。这是一个关键但常被忽视的洞见。

**"Data imbalances abound. Around 40% of structures in the Protein Data Bank are human, UniRef is dominated by a few bacterial phyla, and five species account for over 65% of the Sequence Read Archive."**

数据不平衡无处不在。蛋白质数据银行约40%的结构是人类蛋白，UniRef由少数细菌门主导，五个物种占序列档案的65%以上。这些具体数据揭示了数据偏见问题的严重性。

**"When data points are evolutionarily or structurally related, models can 'cheat' by exploiting redundancy, inflating apparent performance while leaving underlying biases uncorrected."**

当数据点在进化或结构上相关时，模型可以通过利用冗余来"作弊"，表面性能膨胀但底层偏差未得到纠正。这是一个重要的技术洞见。

---

## 关于"更大规模"的陷阱

**"The prevailing response to these challenges has been to scale further: gather more data, train larger models, and embrace the 'bitter lesson' that compute and scale always win."**

面对这些挑战， prevailing 的回应是进一步扩大规模：收集更多数据，训练更大的模型，拥抱"计算和规模总是赢"的"痛苦教训"。这概括了当前的主流范式。

**"Massive increases in data volume don't yield proportional increases in unique information. ... Because of evolutionary nonindependence, statistical power doesn't scale linearly with sample size. A 30-fold increase in data volume doesn't yield 30-fold increases in unique information."**

数据量的大幅增加不会带来与Unique信息成比例的增长。…由于进化的非独立性，统计功效并不随样本量线性增长。30倍的数据量增长不会带来30倍 Unique 信息的增长。这是文章最核心的定量洞见之一。

**"We seldom know how much redundancy we're adding, where it occurs, or how it biases downstream models."**

我们很少知道我们增加了多少冗余，它发生在哪里，或它如何偏置下游模型。这指出了当前实践的一个严重问题。

---

## 关于贝叶斯框架

**"Bayesian reasoning formalizes learning from evidence as an iterative process: prior beliefs are updated by new data to yield a posterior distribution that captures remaining uncertainty."**

贝叶斯推理将学习形式化为迭代过程：先验信念被新数据更新，产生捕捉剩余不确定性的后验分布。这是对贝叶斯方法的简洁定义。

**"This framing emphasizes that not all new data are equally informative. A species whose proteome closely resembles those already sampled will induce only a slight shift in the posterior. In contrast, a species enriched for rare or novel clusters will substantially reshape it."**

这个框架强调并非所有新数据都同等信息丰富。一个蛋白质组与已采样高度相似的物种只会引起后验的轻微转变。相反，富含稀有或新簇的物种将大大重塑它。这捕捉了信息增益的核心直觉。

**"The value of new data is conditional on our goals (the estimand), our current knowledge (the prior), and our constraints on sampling effort."**

新数据的价值取决于我们的目标（估计量）、我们当前的知识（先验）和我们采样努力的约束。这概括了贝叶斯框架的核心洞见。

---

## 关于"痛苦教训"的反转

**"Viewed through this lens, we see an inversion of the 'bitter lesson': efficient compute doesn't require data to be simply abundant or diverse, but of high utility."**

通过这种视角，我们看到了"痛苦教训"的反转：有效的计算不需要数据只是丰富或多样，而是具有高实用性。这是文章最具原创性的贡献之一。

**"There's no single optimal dataset independent of context."**

没有独立于背景的最优数据集。这个结论强调了在科学设计中背景的重要性。

**"The future of biological discovery won't belong to those who merely accumulate the largest haystacks or automate its brute force collection, but to those who develop the sharpest magnets for finding needles."**

生物学发现的前途不属于那些仅仅积累最大干草堆或自动化其暴力收集的人，而是属于那些开发最精确的磁铁来寻找针的人。这是全文的诗意收尾，富有哲理。

---

## 关于实践指导

**"Our goal is to highlight how we might transition from random, scale-driven data collection to an adaptive, inference-driven process — one that treats biological measurement as an act of learning rather than mere accumulation."**

我们的目标是强调我们如何可能从随机、规模驱动的数据收集转变为主动的、推理驱动的过程——将生物测量视为学习行为而非仅仅是积累。这阐明了文章的实践目标。

**"By explicitly modeling the dependencies between biological entities — whether they're evolutionary relationships between species or structural similarities between proteins — we can calculate the expected information gain of a proposed experiment before a single sample is sequenced."**

通过明确建模生物实体之间的依赖关系——无论是物种之间的进化关系还是蛋白质之间的结构相似性——我们可以在一个样本被测序之前计算预期实验的信息增益。这描述了前瞻性方法的实际应用。

**"Instead of being passive consumers of opportunistic databases, biological foundation models can become active participants in the scientific process, guiding experimentalists toward the 'dark matter' of the biological universe — the rare, the divergent, and the truly novel."**

与其成为机会主义数据库的被动消费者，生物基础模型可以成为科学过程的主动参与者，引导实验者走向生物宇宙的"暗物质"——稀有的、分化的、真正新颖的东西。这是一个远景描述。

---

## 关于具体发现

**"Eukaryotic phyla contribute substantially more information on average (mean IG = 4999 bits) than bacterial (523 bits) or archaeal phyla (166 bits)."**

真核生物门平均贡献的信息（平均IG = 4999 bits）比细菌（523 bits）或古菌（166 bits）多得多。这是文章的一个重要经验发现。

**"However, efficiency-adjusted analysis reverses the earlier taxonomic patterns. Prokaryotic phyla now appear more information-rich per sampled protein, with Mycoplasmatota ranking highest."**

然而，效率调整后的分析逆转了之前的分类学模式。细菌门现在看起来每个采样的蛋白质更具信息量，Mycoplasmatota排名最高。这展示了贝叶斯分析如何揭示反直觉的模式。

**"Under subsampling, IG variance is strongly negatively correlated with mean IG (r = -0.93)."**

在子采样下，IG方差与平均IG强负相关（r = -0.93）。这揭示了采样设计中的一个关键权衡。
