# baoyu-tag-manager

用于管理文章标签的技能，支持标签索引和快速查找。

## 功能

### 1. 添加标签 (add)
为文章添加一个或多个标签。

```bash
# 添加单个标签
/baoyu-tag-manager add --article "文章标题" --tag "AI"

# 添加多个标签
/baoyu-tag-manager add --article "文章标题" --tag "AI,机器学习"
```

### 2. 移除标签 (remove)
从文章中移除指定标签。

```bash
/baoyu-tag-manager remove --article "文章标题" --tag "AI"
```

### 3. 列出所有标签 (list)
显示所有已使用的标签及其文章数量。

```bash
/baoyu-tag-manager list
```

### 4. 按标签查找 (find)
通过标签查找所有相关文章。

```bash
# 查找包含某个标签的文章
/baoyu-tag-manager find --tag "AI"

# 查找包含多个标签之一（并集）
/baoyu-tag-manager find --tag "AI,机器学习" --mode "or"

# 查找包含所有标签（交集）
/baoyu-tag-manager find --tag "AI,重要" --mode "and"
```

### 5. 智能推荐标签 (suggest)
基于文章内容 AI 推荐合适的标签。

```bash
# 基于分析结果推荐标签
/baoyu-tag-manager suggest --article "文章标题"

# 推荐并自动添加
/baoyu-tag-manager suggest --article "文章标题" --auto-add
```

### 6. 查看文章标签 (view)
查看指定文章的所有标签。

```bash
/baoyu-tag-manager view --article "文章标题"
```

### 7. 清理未使用标签 (clean)
移除索引中没有文章引用的空标签。

```bash
/baoyu-tag-manager clean
```

## 数据存储

标签索引存储在 `.data/tags.yaml` 文件中：

```yaml
tags:
  AI:
    - article-1
    - article-2
  机器学习:
    - article-1
  技术:
    - article-2
    - article-3

articles:
  article-1:
    tags:
      - AI
      - 机器学习
    path: "analysis/article-1/"
  article-2:
    tags:
      - AI
      - 技术
    path: "analysis/article-2/"
```

## 使用示例

### 示例 1: 为分析的文章添加标签

分析完一篇文章后，推荐并添加标签：

```
/baoyu-tag-manager suggest --article "GPT-4 发布"
/baoyu-tag-manager add --article "GPT-4 发布" --tag "AI,大模型,OpenAI"
```

### 示例 2: 查找特定主题的所有内容

想查看所有 AI 相关文章：

```
/baoyu-tag-manager find --tag "AI"
```

### 示例 3: 跨标签查找

想找所有"重要"或者"热门"的文章：

```
/baoyu-tag-manager find --tag "重要,热门" --mode "or"
```

## 标签命名规范

- 使用中文标签为主
- 多个词用逗号分隔：如 "AI, 大模型"
- 常用标签建议：
  - 主题类：AI、机器学习、区块链、产品、设计
  - 类型类：教程、资讯、观点、科普
  - 状态类：重要、热门、已发布

## 注意事项

- 标签会自动从文章 frontmatter 的 `tags` 字段读取
- 添加标签时会自动更新文章的分析文件夹中的 metadata
- 建议在分析完文章后立即使用 `suggest` 功能推荐标签
