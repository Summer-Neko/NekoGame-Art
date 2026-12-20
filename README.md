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

修改 `overrides.json` 中的 `aliases` 添加同一角色的其他名称。通过 `focus` 控制每张横幅的取景。三个数字依次是水平中心百分比、垂直中心百分比、图片渲染高度（CSS 像素）。例如哥伦比娅的 `[50, 33, 540]` 会把图片高度约三分之一的位置对准横幅中心。星铁、绝区零、白银之城的角色立绘取景以 p_ 加角色编号保存，原编号仍用于头像回退。三者分别使用 character_preview、IconRole 和 TransparentIllustration，离线包里通过 portrait-v3 区分立绘与旧图。更改后重新生成并检查差异。

白银之城动机的列表图标取自图鉴的 IconPath，横幅取自 [SilverPalaceWiki 动机数据](https://github.com/mc-ctrl/SilverPalaceWiki/blob/HEAD/WikiOutput/motives.json) 中的 ArtworkPath 大图。两者分别使用 `w_编号` 和 `p_w_编号` 保存取景参数，共用同一个动机编号。

## 构建离线包

使用 Node.js 22，运行 npm ci，再运行 node pack.cjs <资源目录> art-YYYY.MM.DD。构建器只按索引读取列出的公开图片。请使用独立下载、逐一核对来源的公开素材目录，禁止从玩家数据或个人工作目录打包。检查 release/ 下 ZIP 内容和授权后，按相同标签发布，再同步 data 索引。图片已编码为 WebP 或 PNG，ZIP 使用存储模式以降低解包成本。客户端校验压缩包及各图片 SHA-256 后按需提取。

索引中的 weapons 记录武器、音擎、光锥和动机的名称与图片编号。pack 记录最近一个可用包的版本、大小、摘要和文件清单。labels 按素材编号指定简体中文显示名。多语言别名共用一份图片。

## 自动发布

GitHub Actions 每天 UTC 04:17 检查五款游戏。仅名称或取景变更时只提交索引。素材清单改变时，复用上次发布包中校验通过的图片，从固定来源下载新增图片，为受影响的游戏生成完整 ZIP。先发布 Release 再更新 main 上的索引。每款游戏的最新包由各自的 pack.tag 指向，可能属于不同的 Release，旧版资源包请保留。

某款游戏打包失败时保留上一版包，其他游戏正常更新。失败会标在 Actions 运行记录中，下一次执行会重试。上游修改了原图却沿用相同编号时，可在 Actions 手动运行并勾选 rebuild。仓库需启用 Actions 且允许工作流写入内容。光锥的单独高清立绘由应用按需缓存。
