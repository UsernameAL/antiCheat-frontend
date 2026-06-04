# Design System Specification

## 1. Color System

采用低对比度、非纯黑的色彩体系，强调空间感而非线条分割。

| Token | Hex / Value | Application |
| --- | --- | --- |
| `--bg-primary` | `#FFFFFF` | 主画布、页面背景 |
| `--bg-secondary` | `#F7F6F3` | 分栏、二级容器、辅助背景 |
| `--bg-hover` | `rgba(55, 53, 47, 0.08)` | 列表项、按钮 hover 状态 |
| `--text-primary` | `#37352F` | 核心标题、正文 |
| `--text-secondary` | `#787774` | 辅助说明、占位符、元数据 |
| `--border-subtle` | `rgba(55, 53, 47, 0.09)` | 极细分割线、表格边框 |
| `--accent-blue` | `#2383E2` | 激活状态、主行动按钮 |
| `--accent-selection` | `rgba(35, 131, 226, 0.2)` | 文本选中、范围选择背景 |

## 2. Typography

禁用衬线体，强制使用系统原生无衬线字体以保证渲染一致性。

- Font family: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, sans-serif, "Apple Color Emoji"`
- Size XS: 12px，用于 labels、tooltips、secondary navigation
- Size S: 14px，用于 main UI text、menu items、table content
- Size M: 16px，用于 default body text
- Size L: 20px，用于 sub-headers
- Size XL: 28px，用于 H1 page titles
- Weight: 400, 500, 600
- Line height: 1.5 for content, 1.25 for UI controls

## 3. Geometry And Spacing

- Small radius: 3px，用于 buttons、inputs、tags
- Medium radius: 5px，用于 dropdowns、popovers、modals
- Spacing base: 4px
- Topbar height: 64px
- Topbar container max width: 1280px
- UI gutter: 12px
- Home max width: 1280px
- Document content starts at 900px and supports user-facing reading width presets:
  - `Narrow = 920px`
  - `Default = 1080px`
  - `Wide = 1240px`
- Icon size: 18px in text, 20px in navigation

## 4. Components And Interactive Logic

### 4.1 Component Size Tiers

组件需要按场景区分尺寸，不能全站只使用一套按钮和控件尺寸。

- Navigation / Utility controls
  - Height: 30px
  - Font size: 14px
  - Use for: top navigation, compact utility actions, small header controls

- Standard action buttons
  - Height: 36px
  - Horizontal padding: 12px
  - Font size: 14px
  - Use for: editor actions, report actions, modal footer actions, share cards

- Hero CTA buttons
  - Height: 44px
  - Horizontal padding: 16px
  - Font size: 16px
  - Weight: 600
  - Use for: homepage first-screen primary and secondary actions

规则：

- 首页 Banner 主行动按钮必须使用 Hero CTA 尺寸。
- 内容区普通操作按钮使用 Standard 尺寸。
- 顶导航和语言切换等轻量控件使用 Navigation / Utility 尺寸。
- 不同尺寸的组件只允许在对应场景中使用，避免首页主按钮和导航按钮视觉权重相同。
- 品牌 Logo 不作为普通导航项重复出现，点击 Logo 返回首页。

- Popover shadow: `0px 1px 2px rgba(15, 15, 15, 0.1), 0px 2px 4px rgba(15, 15, 15, 0.1)`
- Modal shadow: `0px 15px 30px rgba(15, 15, 15, 0.2)`
- Micro-transition: `all 200ms ease-in-out`
- Hover: background switches to `--bg-hover`
- Focus ring: `0 0 0 2px var(--accent-blue)`
- Top navigation is componentized into three zones: left brand, center navigation, right utilities
- Center navigation may be hidden, but left and right zones must keep the same alignment positions across screens
- Menus with actionable items use click-to-open only.
- Hover is reserved for tooltip and visual pre-feedback, not for actionable dropdown menus.
- Hover-open and click-open must not coexist on the same menu component.
- Topbar language switching must use the same custom menu surface and interaction model as other product menus; do not mix native select with custom dropdown menus in the same navigation bar.
- Menu triggers must use actual graphic icons, not text characters pretending to be icons such as `...`, `⌄`, or similar textual substitutes.

### 4.2 Control Surface Spacing

灰底承载多个小操作项的组合控件必须使用统一的间距模型，不能针对单个页面临时微调。

- Control surface outer padding: `2px` on all four sides
- Control surface internal gap between items: `2px`
- Control surface label side padding: `8px`
- Control segment height: `28px`
- Control segment horizontal padding: `10px`
- Square utility icon buttons: `32px × 32px`

规则：

- Segmented controls, reading width controls, and similar compact grouped utilities must share the same spacing and centering rules.
- Text and icons inside the same control family must be optically centered by layout, not by line-height hacks.
- A background-backed control group must define both outer padding and inner item spacing explicitly.
- Do not mix unmatched per-component paddings inside one grouped control surface.

## 5. Scrollbar

- Width: 10px
- Track: transparent
- Thumb: `rgba(55, 53, 47, 0.16)`
- Radius: 0px

## 6. Grid And Containers

- Surface background: white
- Home page uses a smaller centered container with a max width of 1280px
- Editor and report use top navigation rather than left sidebar navigation
- Top navigation and content are separated with subtle borders and light background only
- Home hero height should leave the next feature section visible in the first viewport on common desktop screens
- Full-width mode keeps 24px horizontal spacing
- The writing editor uses a continuous document flow rather than a paper card while editing
- The left outline occupies its own layout column and compresses the content area rather than floating above it
- When the outline is collapsed on desktop, a narrow rail remains so the outline can be reopened without shifting the topbar controls
- PDF and Word export may paginate the continuous document flow during output

## 7. Locked Interaction Rules

以下规则属于当前项目已经确认的强约束，后续设计和实现必须严格执行：

### 7.1 Top Navigation

- Top navigation always uses three zones:
  - Left: brand
  - Center: primary navigation
  - Right: utilities
- The center navigation may be hidden on some screens, but left and right zones must keep the same alignment positions.
- The logo returns users to the home page.
- Do not add a separate `Home` item into the top navigation when the logo already serves that purpose.

### 7.2 Menu Interaction

- Action menus must use click-to-open only.
- Hover is only for tooltip, pre-highlight, and lightweight visual feedback.
- Hover-open and click-open must never coexist on the same menu component.
- When a menu is open, moving the pointer from trigger to menu must not cause the menu to disappear unexpectedly.
- Action menus should close only on:
  - selecting an item
  - clicking outside
  - pressing `Esc`

### 7.3 Menu Surface Consistency

- The language switcher in the topbar must use the same custom dropdown component style as the `more` menu.
- Do not use native select / native menu UI in the same navigation bar where custom menus are already used.
- Menu trigger visuals and menu panel visuals must belong to the same component family.

### 7.4 Homepage Hero

- The first-screen CTA buttons on the homepage must use the Hero CTA size tier.
- The homepage first viewport must reveal part of the next section instead of consuming the entire screen height.

### 7.5 Writing Focus

- The editor canvas must not show a large outer focus frame while the user is writing.
- Focus emphasis should stay on compact controls and local selections, not on the entire writing surface.

### 7.6 Reading-First Editor

- The editor must feel closer to a reading surface than to a toolbar-first office form.
- The editable title sits inside the document flow and does not appear in the outline.
- Body text should keep a relaxed line height and moderate paragraph spacing.
- Non-text blocks such as tables, images, callouts, files, and dividers should have slightly larger vertical spacing than plain paragraphs, but still remain restrained.
- The reading width control must support three presets: `Narrow 920px`, `Default 1080px`, and `Wide 1240px`.

### 7.7 Contextual Tools

- The editor must not use a permanently fixed formatting toolbar.
- Formatting tools appear in a compact floating selection toolbar when text is selected.
- Block insertion tools appear from a hover-only block affordance on the current block.
- Slash command and block plus entry both exist in MVP.
- Hover may reveal the block affordance, but it must not directly open menus. Opening still requires click.
- The floating selection toolbar uses grouped layout rather than a flat row of unrelated icon buttons.
- The selection toolbar is organized into:
  - block type dropdown
  - alignment dropdown
  - inline formatting actions
  - overflow actions for lower-frequency tools
- Block type and alignment controls use list-style dropdown panels with left icons, text labels, and a trailing active-state check.

### 7.8 Outline Rules

- The outline is built only from body headings, not from body paragraphs and not from the document title.
- Supported outline levels are `H1` through `H5`.
- The outline is a tree, not a flat list.
- By default, only the first two tree depths are expanded.
- Users may manually expand deeper levels.
- The current reading position must highlight the active outline node.
- Clicking an outline node uses smooth scroll.

### 7.9 Block Model

- Paragraphs, headings, quotes, checklists, callouts, dividers, tables, images, files, and formulas are treated as block-level content.
- The left-side `+` affordance and drag handle appear only on hover for the current block.
- Blocks support drag reordering in MVP.
- Body copy should not be indented under headings by default.

### 7.10 Table Rules

- Table creation uses a custom grid picker rather than a numeric native form.
- Tables do not create a header row by default.
- Table interactions in MVP include:
  - range selection
  - row and column insertion
  - row and column deletion
  - merge and split cells
  - column and row resizing
  - drag fill / copy behavior
- Cells use a lightweight rich-text model rather than nested block editors.
- Cells may contain rich text, images, formulas, tags, links, and multiple paragraphs.
- Table cells must not contribute headings to the outline.

### 7.11 Image Rules

- Images support paste, drag-and-drop upload, and file upload.
- Image actions must be contextual, not part of a fixed toolbar.
- MVP image actions include proportional resize, alignment, replace, remove, and crop.

### 7.12 Save State Placement

- The save state should appear below the document title, not as a prominent action banner and not duplicated elsewhere.
