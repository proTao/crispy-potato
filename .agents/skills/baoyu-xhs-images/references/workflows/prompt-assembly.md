# Prompt Assembly Guide

Guide for assembling image generation prompts from elements, presets, and outline content.

## 重要更新：PPT风格设计原则

**生成任何 XHS 图片 prompt 前，必须先阅读 `ppt-style-guide.md`**

该文件定义了：
- 视觉层级 (L1-L5)
- PPT 标准布局
- 视觉焦点设计指南
- 可读性规则
- 检查清单

---

## Base Prompt Structure

Every XHS infographic prompt follows this structure:

```
Create a Xiaohongshu (Little Red Book) style infographic following these guidelines:

## Image Specifications

- **Type**: PPT-style Infographic
- **Orientation**: Portrait (vertical)
- **Aspect Ratio**: 3:4
- **Style**: [From preset]

## PPT Structure Requirements (MUST FOLLOW)

### L1 - Title (20% canvas)
- Main title: [CORE TOPIC]
- Largest font size, most prominent
- Position: Top center or left-aligned

### L2 - Subtitle (10% canvas)
- Supporting explanation
- 50-60% of title font size

### L3 - Visual Focus (30% canvas)
- Key data/concept/icon
- MUST be visually prominent with contrasting colors
- Position: Center or upper-center

### L4 - Key Points (30% canvas)
- 3-5 point cards
- Each point: Icon + Keyword + Brief explanation
- Clear spacing between points

### L5 - Bottom/Conclusion (10% canvas)
- Summary sentence / Key quote
- Or leave blank

## Content Requirements

1. **Each image MUST have a clear topic**
2. **Key information MUST have visual expression** (large numbers, icons for concepts)
3. **Point count MUST be 3-5** (no more, no less)
4. **NO large blocks of text** (max 15 characters per line)
5. **Visual hierarchy MUST be obvious** - viewer should understand without reading text

## Core Principles

- **Structure First**: Like a PPT slide, not abstract art
- **Focus on Key Points**: Numbers big, concepts visualized
- **Quick Scan**: Viewer should get the point within 3 seconds

---

## Style Section

Load from `presets/{style}.md` and extract key elements:

```markdown
## Style: {style_name}

**Color Palette**:
- Primary: {colors}
- Background: {colors}
- Accents: {colors}

**Visual Elements**:
{visual_elements}

**Typography**:
{typography_style}
```

---

## Layout Section

Load from `elements/canvas.md` and extract relevant layout:

```markdown
## Layout: {layout_name}

**Information Density**: {density}
**Whitespace**: {percentage}

**Structure**:
{structure_description}

**Visual Balance**:
{balance_description}
```

---

## Content Section

From outline entry:

```markdown
## Content

**Position**: {Cover/Content/Ending}
**Core Message**: {message}

### L1 - Title
[Main topic - largest, most prominent]

### L2 - Subtitle
[Supporting explanation]

### L3 - Visual Focus
[Key data/concept - MUST be visually prominent]
[Example: "40%" in large font with contrasting background]

### L4 - Key Points (3-5 points)
1. [Point 1: Icon + Keyword]
2. [Point 2: Icon + Keyword]
3. [Point 3: Icon + Keyword]

### L5 - Bottom
[Summary sentence or key quote]
```

---

## Watermark Section (if enabled)

```markdown
## Watermark

Include a subtle watermark "{content}" positioned at {position}
with approximately {opacity*100}% visibility. The watermark should
be legible but not distracting from the main content.
```

---

## Assembly Process

### Step 1: Read PPT Style Guide

CRITICAL: Before generating any prompt, read `ppt-style-guide.md` to understand:
- 5-level visual hierarchy
- Visual focus design
- Readability rules
- Checklist before generation

### Step 2: Load Preset

```python
preset = load_preset(style_name)  # e.g., "notion"
```

Extract:
- Color palette
- Visual elements
- Typography style
- Best practices (do/don't)

### Step 3: Load Layout

```python
layout = get_layout_from_canvas(layout_name)  # e.g., "dense"
```

Extract:
- Information density guidelines
- Whitespace percentage
- Structure description
- Visual balance rules

### Step 4: Format Content with PPT Structure

From outline entry, format according to PPT 5-level structure:

```
L1 Title: [Core topic - largest font]
L2 Subtitle: [Supporting text - 50-60% of title size]
L3 Visual Focus: [Key data/number - MUST be prominent, use contrasting colors]
L4 Key Points: [3-5 cards, each: Icon + Keyword + Brief text]
L5 Conclusion: [Summary sentence or key quote]
```

### Step 5: Visual Focus Checklist

Before finalizing, verify:
- [ ] Does L1 have a clear, prominent title?
- [ ] Is L3 (visual focus) prominent enough (large number/icon)?
- [ ] Are there exactly 3-5 key points in L4?
- [ ] Is there NO large block of text?
- [ ] Can viewer understand without reading text?

### Step 6: Add Watermark (if applicable)

If preferences include watermark:
- Add watermark section with content, position, opacity

### Step 7: Visual Consistency — Reference Image Chain

When generating multiple images in series:

1. **Image 1 (cover)**: Generate without `--ref` — establishes visual anchor
2. **Images 2+**: Always pass image 1 as `--ref`:
   ```bash
   npx -y bun ${SKILL_DIR}/scripts/main.ts \
     --promptfiles prompts/02-content-xxx.md \
     --ref path/to/01-cover-xxx.png \
     --image 02-content-xxx.png --ar 3:4 --quality 2k
   ```
   This ensures AI maintains same character design, illustration style, and color rendering.

### Step 8: Combine

Assemble all sections into final prompt following base structure.

---

## Example: PPT-Style Assembled Prompt

```markdown
Create a Xiaohongshu (Little Red Book) style infographic following these guidelines:

## Image Specifications

- **Type**: PPT-style Infographic
- **Orientation**: Portrait (vertical)
- **Aspect Ratio**: 3:4
- **Style**: Minimal with golden accents

## PPT Structure Requirements (MUST FOLLOW)

### L1 - Title (20% canvas)
- Main title: 数据的"非独立性"
- Largest font size, most prominent
- Position: Top center

### L2 - Subtitle (10% canvas)
- 为什么更多数据≠更多洞见？
- 50-60% of title font size

### L3 - Visual Focus (30% canvas)
- Key data: "40%" in large bold font with contrasting background
- Position: Center or upper-center
- CRITICAL: This must be visually prominent

### L4 - Key Points (30% canvas)
- 3 point cards with icons:
  1. 📊 数据偏见 - 训练数据不均衡
  2. 🔗 进化关联 - 序列间相关性
  3. ⚠️ 伪重复 - 相关性被忽视

### L5 - Bottom (10% canvas)
- "更多数据 ≠ 更多洞见"

## Content Requirements

1. Each image MUST have a clear topic
2. Key information MUST have visual expression
3. Point count MUST be 3-5
4. NO large blocks of text (max 15 chars per line)
5. Visual hierarchy MUST be obvious

## Style: Art-Science

**Color Palette**:
- Primary: Deep midnight blue (#0a1628)
- Background: Navy gradient (#0a1628 → #1a3a5c)
- Accents: Gold (#d4af37), Cyan (#00f5d4)

**Visual Elements**:
- Geometric lines and nodes
- Constellation/star field backgrounds
- Elegant gold accents
- Clean, structured compositions

**Typography**:
- Elegant serif for titles
- Clean sans-serif for body
- Numbers in contrasting accent colors

## Layout: Balanced

**Information Density**: Medium (3-5 key points)
**Whitespace**: 30-40% of canvas

**Structure**:
- Title area at top
- Visual focus in center-upper
- Point cards in middle
- Conclusion at bottom

---

## Visual Focus Checklist

- [x] L1 has clear prominent title
- [x] L3 (40%) is visually prominent
- [x] 3 key points in L4
- [x] No large text blocks
- [x] Can understand without reading text

---

Please use nano banana pro to generate the infographic based on the specifications above.
```

---

## Prompt Checklist

Before generating, verify:

- [ ] Read ppt-style-guide.md (CRITICAL)
- [ ] Style section loaded from correct preset
- [ ] Layout section matches outline specification
- [ ] Content follows PPT 5-level structure
- [ ] Visual focus is prominent (L3)
- [ ] Key points count is 3-5 (L4)
- [ ] Language matches source content
- [ ] Watermark included (if enabled)
- [ ] No conflicting instructions
- [ ] **Visual focus checklist complete**
