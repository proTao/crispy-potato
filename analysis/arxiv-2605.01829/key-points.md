# 关键要点

## 1. 问题定位：把 SAE 用到脑部 MRI foundation model 上

近两年 SAE 在 LLM 可解释性研究里被广泛使用：通过过完备稀疏字典分解模型激活，让每个字典元素对应一个单义概念。这种思路逐步迁移到 vision transformer、protein language model、病理 / 放射 / 血液学 foundation model 上。

但脑部 MRI foundation model 引入了两个之前不严重的新问题：

- 深层 transformer feature mortality 极端严重，标准 SAE 在脑 MRI 模型上 dead feature 占比 >98%。
- 阿尔茨海默病（AD）研究里，年龄是疾病、共病、脑结构变化共同的强混淆因素，没有去混淆，几乎每个特征都会被错误标注为 “AD 相关”。

作者认为这两点决定了 SAE 在脑 MRI 上不能直接复用。

## 2. GeoSAE 的核心：用 foundation model 自己的几何结构当先验

GeoSAE 是一个三阶段流水线：

1. 几何先验分析：评估每层表示的几何性质（角度 vs 径向类结构、维度同质性、稀疏度均匀性、负激活占比等），用来挑 SAE 的激活函数。BrainIAC 的 12 层全部呈现角度主导结构（η²=0.002）和明显负激活，4/5 项几何指标都偏向 TopK，所以全部用 TopK。

2. 流形正则的 SAE 训练：在所有 N 个表示上用 Gaussian kernel 加权 k-NN 图作为流形先验，再在 SAE 的 pre-activation 层加一个 graph Laplacian 形式的平滑项。

3. 去混淆特征标注：对每个存活特征，计算去掉年龄影响的偏 Spearman 相关，FDR 校正后取最强显著相关变量作为该特征的临床类别。

## 3. 关键技术点：流形正则放在 pre-activation 上

整个方法最关键的一步在第二阶段。SAE 的稀疏门（TopK）会把大量 pre-activation 直接置零，因此被门掉的字典元素拿不到梯度，这就是 feature collapse 的直接原因。

GeoSAE 的做法是：流形平滑项作用在 pre-activation 上，不作用在稀疏后的 code 上。所有字典元素的 pre-activation 都参与该项的反向传播，因此每个字典元素都能拿到梯度，无论它是否被 TopK 选中。

这有两个直接好处。第一，它和具体稀疏门无关，可以叠加在 ReLU、JumpReLU、TopK、SpaDE 等任何一种激活函数上。第二，把 λ 调成 0 就立刻退化为标准 SAE，相当于天然提供了一组干净的对照实验。

## 4. 与 dead neuron resampling 的对比

之前 SAE 应对 feature mortality 的常见做法是 dead neuron resampling，定期把死特征重新初始化。论文给出两个反对意见：

- resampling 在和流形正则联用时会引入训练不稳定，因为重新采样的特征落在流形外。
- resampling 倾向于让重生的特征收敛到主要信号，而不是发现新的语义维度，最终特征多样性反而下降。

流形正则给所有字典元素提供持续梯度流，避免上述两点。代价是 k-NN 图构造一次性 O(N² d)，但这是一次性预处理，论文报告 13K 张图片不到 1 分钟。

## 5. 去年龄混淆的标注流程

医学场景里的临床变量 c（疾病、共病、APOE4 等）和年龄 a 之间几乎全部相关；特征 j 也通常和年龄相关。直接看 corr(z_j, c) 会把年龄成分和真实疾病成分混在一起。

论文用偏 Spearman 相关公式 ρ(jc · a)，把特征和变量都先扣掉与年龄相关的成分，再算它们之间的相关性。多重比较用 FDR 校正控制误报。如果一个特征对所有非年龄变量都没有显著偏相关，但对原始年龄相关显著，就被标为 “aging”；既不显著也不年龄相关的标为 “non-specific”。

去混淆做不做差别巨大。论文消融写得很直白：不做去混淆时，0 个特征会被分进 AD 相关类别，因为对每一个特征都有 |ρ_age| > |ρ_diagnosis|。

## 6. 实验设置

- Foundation model：BrainIAC，12 层 ViT，隐维度 768，预训练于 8 万多张脑 MRI。
- 数据：ADNI 13,218 张 T1 MRI（1,974 名受试者，34.6% CN / 53.1% MCI / 12.4% AD），AIBL 1,266 张作为外部验证。
- SAE 配置：每层独立训练，扩展系数 E=2、TopK k=16，字典维度 1,536。流形正则 λ=0.1，k-NN 邻居数 15。
- 优化：100 epoch，Adam，lr=1e-3，batch 256，subject-level 90/10 划分。explained variance >99%。
- 评测：3 项任务——secondary variable 富集检验、MCI→AD 转化预测、跨队列复现。

## 7. 主要结果

跨层分析：

- 早层存活特征多（layer 2 有 447 个），但临床归属率低，大量 non-specific。
- 深层存活特征收敛（layer 10 有 147 个），临床归属率上升。
- AD 转化 AUC 在 layer 9 达到峰值 0.731±0.011，layer 10–12 因为 scanner 相关特征占比上升而下降。

Layer 9 SAE：

- 161 个存活特征 vs 标准 SAE 的 23 个，约 7 倍。
- 字典内特征冗余下降，平均 |r| 从 0.156 降到 0.009，约 17 倍下降。
- 按激活频率取的 top-16：5 个 AD 相关、6 个性别相关、5 个 APOE4 / 遗传相关，0 个 non-specific，100% 标注覆盖。

转化预测（5-fold subject-level CV，926 名 MCI，343 转化 / 583 稳定）：

- 非影像基线（年龄+性别+APOE4）AUC 0.643。
- Raw FM 768 维 0.687。
- 3D ResNet-18 0.729。
- PCA 16 维 0.734，β-VAE 16 维 0.740，标准 TopK SAE 16 维 0.737。
- GeoSAE 16 维 0.746，是表中最高，并且只用了原 FM 维度的 ~2%。
- GeoSAE-rand（从存活特征里随机抽 16 个）只能到 0.574，说明增益主要来自“按激活频率挑顶层特征”而非“随便取 16 维”。

## 8. 跨队列复现

将 ADNI 训好的 layer-9 GeoSAE 直接用于 AIBL，不重训：

- 特征级 age-partial diagnosis correlation 跨队列 r=0.89。
- top-16 特征激活幅度跨队列 r=0.97（标准 SAE 是 0.74，差 32%）。
- 16 个特征在 AIBL 中 100% 复现。

这是论文里最有说服力的一组数字。在医学 ML 里，跨数据集稳定性比单数据集 SOTA 重要得多，r=0.97 直接说明这些特征更像生物信号、更不像数据集 artifact。

## 9. 解剖学定位

通过 attention rollout 把 top-4 转化预测特征映射到 Harvard-Oxford atlas：

- F1、F2 偏向内侧颞叶（海马、海马旁回），对应 Braak 早期阶段。
- F3 偏向皮下结构（丘脑、苍白球、侧脑室扩大），对应全脑萎缩、脑室扩大。
- F4 偏向颞顶网络（上顶小叶、杏仁核、梭状回），对应 Braak 后期向联合皮层扩散。

这种分布和 AD 病理学的 Braak staging 高度吻合，提示模型不是在记忆 ADNI 标签，而是确实学到了和病理进程对应的脑结构变化。

## 10. 富集检验里的副产品

对 31 个 secondary variable 做富集分析，最显著的关联是 AD 治疗药物：memantine 和 26 个特征相关、donepezil 和 17 个相关。这一点临床上有解释：胆碱酯酶抑制剂治疗会改变脑结构。换句话说，FM 隐式编码了“治疗状态”信号，研究者要小心不要把它当成纯粹的疾病信号。

scanner 厂商关联在 layer 10–12 上达到 11–29 个特征，再次证明深层有 acquisition artifact，进一步支持 layer 9 是临床最优层。

## 11. 局限

- 只在一个 FM（BrainIAC）和一个临床领域（AD）上验证，是否能扩展到其他模型和疾病还需要后续工作。
- k-NN 图构造是 O(N² d)，对超大队列需要近似算法。
- 类别归属是“最强偏相关单赢”，对于一个特征同时关联多个类别（医学常见）的情形目前是一刀切。
- 标注有效性的部分论证仍然依赖人工对标。
