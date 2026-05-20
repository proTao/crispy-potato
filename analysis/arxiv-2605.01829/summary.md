---
title: "GeoSAE: Geometric Prior-Guided Layer-Wise Sparse Autoencoder Annotation of Brain MRI Foundation Models"
arxiv_id: "2605.01829"
source_url: "https://arxiv.org/pdf/2605.01829"
venue: "CVPR 2026 (submission)"
tags:
  - sparse-autoencoder
  - interpretability
  - medical-imaging
  - foundation-model
  - alzheimer
  - manifold-learning
---

# 简要总结

这篇论文把机制可解释性领域的 sparse autoencoder（SAE）方法搬到了脑部 MRI foundation model 上，用来回答一个具体的临床问题：一个在 8 万多张脑部 MRI 上自监督预训练的 ViT，到底在内部表示里编码了什么样的临床信息？这些内部特征能否变成可解释、可复现、可用于早期阿尔茨海默病（AD）诊断的 biomarker？

作者指出，把 SAE 直接套到脑部 MRI foundation model 有两个特定难题。第一，深层 transformer 的表示越来越结构化，标准 SAE 在深层会出现严重的 feature collapse，超过 98% 的字典元素永远不被激活，成为 dead feature。第二，AD 研究中年龄是几乎所有临床变量的混淆因素，朴素地拿激活值和疾病做相关分析，会把“正常衰老”当作“神经退行”。

为此他们提出 GeoSAE：先用 foundation model 自己的几何结构挑激活函数、构造 k-NN 流形图；再在 SAE pre-activation 层加一个流形平滑正则项，让所有字典元素都拿得到梯度，从而避免特征大面积死亡；最后对每个存活特征用偏 Spearman 相关 + FDR 校正做去年龄混淆的临床类别归属。

在 ADNI 13,218 张和 AIBL 1,266 张 T1 MRI 上的结果是：在 layer 9 上 GeoSAE 产出 161 个存活特征（标准 SAE 只有 23 个，约 7 倍提升），其中按激活频率排序的前 16 个特征 100% 拿到了临床标签。这 16 个维度（占原始 768 维的约 2%）在 MCI 转化 AD 的预测上 AUC 达到 0.746，超过原始 768 维 CLS 表示（0.687）和监督训练的 3D ResNet-18（0.729），并且不需要重训就能在 AIBL 上复现，跨队列激活一致性 r=0.97。注意力回溯显示这些特征落在海马、海马旁回、丘脑、上顶小叶等脑区，和 Braak 病理分期一致。

论文的意义不只是一个新的 SAE 变体，它把 SAE 在医学影像 foundation model 上落地遇到的两个真问题（深层 feature collapse、医学场景中无所不在的混淆）拆开来分别给了解法，并展示几何先验本身就可以作为 SAE 训练的监督信号。
