# 舞萌 DX API 文档

---

在本查分器中，同一首曲目的**标准、DX 谱面的曲目 ID 一致**，不存在大于 10000 的曲目 ID（如有，请在请求前对 10000 取余处理）。宴会场曲目为例外，不分标准、DX 谱面，曲目 ID 大于 100000。

## API 类型

- [开发者 API](#开发者-api)
- [个人 API](#个人-api)
- [公共 API](#公共-api)

## 开发者 API

### POST `/api/v0/maimai/player`

创建或修改玩家信息。

#### 权限

- `allow_third_party_write_data`

#### 请求体

[Player](#player)

#### 请求示例

```json
{
  "name": "Ｌｘｎｓ",
  "rating": 11307,
  "friend_code": 123456789000000,
  "trophy": {
    "id": 300022
  },
  "course_rank": 0,
  "class_rank": 0,
  "star": 82,
  "icon": {
    "id": 200201
  },
  "name_plate": {
    "id": 200201
  },
  "frame": {
    "id": 300101
  }
}
```

### GET `/api/v0/maimai/player/{friend_code}`

获取玩家信息。

#### 权限

- `allow_third_party_fetch_player`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

[Player](#player)

### GET `/api/v0/maimai/player/qq/{qq}`

通过 QQ 号获取玩家信息。

#### 权限

- `allow_third_party_fetch_player`

#### URL 参数

| 参数名 | 类型  | 说明                   |
| ------ | ----- | ---------------------- |
| `qq`   | `int` | 查分器用户绑定的 QQ 号 |

#### 响应体

[Player](#player)

### GET `/api/v0/maimai/player/{friend_code}/best`

获取玩家缓存谱面的最佳成绩。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 查询参数

| 参数名        | 类型                        | 说明                                                              |
| ------------- | --------------------------- | ----------------------------------------------------------------- |
| `song_id`     | `int`                       | 二选一必填，曲目 ID，与 `song_name` 同时传入时以 `song_name` 为准 |
| `song_name`   | `string`                    | 二选一必填，曲名                                                  |
| `level_index` | [`LevelIndex`](#levelindex) | 必填，难度                                                        |
| `song_type`   | [`SongType`](#songtype)     | 必填，谱面类型                                                    |

#### 响应体

[Score](#score)

### GET `/api/v0/maimai/player/{friend_code}/bests`

获取玩家缓存的 Best 50；指定曲目时，获取玩家缓存单曲所有谱面的成绩。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 查询参数

| 参数名      | 类型                    | 说明                                                          |
| ----------- | ----------------------- | ------------------------------------------------------------- |
| `song_id`   | `int`                   | 值可空，曲目 ID，与 `song_name` 同时传入时以 `song_name` 为准 |
| `song_name` | `string`                | 值可空，曲名                                                  |
| `song_type` | [`SongType`](#songtype) | 指定曲目时必填，谱面类型                                      |

::: info 提示
`song_id` 与 `song_name` 均未传入时，返回 Best 50；传入其中之一时，返回该曲目在指定谱面类型下所有难度的成绩。
:::

#### 响应体

未指定曲目时：

| 字段名                | 类型                | 说明                         |
| --------------------- | ------------------- | ---------------------------- |
| `standard_total`      | `int`               | 旧版本谱面 Best 35 总分      |
| `dx_total`            | `int`               | 现版本谱面 Best 15 总分      |
| `standard`            | [`Score[]`](#score) | 旧版本谱面 Best 35 列表      |
| `dx`                  | [`Score[]`](#score) | 现版本谱面 Best 15 列表      |
| `standard_selections` | [`Score[]`](#score) | 旧版本谱面 Selection 10 列表 |
| `dx_selections`       | [`Score[]`](#score) | 现版本谱面 Selection 10 列表 |

指定曲目时：[Score[]](#score)

### GET `/api/v0/maimai/player/{friend_code}/bests/ap`

获取玩家缓存的 All Perfect 50。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

同 [Best 50](#get-apiv0maimaiplayerfriend_codebests)。

### POST `/api/v0/maimai/player/{friend_code}/scores`

上传玩家成绩。

#### 权限

- `allow_third_party_write_data`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 请求体

JSON 格式的玩家成绩：

| 字段名   | 类型                | 说明     |
| -------- | ------------------- | -------- |
| `scores` | [`Score[]`](#score) | 玩家成绩 |

#### 请求示例

```json
{
  "scores": [
    {
      "id": 834,
      "type": "standard",
      "level_index": 4,
      "achievements": 101,
      "fc": "app",
      "fs": null,
      "dx_score": 0
    }
  ]
}
```

#### 响应体

[ScoreChanges[]](#scorechanges)，仅包含本次上传后发生变化的成绩；没有变化时为空数组。

::: info 提示
`scores` 中曲目或难度不存在的成绩会被直接跳过，不会返回错误。
:::

### GET `/api/v0/maimai/player/{friend_code}/recents`

获取玩家缓存的 Recent 50（仅增量爬取可用），按照 `play_time` 排序。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

[Score[]](#score)

### GET `/api/v0/maimai/player/{friend_code}/scores`

获取玩家缓存的所有最佳成绩（简化后）。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

[SimpleScore[]](#simplescore)

### GET `/api/v0/maimai/player/{friend_code}/heatmap`

获取玩家成绩上传热力图。

#### 权限

- `allow_third_party_fetch_history`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

日期与成绩数量的映射，键为日期（格式为 `YYYY-MM-DD`），值为该日期上传的成绩数量。

### GET `/api/v0/maimai/player/{friend_code}/trend`

获取玩家 DX Rating 趋势。

#### 权限

- `allow_third_party_fetch_history`

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

::: info 提示
指定 `version` 参数时，将会返回指定版本范围内的 DX Rating 趋势。
:::

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 响应体

[RatingTrend[]](#ratingtrend)

### GET `/api/v0/maimai/player/{friend_code}/score/history`

获取玩家成绩上传历史记录，按照 `upload_time` 倒序排列。返回结果包含没有 `play_time` 的成绩更新。

#### 权限

- `allow_third_party_fetch_history`
- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名        | 类型  | 说明   |
| ------------- | ----- | ------ |
| `friend_code` | `int` | 好友码 |

#### 查询参数

| 参数名        | 类型                        | 说明                                                              |
| ------------- | --------------------------- | ----------------------------------------------------------------- |
| `song_id`     | `int`                       | 二选一必填，曲目 ID，与 `song_name` 同时传入时以 `song_name` 为准 |
| `song_name`   | `string`                    | 二选一必填，曲名                                                  |
| `song_type`   | [`SongType`](#songtype)     | 必填，谱面类型                                                    |
| `level_index` | [`LevelIndex`](#levelindex) | 必填，难度                                                        |

#### 响应体

[Score[]](#score)

### GET `/api/v0/maimai/player/{friend_code}/{collection_type}/{collection_id}`

获取玩家收藏品进度。

#### 权限

- `allow_third_party_fetch_scores`

#### URL 参数

| 参数名            | 类型     | 说明                                                  |
| ----------------- | -------- | ----------------------------------------------------- |
| `friend_code`     | `int`    | 好友码                                                |
| `collection_type` | `string` | 收藏品类型，值为 `trophy`、`icon`、`plate` 或 `frame` |
| `collection_id`   | `int`    | 收藏品 ID                                             |

#### 响应体

[Collection](#collection)

### POST `/api/v0/maimai/player/{friend_code}/html`

通过 NET 的 HTML 源代码上传玩家数据。

#### 权限

- `allow_third_party_write_data`

#### 请求体

文本格式的 HTML 源代码。

#### 响应体

上传最近游玩记录、最佳成绩页面时，返回 [ScoreChanges[]](#scorechanges)，仅包含本次上传后发生变化的成绩；上传玩家信息、收藏品页面时不返回数据。

::: info 提示
目前仅支持以下页面的 HTML 源代码：

- 玩家信息：`friend/userFriendCode/`
- 收藏品：
  - 头像：`collection/`
  - 姓名框：`collection/nameplate/`
  - 背景：`collection/frame/`
- 最近游玩记录：`record/`
- 最佳成绩：
  - BASIC ~ Re:MASTER：`record/musicSort/search/?search=V&sort=1&playCheck=on&diff={level_index}`
    > 请保持筛选条件不变，否则可能导致曲目解析不准确。
  - 宴会场：`record/musicGenre/search/?genre=99&diff=10`

:::

::: warning 注意
不支持流式传输，上传的 HTML 源代码应当完整。
:::

## 个人 API

仅列举部分 API 接口，完整接口请参考前端调用。

### GET `/api/v0/user/maimai/player`

获取玩家信息。

#### 响应体

[Player](#player)

### GET `/api/v0/user/maimai/player/scores`

获取玩家所有成绩。

#### 响应体

[Score[]](#score)

### POST `/api/v0/user/maimai/player/scores`

上传玩家成绩。

#### 请求体

JSON 格式的玩家成绩：

| 字段名   | 类型                | 说明     |
| -------- | ------------------- | -------- |
| `scores` | [`Score[]`](#score) | 玩家成绩 |

## 公共 API

### GET `/api/v0/maimai/song/list`

获取曲目列表。

#### 查询参数

| 参数名    | 类型   | 说明                                                                                                  |
| --------- | ------ | ----------------------------------------------------------------------------------------------------- |
| `version` | `int`  | 值可空，游戏版本，默认值为 `25500`；不能与 `all=true` 同时传入                                        |
| `notes`   | `bool` | 值可空，是否包含谱面物量，默认值为 `false`                                                            |
| `all`     | `bool` | 值可空，是否返回包含历史删除曲与未上线曲目的全量曲目列表，默认值为 `false`；不能与 `version` 同时传入 |

#### 响应体

| 字段名     | 类型                  | 说明         |
| ---------- | --------------------- | ------------ |
| `songs`    | [Song[]](#song)       | 曲目列表     |
| `genres`   | [Genre[]](#genre)     | 乐曲分类列表 |
| `versions` | [Version[]](#version) | 曲目版本列表 |

### GET `/api/v0/maimai/song/{song_id}`

获取曲目信息。

#### 查询参数

| 参数名    | 类型   | 说明                                                                                                  |
| --------- | ------ | ----------------------------------------------------------------------------------------------------- |
| `version` | `int`  | 值可空，游戏版本，默认值为 `25500`；不能与 `all=true` 同时传入                                        |
| `all`     | `bool` | 值可空，是否从包含历史删除曲与未上线曲目的全量曲目中查询，默认值为 `false`；不能与 `version` 同时传入 |

#### URL 参数

| 参数名    | 类型  | 说明    |
| --------- | ----- | ------- |
| `song_id` | `int` | 曲目 ID |

#### 响应体

[Song](#song)

### GET `/api/v0/maimai/course/list`

获取段位列表。

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

#### 响应体

| 字段名    | 类型                | 说明     |
| --------- | ------------------- | -------- |
| `courses` | [Course[]](#course) | 段位列表 |

### GET `/api/v0/maimai/course/{course_id}`

获取段位信息。

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

#### URL 参数

| 参数名      | 类型  | 说明    |
| ----------- | ----- | ------- |
| `course_id` | `int` | 段位 ID |

#### 响应体

[Course](#course)

### GET `/api/v0/maimai/alias/list`

获取曲目别名列表。

#### 响应体

| 字段名    | 类型              | 说明         |
| --------- | ----------------- | ------------ |
| `aliases` | [Alias[]](#alias) | 曲目别名列表 |

### GET `/api/v0/maimai/{collection_type}/list`

获取收藏品列表。

#### 查询参数

| 参数名     | 类型   | 说明                                                                           |
| ---------- | ------ | ------------------------------------------------------------------------------ |
| `version`  | `int`  | 值可空，游戏版本，默认值为 `25500`                                             |
| `required` | `bool` | 值可空，是否包含曲目需求，默认值为 `true`；为 `false` 时不返回需求中的曲目列表 |

#### URL 参数

| 参数名            | 类型     | 说明                                                  |
| ----------------- | -------- | ----------------------------------------------------- |
| `collection_type` | `string` | 收藏品类型，值为 `trophy`、`icon`、`plate` 或 `frame` |

#### 响应体

| 字段名     | 类型                        | 说明                               |
| ---------- | --------------------------- | ---------------------------------- |
| `trophies` | [Collection[]](#collection) | 仅收藏品类型为 `trophy`，称号列表  |
| `icons`    | [Collection[]](#collection) | 仅收藏品类型为 `icon`，头像列表    |
| `plates`   | [Collection[]](#collection) | 仅收藏品类型为 `plate`，姓名框列表 |
| `frames`   | [Collection[]](#collection) | 仅收藏品类型为 `frame`，背景列表   |

### GET `/api/v0/maimai/{collection_type}/{collection_id}`

获取收藏品信息。

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

#### URL 参数

| 参数名            | 类型     | 说明                                                  |
| ----------------- | -------- | ----------------------------------------------------- |
| `collection_type` | `string` | 收藏品类型，值为 `trophy`、`icon`、`plate` 或 `frame` |
| `collection_id`   | `int`    | 收藏品 ID                                             |

#### 响应体

[Collection](#collection)

### GET `/api/v0/maimai/collection-genre/list`

获取收藏品分类列表。

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

#### 响应体

| 字段名             | 类型                                  | 说明           |
| ------------------ | ------------------------------------- | -------------- |
| `collectionGenres` | [CollectionGenre[]](#collectiongenre) | 收藏品分类列表 |

### GET `/api/v0/maimai/collection-genre/{collection_genre_id}`

获取收藏品分类信息。

#### 查询参数

| 参数名    | 类型  | 说明                               |
| --------- | ----- | ---------------------------------- |
| `version` | `int` | 值可空，游戏版本，默认值为 `25500` |

#### URL 参数

| 参数名                | 类型  | 说明          |
| --------------------- | ----- | ------------- |
| `collection_genre_id` | `int` | 收藏品分类 ID |

#### 响应体

[CollectionGenre](#collectiongenre)

## 游戏资源

基础 URL：`https://assets2.lxns.net/maimai`

路径：

- 头像：`/icon/{icon_id}.png`
- 姓名框：`/plate/{plate_id}.png`
- 背景：`/frame/{frame_id}.png`
- 曲绘：`/jacket/{song_id}.png`
- 音频：`/music/{song_id}.mp3`

::: warning 注意
游戏资源的访问频率有限制，请勿频繁请求。
:::

## 结构体

### Player

玩家

| 字段名        | 类型                       | 说明                                                                             |
| ------------- | -------------------------- | -------------------------------------------------------------------------------- |
| `name`        | `string`                   | 游戏内名称                                                                       |
| `rating`      | `int`                      | 玩家 DX Rating                                                                   |
| `friend_code` | `int`                      | 好友码                                                                           |
| `course_rank` | `int`                      | 段位 ID                                                                          |
| `class_rank`  | `int`                      | 阶级 ID                                                                          |
| `star`        | `int`                      | 搭档觉醒数                                                                       |
| `trophy`      | [`Trophy`](#collection)    | 仅上传时可空，称号                                                               |
| `icon`        | [`Icon`](#collection)      | 值可空，头像                                                                     |
| `name_plate`  | [`NamePlate`](#collection) | 值可空，姓名框                                                                   |
| `frame`       | [`Frame`](#collection)     | 值可空，背景                                                                     |
| `upload_time` | `string`                   | 仅[获取玩家信息](#get-apiv0maimaiplayerfriend_code)返回，玩家被同步时的 UTC 时间 |

::: info 提示
若玩家设置的是随机分类的收藏品（头像、姓名框、背景），则开发者每次请求玩家信息时，收藏品都会在随机范围内随机变化。
:::

::: info 提示
`trophy`、`icon`、`name_plate`、`frame` 仅返回 `id`、`name`、`genre` 字段，其中 `trophy` 额外返回 `color` 字段；不包含 [Collection](#collection) 中的 `description`、`required` 字段。
:::

### Score

游玩成绩

| 字段名             | 类型                        | 说明                                                                                                                                            |
| ------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`               | `int`                       | 曲目 ID                                                                                                                                         |
| `song_name`        | `string`                    | 仅获取 `Score` 时返回，曲名                                                                                                                     |
| `level`            | `string`                    | 仅获取 `Score` 时返回，难度标级，如 `14+`                                                                                                       |
| `level_index`      | [`LevelIndex`](#levelindex) | 难度                                                                                                                                            |
| `achievements`     | `float`                     | 达成率                                                                                                                                          |
| `fc`               | [`FCType`](#fctype)         | 值可空，FULL COMBO 类型                                                                                                                         |
| `fs`               | [`FSType`](#fstype)         | 值可空，FULL SYNC 类型                                                                                                                          |
| `dx_score`         | `int`                       | DX 分数                                                                                                                                         |
| `dx_star`          | `int`                       | DX 星级，最大值为 5                                                                                                                             |
| `dx_rating`        | `float`                     | 仅获取 `Score` 时返回，DX Rating，计算时需要向下取整                                                                                            |
| `rate`             | [`RateType`](#ratetype)     | 仅获取 `Score` 时返回，评级类型                                                                                                                 |
| `type`             | [`SongType`](#songtype)     | 谱面类型                                                                                                                                        |
| `play_time`        | `string`                    | 值可空，游玩的 UTC 时间，精确到分钟；上传时忽略，仅通过 HTML 上传写入                                                                           |
| `upload_time`      | `string`                    | 仅获取 `Score` 时返回，成绩被同步时的 UTC 时间                                                                                                  |
| `last_played_time` | `string`                    | 仅[获取成绩列表](#get-apiv0maimaiplayerfriend_codescores)、[获取最佳成绩](#get-apiv0maimaiplayerfriend_codebest)时返回，谱面最后游玩的 UTC 时间 |

### SimpleScore

游玩成绩（简化）

| 字段名        | 类型                        | 说明                    |
| ------------- | --------------------------- | ----------------------- |
| `id`          | `int`                       | 曲目 ID                 |
| `song_name`   | `string`                    | 曲名                    |
| `level`       | `string`                    | 难度标级，如 `14+`      |
| `level_index` | [`LevelIndex`](#levelindex) | 难度                    |
| `fc`          | [`FCType`](#fctype)         | 值可空，FULL COMBO 类型 |
| `fs`          | [`FSType`](#fstype)         | 值可空，FULL SYNC 类型  |
| `rate`        | [`RateType`](#ratetype)     | 评级类型                |
| `type`        | [`SongType`](#songtype)     | 谱面类型                |

### ScoreChanges

成绩变化

| 字段名         | 类型                                      | 说明                |
| -------------- | ----------------------------------------- | ------------------- |
| `id`           | `int`                                     | 曲目 ID             |
| `song_name`    | `string`                                  | 曲名                |
| `level`        | `string`                                  | 难度标级，如 `14+`  |
| `level_index`  | [`LevelIndex`](#levelindex)               | 难度                |
| `type`         | [`SongType`](#songtype)                   | 谱面类型            |
| `achievements` | [`ScoreChangeDetail`](#scorechangedetail) | 达成率变化          |
| `fc`           | [`ScoreChangeDetail`](#scorechangedetail) | FULL COMBO 类型变化 |
| `fs`           | [`ScoreChangeDetail`](#scorechangedetail) | FULL SYNC 类型变化  |
| `dx_score`     | [`ScoreChangeDetail`](#scorechangedetail) | DX 分数变化         |
| `dx_rating`    | [`ScoreChangeDetail`](#scorechangedetail) | DX Rating 变化      |

### ScoreChangeDetail

字段变化

| 字段名 | 类型  | 说明                                                 |
| ------ | ----- | ---------------------------------------------------- |
| `new`  | `any` | 值可空，更新后的值；仅该字段有变化或为新增成绩时返回 |
| `old`  | `any` | 值可空，更新前的值；新增成绩时不返回                 |

### RatingTrend

DX Rating 趋势

| 字段名           | 类型     | 说明                   |
| ---------------- | -------- | ---------------------- |
| `total`          | `int`    | 总 DX Rating           |
| `standard_total` | `int`    | 旧版本谱面总 DX Rating |
| `dx_total`       | `int`    | 现版本谱面总 DX Rating |
| `date`           | `string` | 日期                   |

### Song

曲目

| 字段名         | 类型                                    | 说明                                           |
| -------------- | --------------------------------------- | ---------------------------------------------- |
| `id`           | `int`                                   | 曲目 ID                                        |
| `title`        | `string`                                | 曲名                                           |
| `artist`       | `string`                                | 艺术家                                         |
| `genre`        | `string`                                | 曲目分类                                       |
| `bpm`          | `int`                                   | 曲目 BPM                                       |
| `map`          | `string`                                | 值可空，曲目所属区域                           |
| `version`      | `int`                                   | 曲目首次出现版本                               |
| `release_date` | `string`                                | 值可空，曲目最早配信日期（`YYYY-MM-DD`）       |
| `rights`       | `string`                                | 值可空，曲目版权信息                           |
| `locked`       | `bool`                                  | 值可空，是否所有谱面均需解锁，默认值为 `false` |
| `disabled`     | `bool`                                  | 值可空，是否被禁用，默认值为 `false`           |
| `difficulties` | [`SongDifficulties`](#songdifficulties) | 谱面难度                                       |

::: info 提示
`disabled` 为 `true` 时，该曲目不会出现在 Best 50 中。

`release_date` 为各谱面中最早的配信日期；任一谱面日期未知时不返回。配信时间按 UTC+8 当日 07:00 计算，未配信的曲目或谱面不参与 Best 50、All Perfect 50 和理论值计算。日期缺失时不限制计算。

资源接口仍会返回未配信的曲目、谱面和收藏品。
:::

### SongDifficulties

谱面难度

| 字段名     | 类型                                            | 说明                         |
| ---------- | ----------------------------------------------- | ---------------------------- |
| `standard` | [`SongDifficulty[]`](#songdifficulty)           | 曲目标准谱面难度列表         |
| `dx`       | [`SongDifficulty[]`](#songdifficulty)           | 曲目 DX 谱面难度列表         |
| `utage`    | [`SongDifficultyUtage[]`](#songdifficultyutage) | 可选，宴会场曲目谱面难度列表 |

::: info 提示
仅宴会场曲目（曲目 ID 大于 100000）拥有 `utage` 字段。
:::

### SongDifficulty

谱面难度

| 字段名          | 类型                        | 说明                                   |
| --------------- | --------------------------- | -------------------------------------- |
| `type`          | [`SongType`](#songtype)     | 谱面类型                               |
| `difficulty`    | [`LevelIndex`](#levelindex) | 难度                                   |
| `level`         | `string`                    | 难度标级                               |
| `level_value`   | `float`                     | 谱面定数                               |
| `note_designer` | `string`                    | 谱师                                   |
| `version`       | `int`                       | 谱面首次出现版本                       |
| `release_date`  | `string`                    | 值可空，谱面配信日期（`YYYY-MM-DD`）   |
| `locked`        | `bool`                      | 值可空，是否需要解锁，默认值为 `false` |
| `lock_type`     | [`LockType`](#locktype)     | 谱面锁定类型，未锁定时省略             |
| `notes`         | [`Notes`](#notes)           | 值可空，谱面物量                       |

::: info 提示
标准谱面与 DX 谱面的 `release_date`、`locked` 和 `lock_type` 独立判断。`locked` 表示谱面需要解锁，玩家个人的解锁进度不影响该字段。
:::

### SongDifficultyUtage

宴会场曲目谱面难度

| 字段名        | 类型                                             | 说明              |
| ------------- | ------------------------------------------------ | ----------------- |
| `kanji`       | `string`                                         | 谱面属性          |
| `description` | `string`                                         | 谱面描述          |
| `is_buddy`    | `bool`                                           | 是否为 BUDDY 谱面 |
| `notes`       | [`Notes`](#notes) 或 [`BuddyNotes`](#buddynotes) | 值可空，谱面物量  |

::: info 提示
`is_buddy` 为 `true` 时，`notes` 为 [`BuddyNotes`](#buddynotes)。
:::

::: info 提示
其他参数与 [`SongDifficulty`](#songdifficulty) 相同。
:::

### Notes

谱面物量

| 字段名  | 类型  | 说明       |
| ------- | ----- | ---------- |
| `total` | `int` | 总物量     |
| `tap`   | `int` | TAP 物量   |
| `hold`  | `int` | HOLD 物量  |
| `slide` | `int` | SLIDE 物量 |
| `touch` | `int` | TOUCH 物量 |
| `break` | `int` | BREAK 物量 |

### BuddyNotes

仅宴会场曲目，BUDDY 谱面物量

| 字段名  | 类型              | 说明        |
| ------- | ----------------- | ----------- |
| `left`  | [`Notes`](#notes) | 1P 谱面物量 |
| `right` | [`Notes`](#notes) | 2P 谱面物量 |

### Course

段位

| 字段名         | 类型                                      | 说明                                   |
| -------------- | ----------------------------------------- | -------------------------------------- |
| `id`           | `int`                                     | 段位 ID                                |
| `name`         | `string`                                  | 段位名称                               |
| `category`     | `string`                                  | 段位分类                               |
| `course_rank`  | `int`                                     | 值可空，段位图标 ID                    |
| `life`         | `int`                                     | 初始血量                               |
| `recover`      | `int`                                     | 每曲结束时的回血量                     |
| `damage`       | [`CourseDamage`](#coursedamage)           | 各判定的扣血量，负值表示回血           |
| `songs`        | [`CourseSong[]`](#coursesong)             | 值可空，按曲序排列的固定曲目           |
| `level_ranges` | [`CourseLevelRange[]`](#courselevelrange) | 值可空，随机段位的四首曲目共用一个范围 |

### CourseDamage

段位判定扣血量

| 字段名    | 类型  | 说明    |
| --------- | ----- | ------- |
| `perfect` | `int` | PERFECT |
| `great`   | `int` | GREAT   |
| `good`    | `int` | GOOD    |
| `miss`    | `int` | MISS    |

### CourseSong

段位曲目

| 字段名       | 类型                        | 说明     |
| ------------ | --------------------------- | -------- |
| `id`         | `int`                       | 曲目 ID  |
| `title`      | `string`                    | 曲名     |
| `type`       | [`SongType`](#songtype)     | 谱面类型 |
| `difficulty` | [`LevelIndex`](#levelindex) | 难度     |

### CourseLevelRange

随机选曲定数范围

| 字段名         | 类型                          | 说明                   |
| -------------- | ----------------------------- | ---------------------- |
| `min_level`    | `float`                       | 定数下限（含）         |
| `max_level`    | `float`                       | 定数上限（含）         |
| `difficulties` | [`LevelIndex[]`](#levelindex) | 值可空，可选的谱面难度 |

### Genre

乐曲分类

| 字段名  | 类型     | 说明             |
| ------- | -------- | ---------------- |
| `id`    | `int`    | 内部 ID          |
| `title` | `string` | 分类标题         |
| `genre` | `string` | 分类标题（日文） |

### Version

曲目版本

| 字段名    | 类型     | 说明        |
| --------- | -------- | ----------- |
| `id`      | `int`    | 内部 ID     |
| `title`   | `string` | 版本标题    |
| `version` | `int`    | 主要版本 ID |

### Alias

曲目别名

| 字段名    | 类型       | 说明         |
| --------- | ---------- | ------------ |
| `song_id` | `int`      | 曲目 ID      |
| `aliases` | `string[]` | 曲目所有别名 |

### Collection

收藏品

| 字段名         | 类型                                          | 说明                                   |
| -------------- | --------------------------------------------- | -------------------------------------- |
| `id`           | `int`                                         | 收藏品 ID                              |
| `name`         | `string`                                      | 收藏品名称                             |
| `color`        | [`TrophyColor`](#trophycolor)                 | 值可空，仅玩家称号，称号颜色           |
| `description`  | `string`                                      | 值可空，收藏品说明                     |
| `genre`        | `string`                                      | 值可空，除玩家称号，收藏品分类（日文） |
| `release_date` | `string`                                      | 值可空，收藏品配信日期（`YYYY-MM-DD`） |
| `required`     | [`CollectionRequired[]`](#collectionrequired) | 值可空，收藏品要求                     |

### CollectionRequired

收藏品要求

| 字段名         | 类型                                                  | 说明                                            |
| -------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `difficulties` | [`LevelIndex[]`](#levelindex)                         | 值可空，要求的谱面难度，长度为 0 时代表任意难度 |
| `rate`         | [`RateType`](#ratetype)                               | 值可空，要求的评级类型                          |
| `fc`           | [`FCType`](#fctype)                                   | 值可空，要求的 FULL COMBO 类型                  |
| `fs`           | [`FSType`](#fstype)                                   | 值可空，要求的 FULL SYNC 类型                   |
| `songs`        | [`CollectionRequiredSong[]`](#collectionrequiredsong) | 值可空，要求的曲目列表                          |
| `completed`    | `bool`                                                | 值可空，要求是否全部完成                        |

### CollectionRequiredSong

收藏品要求曲目

| 字段名                   | 类型                          | 说明                       |
| ------------------------ | ----------------------------- | -------------------------- |
| `id`                     | `int`                         | 曲目 ID                    |
| `title`                  | `string`                      | 曲名                       |
| `type`                   | [`SongType`](#songtype)       | 谱面类型                   |
| `completed`              | `bool`                        | 值可空，要求的曲目是否完成 |
| `completed_difficulties` | [`LevelIndex[]`](#levelindex) | 值可空，已完成的难度       |

### CollectionGenre

收藏品分类

| 字段名  | 类型     | 说明             |
| ------- | -------- | ---------------- |
| `id`    | `int`    | 收藏品分类 ID    |
| `title` | `string` | 分类标题         |
| `genre` | `string` | 分类标题（日文） |

## 枚举类型

### LevelIndex

难度

| 值  | 类型  | 说明      |
| --- | ----- | --------- |
| `0` | `int` | BASIC     |
| `1` | `int` | ADVANCED  |
| `2` | `int` | EXPERT    |
| `3` | `int` | MASTER    |
| `4` | `int` | Re:MASTER |

::: info 提示
当曲目为宴会场曲目时，该字段默认为 `0`。
:::

### LockType

谱面锁定类型

| 值  | 类型  | 说明                               |
| --- | ----- | ---------------------------------- |
| `0` | `int` | 未锁定（Unlock），省略该字段       |
| `1` | `int` | 普通锁曲（Lock）                   |
| `2` | `int` | 完美挑战曲（Challenge）            |
| `3` | `int` | 传导曲（Transmission）             |
| `4` | `int` | KALEID×SCOPE 解锁曲（KaleidScope） |
| `5` | `int` | 新式传导曲（NextGenTrans）         |

### FCType

FULL COMBO 类型

| 值    | 类型     | 说明 |
| ----- | -------- | ---- |
| `app` | `string` | AP+  |
| `ap`  | `string` | AP   |
| `fcp` | `string` | FC+  |
| `fc`  | `string` | FC   |

### FSType

FULL SYNC 类型

| 值     | 类型     | 说明      |
| ------ | -------- | --------- |
| `fsdp` | `string` | FDX+      |
| `fsd`  | `string` | FDX       |
| `fsp`  | `string` | FS+       |
| `fs`   | `string` | FS        |
| `sync` | `string` | SYNC PLAY |

### RateType

评级类型

| 值     | 类型     | 说明 |
| ------ | -------- | ---- |
| `sssp` | `string` | SSS+ |
| `sss`  | `string` | SSS  |
| `ssp`  | `string` | SS+  |
| `ss`   | `string` | SS   |
| `sp`   | `string` | S+   |
| `s`    | `string` | S    |
| `aaa`  | `string` | AAA  |
| `aa`   | `string` | AA   |
| `a`    | `string` | A    |
| `bbb`  | `string` | BBB  |
| `bb`   | `string` | BB   |
| `b`    | `string` | B    |
| `c`    | `string` | C    |
| `d`    | `string` | D    |

### SongType

谱面类型

| 值         | 类型     | 说明       |
| ---------- | -------- | ---------- |
| `standard` | `string` | 标准谱面   |
| `dx`       | `string` | DX 谱面    |
| `utage`    | `string` | 宴会场谱面 |

::: info 提示
仅宴会场曲目（曲目 ID 大于 100000）为 `utage` 类型。
:::

### TrophyColor

| 值        | 类型     | 说明 |
| --------- | -------- | ---- |
| `Normal`  | `string` | 普通 |
| `Bronze`  | `string` | 铜   |
| `Silver`  | `string` | 银   |
| `Gold`    | `string` | 金   |
| `Rainbow` | `string` | 虹   |
