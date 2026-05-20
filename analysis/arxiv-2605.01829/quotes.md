# 重要引用片段

> Brain MRI foundation models learn rich representations of anatomy, but interpreting what clinical information they encode remains an open problem.

脑 MRI foundation model 学到了关于解剖的丰富表示，但它们到底编码了什么临床信息，仍然是一个开放问题。这是论文的总切口。

> Standard sparse autoencoders (SAEs) suffer from severe feature collapse in deep transformer layers, and in Alzheimer's disease (AD) research, aging confounds nearly every clinical variable, making naive annotation unreliable.

把脑 MRI 上 SAE 的两个独有难题一句话说穿：深层 feature collapse + 年龄无所不在的混淆。

> Features that appear to predict AD progression may instead reflect normal aging, comorbidity burden, or scanner artifacts.

这是医学 ML 里反复被强调但往往没被认真处理的问题：好看的预测分数可能根本不是疾病信号。

> An SAE trains a sparse, overcomplete dictionary on a model's internal activations so that each representation is reconstructed from a small set of active dictionary elements, where each element ideally corresponds to a single interpretable concept.

干脆利落的 SAE 概念定义，对入门读者很友好。

> A feature is alive if there exists some sample where its activation is positive, and dead otherwise. As transformer representations become increasingly structured with depth, most dictionary elements receive zero gradient through the sparsity gate and are never updated.

把 feature mortality 的力学原因写得很清楚：稀疏门会切断绝大多数字典元素的梯度通路。

> The manifold term operates on pre-activations and is therefore activation-agnostic; it can be combined with any sparsity gate.

GeoSAE 设计上的关键句：流形正则作用在 pre-activation 上，与稀疏门解耦，对所有激活函数都通用。

> Without correction, nearly every feature appears AD-related because both the feature and diagnosis correlate with age.

如果不做去年龄混淆，几乎每个特征都会被错标为 “AD 相关”。这一点对未来医学 SAE 工作是个提醒。

> At the optimal layer (layer 9), GeoSAE produces 161 alive features, 7 times more than a standard SAE.

主结果之一：流形正则把存活特征数量提升约 7 倍。

> Cross-cohort activation consistency reaches r=0.97, a 32% improvement over standard SAEs (r=0.74).

医学 ML 视角下最有分量的数字：跨队列激活一致性达到 0.97，比标准 SAE 高 32%。

> Dropping AD-related features causes the largest AUC decrease, while dropping comorbidity features has negligible effect, confirming that AD features are both sufficient and necessary for conversion prediction.

类别 ablation 的核心结论：AD 相关特征对预测既充分又必要，共病特征几乎不起作用。

> The geometric structure of foundation model representations can guide the extraction of clinically transparent, mechanistically interpretable features from black-box embeddings.

结论部分对方法论的抽象概括，把 “FM 几何结构作为 SAE 监督信号” 这个想法升华为可推广的命题。
