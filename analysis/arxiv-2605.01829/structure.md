# 文章结构解析

## 1. Introduction

切入角度是一个具体的临床痛点：脑部 MRI foundation model 在自监督预训练后已经能在年龄预测、疾病分类、脑龄估计等任务上做得很好，但它产出的高维特征对临床医生而言完全是黑盒。在 AD 这种以衰老为主要风险因素的疾病里，黑盒不仅是“不好看”，而是直接的临床风险——一个特征看起来在预测 AD，实际上可能只是在追踪正常衰老或共病。

作者列举几类已有可解释方法（GradCAM、integrated gradients、SHAP、linear probing、TCAV、disentanglement、concept bottleneck），逐条说明它们要么只给空间显著图、要么把 latent 当作单一向量、要么需要标签和模型修改，没办法 post-hoc 地把冻结 FM 表示拆成离散可命名的特征。这是把 SAE 引入这条研究线的合理性论证。

随后明确把脑 MRI 上做 SAE 的三个独有挑战拎出来：feature mortality、age confounding、comorbidity confounding，并把这三点和文章的三大贡献一一对应。

## 2. Related Works

按三个子方向展开：神经网络表示可解释性、面向机制可解释性的 SAE 工作、脑 MRI foundation model。

可解释性部分给的是“为什么需要 SAE”——其他方法做不到无标签 post-hoc 分解。SAE 部分给的是“SAE 已被证明在哪些领域成立”——LLM、ViT、CLIP、protein LM、病理 / 放射 / 血液学 FM。脑 MRI 部分给的是“为什么 SAE 在这里要重新设计”——FM 表示中已知夹杂 scanner、acquisition site、衰老等混淆。

这一节做得很干净，每个段落最后一句几乎都在回到“所以本文要做什么”。

## 3. Methods

按三阶段流水线写，对应方法贡献：

- 3.1 SAE for Brain MRI FM：先建立 notation，给出标准 SAE 的 encoder/decoder 结构和 reconstruction loss，然后把 feature mortality 这个核心问题抛出来。再用一段 Geometric prior analysis 介绍如何评估每层几何性质并选定 TopK，以及如何构造 k-NN 流形图（公式 1：高斯核加权）。

- 3.2 Manifold-Regularized SAE：先给 TopK 公式（公式 2），再给加上流形正则后的总 loss（公式 3）。论文专门强调正则项作用在 pre-activation 上、与稀疏门解耦、设 λ=0 即退化为标准 SAE。还专门用一段对比 dead neuron resampling，说明为什么不用旧方法。

- 3.3 Deconfounded Feature Annotation：先讲为什么必须做去混淆，再给偏 Spearman 相关公式（公式 4），再给类别指派规则（公式 5）以及 aging / non-specific 的回退分类。

整个方法部分公式不多，关键结构都有显式定义，叙事节奏快但不省略关键细节。

## 4. Experiments

实验组织得相当紧凑：

- 4.1 数据与设置：交代 ADNI / AIBL 队列规模、人口学、预处理、评测任务定义、Implementation 细节。这一节本身已经把后面所有图表的“为什么这么测”说清楚。
- 4.2 Cross-Layer Decomposition：先报告几何先验分析的结果（4/5 几何属性都偏向 TopK），然后展示 12 层各自的存活特征数量和临床归属率，引出 layer 9 是最优层的判断。
- 4.3 Selective Prediction：MCI→AD 转化预测主表（Tab 1），把 GeoSAE 与非影像基线、ResNet-18、Raw FM、PCA、β-VAE、ReLU SAE、TopK SAE 都列出来对比，再加上 GeoSAE-rand 作为负对照。
- 4.4 Ablation：分两块——超参 ablation（λ、E、k、k_NN）和 category ablation（去掉 AD 相关 / 共病相关 / non-specific 特征）。
- 4.5 Brain Region Localization：用 attention rollout 把 top-4 特征映射到 Harvard-Oxford atlas，配脑切片图和 chord diagram。
- 4.6 Cross-Cohort Replication：把 ADNI 训好的模型直接套到 AIBL 上，量化标注一致性与激活一致性，再做 31 个 secondary variable 的富集检验。

实验的安排顺序是：先讲层选择，再讲该层 SAE 的总体效果，再做 ablation 排除替代解释，再用解剖学定位证明可信度，最后用跨队列结果证明可复现。这个顺序对医学 ML 论文是非常合理的递进——临床上能不能复现往往比某个数据集上的 SOTA 更值得读者关心。

## 5. Conclusion

简短而克制。明确写出局限：单一 FM、单一疾病；k-NN 图二次复杂度（不过是一次性预处理）。结尾的关键句是 “the geometric structure of foundation model representations can guide the extraction of clinically transparent, mechanistically interpretable features”——把流形几何作为 SAE 监督信号这一思路抽象成一个可推广的 take-away。

## 整体节奏

这是一篇很典型的“工程动机出发 + 严肃临床数据集 + 充分消融”的医学 ML 论文。它没有引入新的 backbone，也没有训新的 FM，所有功夫都花在如何在冻结 FM 上得到可解释、可复现、可跨队列稳定的特征。读起来很扎实，部分段落能感觉到作者经历过若干次失败实验后才把流形正则放在 pre-activation 上。
