<a href="https://jjjzzh.github.io/probability-study/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/cover-dark.png">
    <img src="docs/assets/cover.png" width="100%" alt="概率自习室 · 概率论与数理统计 · 16 个专题，115 道原题，199 道速练">
  </picture>
</a>

<p align="center">
  <a href="https://jjjzzh.github.io/probability-study/"><img src="docs/assets/start.png" width="134" alt="在线刷题"></a>&nbsp;<a href="https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study.apk"><img src="docs/assets/apk.png" width="134" alt="下载安卓 APK"></a>
  <a href="https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study.html"><img src="docs/assets/html.png" width="134" alt="下载离线 HTML"></a>&nbsp;<a href="https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study-Complete.zip"><img src="docs/assets/full.png" width="134" alt="下载软件、题库和源码完整包"></a>
</p>

<p align="center">
  <a href="题库/概率论与数理统计-2026春/README.md">按页查题</a> ·
  <a href="题库/概率论与数理统计-2026春/全册详解.md">全册详解</a> ·
  <a href="题库/概率论与数理统计-2026春/知识点索引.md">知识索引</a> ·
  <a href="概率自习室/使用说明.md">帮助</a>
</p>

用 **小问速练** 检查关键步骤，选完就能看到理由。换到 **原题自测**，在草稿纸上从头推一遍，卡住时再展开下一步。两种练习分别记录进度。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/study-dark.png">
  <img src="docs/assets/study.png" width="100%" alt="实际界面。左侧是带思路提示的速练题，中间是配有几何图的分步解析，右侧是深色模式下的分布计算器。">
</picture>

## 先做一道题

> 甲、乙都在早上 9 点到 10 点之间到达，两个时刻相互独立且均匀分布。先到的人只等 20 分钟。两人相遇的概率是多少？

<details>
<summary><strong>提示</strong>　怎样画出两人的到达时间？</summary>

把 9 点当成零点，两人的到达时间分别记为 $X$ 和 $Y$，单位为分钟。每一对到达时间都对应边长为 60 的正方形中的一个点。用两条直线画出他们刚好相差 20 分钟的位置。你觉得哪块面积更好算？

</details>

<details>
<summary><strong>展开图解</strong>　从没能相遇的情况算起</summary>

<p align="center">
  <img src="题库/概率论与数理统计-2026春/图/02-05.png" width="360" alt="正方形内沿对角线的绿色区域代表能相遇，两角的橙色三角形代表不能相遇">
</p>

1. 相遇要求两人到达的时间差不超过 20 分钟，即 $|X-Y|\le 20$。图中间的绿色带状区域正好满足这个条件。
2. 如果甲先到，乙比甲晚到超过 20 分钟，就会落在直线 $y=x+20$ 上方。这个三角形的两条直角边都是 $60-20=40$。交换甲乙的位置，就得到另一个全等的三角形。
3. 正方形里的点均匀分布，没能相遇的概率等于两个三角形的总面积除以正方形面积，即 $2\times(40\times40/2)/60^2=4/9$。
4. 因此两人能相遇的概率是 $1-4/9=\mathbf{5/9}$。

<details>
<summary>再想一步　如果多等 10 分钟呢？</summary>

等待时间变为 $20+10=30$ 分钟。每个三角形的直角边缩短到 $60-30=30$，相遇概率增至 $1-2\times(30\times30/2)/60^2=3/4$。等待越久，图中绿色区域越大，这和直觉一致。

</details>

</details>

[看原题](https://jjjzzh.github.io/probability-study/?read=02-05) · [练联合密度](https://jjjzzh.github.io/probability-study/?read=07-01) · [60 组对照题](https://jjjzzh.github.io/probability-study/?tool=pairs)

## 按专题练习

点击专题直接进入题库。搜索 `P11` 可定位到习题册第 11 页，搜索 `第11组` 可进入方差专题。

| 专题 01–08 | 专题 09–16 |
| :-- | :-- |
| [01 随机事件与概率](https://jjjzzh.github.io/probability-study/?topic=1)<br><sub>原题 3 · 速练 11</sub> | [09 二维随机变量函数的分布](https://jjjzzh.github.io/probability-study/?topic=9)<br><sub>原题 6 · 速练 8</sub> |
| [02 古典概型与条件概率](https://jjjzzh.github.io/probability-study/?topic=2)<br><sub>原题 7 · 速练 12</sub> | [10 数学期望](https://jjjzzh.github.io/probability-study/?topic=10)<br><sub>原题 9 · 速练 13</sub> |
| [03 独立性与贝叶斯公式](https://jjjzzh.github.io/probability-study/?topic=3)<br><sub>原题 10 · 速练 19</sub> | [11 方差](https://jjjzzh.github.io/probability-study/?topic=11)<br><sub>原题 10 · 速练 10</sub> |
| [04 离散型随机变量](https://jjjzzh.github.io/probability-study/?topic=4)<br><sub>原题 8 · 速练 16</sub> | [12 协方差与相关系数](https://jjjzzh.github.io/probability-study/?topic=12)<br><sub>原题 7 · 速练 12</sub> |
| [05 分布函数与连续型变量](https://jjjzzh.github.io/probability-study/?topic=5)<br><sub>原题 10 · 速练 18</sub> | [13 大数定律与中心极限定理](https://jjjzzh.github.io/probability-study/?topic=13)<br><sub>原题 6 · 速练 10</sub> |
| [06 随机变量函数的分布](https://jjjzzh.github.io/probability-study/?topic=6)<br><sub>原题 4 · 速练 6</sub> | [14 数理统计基本概念](https://jjjzzh.github.io/probability-study/?topic=14)<br><sub>原题 7 · 速练 15</sub> |
| [07 联合分布与边缘分布](https://jjjzzh.github.io/probability-study/?topic=7)<br><sub>原题 6 · 速练 10</sub> | [15 参数估计](https://jjjzzh.github.io/probability-study/?topic=15)<br><sub>原题 10 · 速练 18</sub> |
| [08 条件分布与独立性](https://jjjzzh.github.io/probability-study/?topic=8)<br><sub>原题 6 · 速练 15</sub> | [16 假设检验](https://jjjzzh.github.io/probability-study/?topic=16)<br><sub>原题 6 · 速练 6</sub> |

## 考前复习

- **做一组限时题**　从首页进入「模拟测验」，自选专题、题量和时长。交卷后，点答题卡上的题号查看作答和解析。
- **重练错题**　答错或自评需复习的题自动进错题本。连续通过两次后移出，还可按到期日做间隔复习。
- **查概率和分位数**　[分布计算器](https://jjjzzh.github.io/probability-study/?tool=calc) 支持正态、t、卡方、二项与泊松分布。先读[解题方法与查表](https://jjjzzh.github.io/probability-study/?tool=guide)，再把书中例题代入核对。

<details>
<summary>手机扫码，直接进入在线自习室</summary>

<p align="center">
  <a href="https://jjjzzh.github.io/probability-study/"><img src="docs/assets/scan.png" width="172" alt="在线自习室二维码"></a>
</p>

</details>

<details>
<summary>查看电脑端界面和快捷键</summary>

![电脑端首页和专题进度](docs/assets/desktop.png)

用 `Ctrl + K` 搜题，`A–D` 选答案，`← →` 切题。练习中按 `H` 展开提示，`B` 收藏，`F` 标记。

</details>

## 下载与进度迁移

| 使用场景 | 入口 |
| :-- | :-- |
| 在线练习 | [打开自习室](https://jjjzzh.github.io/probability-study/) |
| 离线练习 | 下载 [单文件 HTML](https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study.html)，用浏览器打开 |
| 安卓安装 | 下载 [APK](https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study.apk)，需要 Android 8.0 及以上和可用的系统 WebView |
| 题库资料 | [Markdown 与 SQLite](https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study-Markdown.zip) · [自主练习](题库/概率论与数理统计-2026春/自主练习.md) · [答案速查](题库/概率论与数理统计-2026春/答案速查.md) |
| 完整下载 | [完整压缩包](https://github.com/Jjjzzh/probability-study/releases/latest/download/Probability-Study-Complete.zip) · [发布记录与校验值](https://github.com/Jjjzzh/probability-study/releases/latest) |

**进度保存在本机。** 在线版、离线 HTML 和安卓应用各自保存记录。换设备、换文件路径或卸载前，先在「设置与备份」导出 JSON。导入会替换目标设备上的记录，请先备份。

---

题目依据汕头大学数学系公共数学教研组《概率论与数理统计习题册》2026 春版整理，沿用书页和星号，部分记号与措辞已统一。分步解析、配图和改编速练用于辅助复习。本项目为独立学习工具。

[使用说明](概率自习室/使用说明.md) · [构建与题库维护](概率自习室/源码/构建说明.md) · [反馈题目问题](https://github.com/Jjjzzh/probability-study/issues/new?template=question.yml)
