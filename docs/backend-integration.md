# H5 与组员后端的联调对照

2026-11-25 已核对 [Apifox 后端文档](https://soiq34aei4.apifox.cn/) 和组员提供的服务 `http://161.35.127.13:8080`。

## 已实测的行为

- 请求服务器根路径返回 HTTP `404`。访问已公布的个人资料、活动列表和个人记录接口时，未带令牌均返回 HTTP `401`，错误体包含 `code`、`msg`、`data`，其中 `code` 为数字 `401`。
- 以 `http://localhost:5173` 为来源的两项跨域预检均返回 HTTP `200`。登录预检允许 `Content-Type`，活动列表预检允许 `Authorization`。
- 2026-11-25 使用 Apifox「测试账号」页的首个普通用户成功登录。携带返回的令牌读取本人资料、活动列表、活动问卷、提交记录、报告状态和报告正文，均返回 HTTP `200`、业务码 `200`。该账号当时有 3 个活动和 2 条提交记录，本次读取的问卷包含 10 道题；后续补测新增 1 条，现为 3 条提交记录。
- 随后复测登录时，服务返回过一次业务码 `500` 和“系统繁忙，请稍后重试”。当前服务地址为 HTTP，本次使用文档提供的模拟账号。

## 接口映射

| H5 能力 | 组员后端接口 | 对接事项 |
| --- | --- | --- |
| 登录 | `POST /api/auth/login` | 请求字段为 `username`、`password`。成功响应包含 `data.token`、`tokenType` 和 `expiresIn`，本次使用 `Authorization: Bearer <token>` 访问成功。 |
| 查看本人资料 | `GET /api/app/user/profile` | 实测返回 `id`、`name`、`dept` 等字段，`name` 和 `dept` 对应页面的显示名称和分组。 |
| 修改本人资料 | `PUT /api/app/user/profile` | 文档示例响应 `data: null`。实测可以仅更新 `name`，查询接口回读成功，`dept` 保持不变；已用临时名称验证并恢复原名称。 |
| 活动列表和详情 | `GET /api/app/activities` | 实测返回 `id`、`title`、`description`、`startTime`、`endTime`、数字 `status`、`canSubmit`、`submitted`、`recordId` 和 `submitStatus`，可供详情页读取。完整状态枚举待确认。 |
| 动态问卷 | `GET /api/app/activities/{id}/questionnaire` | 实测返回 `questionnaireVersionId` 和 `questions`。题目有 `id`、`title` 与 `options`，选项文案使用 `text` 或 `label`。 |
| 提交答卷 | `POST /api/app/records/submit` | 请求为 `{ activityId, answers: [{ questionId, optionIndex }] }`。公开提交示例使用 `optionIndex: 0`，`AnswerItem` 将其列为必填整数。2026-11-25 已在专用演示活动提交 10 题、全部使用首项索引 `0`，成功创建记录 `4` 并生成报告。 |
| 查看个人提交 | `GET /api/app/records` | 实测返回 `recordId`、`activityId`、`activityTitle`、`submitTime` 和数字 `reportStatus`。 |
| 报告状态 | `GET /api/app/reports/{recordId}/status` | 实测包含数字 `status` 和 `taskStatus`。报告 `status` 的文档定义为 `0` 生成中、`1` 已完成、`2` 失败。`taskStatus` 是独立字段。 |
| 报告正文 | `GET /api/app/reports/{recordId}` | 已读取已有报告，包含 `totalScore`、`riskLevel`、`dimensionScores`、`suggestion` 和版本标识。 |

后端文档的常规响应外层是 `{ code, msg, data }`。多个接口的文档响应复用了问卷元数据样例，接入前需以实际响应核对字段，尤其是活动 ID、选项索引和答卷 ID。

## 测试账号与待验证事项

字段依据见 [报告分页查询](https://soiq34aei4.apifox.cn/540946517e0)、[提交请求示例](https://soiq34aei4.apifox.cn/540946496e0) 和 [AnswerItem 定义](https://soiq34aei4.apifox.cn/331593978d0)。

普通用户凭证见 [Apifox 测试账号](https://soiq34aei4.apifox.cn/9747208m0)。答卷提交、重复提交、资料修改以及认证、越权、资源不存在等边界已通过接口适配层验收；活动时间边界和报告生成中的真实时序仍待现网出现对应状态时验证。详细记录见[接口边界补测](boundary-acceptance.md)。

## 本地启动与验收

在 H5 项目目录用 PowerShell 启动联调模式：

```powershell
$env:VITE_API_BASE_URL = 'http://161.35.127.13:8080/api'
npm run dev:h5:api
```

使用普通测试账号登录，打开允许参与的活动，核对题目和选项，再从「记录」打开一条已有报告。演示模式使用 `npm run dev:h5`。

## 适配层验收结果

2026-11-25 使用普通测试账号执行只读冒烟测试，结果如下：

- 登录、本人资料和活动列表成功，活动数量为 3，其中存在可参与活动。
- 可参与活动的动态问卷成功映射，共 10 道题，题目和选项均符合 H5 结构。
- 个人提交记录成功映射，共 2 条；其中已完成报告成功读取并映射出标题、总分、风险标签、建议和维度分数。
- 冒烟测试未提交答卷、未修改资料，未在项目或输出中记录账号、密码、令牌和个人资料。
- 13 项自动化测试通过，Mock 和真实接口模式均已成功构建。
- 再次提交同一已提交活动返回 `409` 和 `ALREADY_SUBMITTED`，原记录 ID 保持不变，提交记录数量未增加。
- 临时修改显示名称后查询回读成功，分组字段保持原值；随后恢复原显示名称并通过页面读回。
- 2026-11-25 使用第二个普通测试账号在专用演示活动提交 10 题，创建记录 `5`；首次轮询约 2 秒时报告已为 `status=1`、`taskStatus=2`。再次提交返回 `409`，记录数保持 2 条不变；该活动回读为已提交、`recordId=5`。
- 未带令牌、无效令牌和错误密码分别返回 `401`、`401`、`400`；不存在的报告返回 `404`，跨用户读取报告返回 `403`；已关闭活动的问卷接口返回 `400`，H5 因 `canSubmit=false` 不会发起该请求。

应用内浏览器在 MXC 沙箱下恢复后，已在 390 × 844 视口完成真实账号登录、活动列表、10 道题动态问卷、提交记录和已完成报告的只读页面验收。随后通过 H5 接口适配层向「演示活动 · 心理健康自评」提交 10 题答案，成功创建记录 `4`，活动状态变为已提交，新记录和报告均可在页面读取。重复提交和资料修改也已验证，测试数据已恢复。

补充的 39 项自动化边界测试和本轮真实接口结果见[接口边界补测](boundary-acceptance.md)。
