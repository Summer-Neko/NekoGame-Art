# NekoGame Art

NekoGame 抽卡记录的多语言角色、武器索引和横幅取景配置。Git 分支保存元数据及构建脚本。[Releases](https://github.com/Summer-Neko/NekoGame-Art/releases) 按游戏提供图像资源包，供首次离线缓存。图片均来自下列来源，不含玩家数据。

## 来源与归属

| 游戏 | 名称和编号来源 | 图片来源 | 官方网站 |
| --- | --- | --- | --- |
| 原神 | [EnkaNetwork GI](https://github.com/EnkaNetwork/API-docs/tree/master/store/gi) | [Nanoka](https://static.nanoka.cc/) | [原神](https://ys.mihoyo.com/) |
| 绝区零 | [EnkaNetwork ZZZ](https://github.com/EnkaNetwork/API-docs/tree/master/store/zzz) | [Nanoka](https://static.nanoka.cc/) | [绝区零](https://zzz.mihoyo.com/) |
| 崩坏：星穹铁道 | [StarRailRes](https://github.com/Mar-7th/StarRailRes/tree/master/index_new) | [StarRailRes](https://github.com/Mar-7th/StarRailRes) | [星穹铁道](https://sr.mihoyo.com/) |
| 鸣潮 | [WuwaMetric-Data](https://github.com/WuwaMetric/WuwaMetric-Data) | [Encore](https://encore.moe/) | [鸣潮](https://mc.kurogames.com/) |
| 白银之城 | [SilverPalaceWiki](https://github.com/mc-ctrl/SilverPalaceWiki) | [角色图鉴](https://sp.csxylic.com/characters/) | [白银之城](https://www.silverpalace.cn/) |

本项目由玩家维护，与各游戏官方无隶属关系。游戏名称、角色及美术归各自权利人所有。官方链接用于标明作品来源。索引读取上表中的社区项目，更新进度取决于上游。使用第三方数据时请遵守相应条款。

## 更新索引

使用 Node.js 22 或更高版本运行 `node sync.cjs`。生成的 `data/*.json` 中，`items` 将多语言名称映射到素材编号，`portraits` 提供独立的立绘文件编号。旧别名会保留，便于匹配历史记录。

修改 `overrides.json` 中的 `aliases` 添加同一角色的其他名称。通过 `focus` 控制每张横幅的取景。三个数字依次是水平中心百分比、垂直中心百分比、图片渲染高度（CSS 像素）。例如哥伦比娅的 `[50, 33, 540]` 会把图片高度约三分之一的位置对准横幅中心。更改后重新生成并检查差异。

## 构建离线包

使用 Node.js 22，运行 npm ci，再运行 node pack.cjs <资源目录> art-YYYY.MM.DD。构建器只按索引读取列出的公开图片。请使用独立下载、逐一核对来源的公开素材目录，禁止从玩家数据或个人工作目录打包。检查 release/ 下 ZIP 内容和授权后，按相同标签发布，再同步 data 索引。图片已编码为 WebP 或 PNG，ZIP 使用存储模式以降低解包成本。客户端校验压缩包及各图片 SHA-256 后按需提取。

索引中的 weapons 记录武器、音擎、光锥和动机的名称与图片编号。pack 记录最近一个可用包的版本、大小、摘要和文件清单。日常更新保留已有包，新资源直接从图源按需补齐。
