# Height + Animal Comparison Tools 实施方案

版本 1.0｜2026-12-11  
MVP：Height + Animal｜视觉：SVG Silhouette｜目标市场：英语｜获客：SEO｜变现：AdSense

## 已确认决策
- 工具范围：Height Comparison + Animal Size Comparison。
- 视觉：人物和动物 SVG Silhouette。
- 不做：照片、3D、UGC、登录、订阅。
- 首期 JSON 数据；未来按需迁移 PostgreSQL。
- 一个通用比较引擎，按 dimension 管理不同测量口径。

## MVP 功能
- 预置人物/动物搜索与添加；自定义对象；最多 10 个对象。
- cm/m/ft/in 单位转换；内部统一公制基准单位。
- SVG 比例渲染、差值、排序、标尺、分享 URL、PNG 导出。
- Height 与 Animal 分开入口；动物按肩高、体长、翼展等 dimension 筛选。
- 首页、工具页、分类页、精选实体页、精选比较页。
- GA4、GSC、Clarity；AdSense 审核通过后启用。

## URL 规划
```text
/
 /height-comparison/
 /animal-size-comparison/
 /height-difference-calculator/
 /people/
 /people/[slug]/
 /animals/
 /animals/[slug]/
 /dinosaurs/[slug]/
 /compare/[slug]/
 /about/
 /contact/
 /privacy-policy/
 /terms/
```

## 核心模型
Category、Entity、Measurement、Source、Asset、ComparisonPreset、SEO Page。  
Measurement 必须包含 dimension、value、unit、measurement_type；可选 min/max。公开数据必须有来源、访问日期和测量定义。

## Dimension
`height`, `shoulder_height`, `body_length`, `total_length`, `wingspan`, `weight`  
不兼容维度不得混合绘图或计算差值。

## 技术栈
Next.js App Router + TypeScript、Tailwind、SVG、静态 JSON、GA4/GSC/Clarity。Server Components 输出 SEO 内容；Client Components 负责比较器交互。MVP 不需要数据库。

## 开发顺序
1. 初始化工程、类型、JSON Repository、SEO 基础。
2. Height Engine：搜索、添加、SVG、比例、单位、差值。
3. Animal Engine：dimension 选择、兼容过滤、水平/垂直布局。
4. 分享 URL 和 PNG 导出。
5. SEO 模板、canonical、sitemap、内链。
6. 数据、SVG 素材、QA、分析和上线。

## SEO 原则
- 工具页必须可操作且有说明。
- 分类页要有实体、筛选和独立介绍。
- 实体页要有来源、测量定义和独立事实。
- 比较页必须有真实数据和独立价值。
- 搜索、筛选、分享参数页通常 noindex；Sitemap 只放可索引且完整的页面。
- 不批量生成薄内容页。

## 广告原则
广告与 Add/Remove/Share/Download 控件明显区分；不放在画布内部或紧邻操作按钮。开发环境关闭广告；AdSense 审核通过并核对最新政策后启用。

## 核心验收
- 1–10 个对象正常比较。
- 维度不兼容时禁止混合。
- 单位、比例、差值通过测试。
- 分享 URL 可恢复且输入经过校验。
- PNG 导出在 Chrome/Safari 验证。
- SEO 内容 SSR；canonical/robots/sitemap 正确。
- 每条公开测量值有来源和定义；每个 SVG 有许可记录。
- 移动端可用，广告不干扰工具。

完整页面规格、数据库字段、项目目录、开发排期、测试和运营细节见同名 DOCX。
