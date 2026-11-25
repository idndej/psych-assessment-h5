# H5 用户端接口契约草案

状态：H5 稳定契约。Mock 按此实现，组员后端的路径和字段差异集中在 `src/api/backend.mjs` 适配，不散落到页面；真实后端映射见 [联调说明](backend-integration.md)。

## 通用约定

- JSON 请求和响应；除登录外带 `Authorization: Bearer <token>`。用户身份从令牌取得，不传 `userId` 决定可见范围。ID 统一使用字符串；时间为含时区的 ISO 8601 字符串。
- 成功响应：`{ "data": ... }`；错误响应：`{ "code": "ALREADY_SUBMITTED", "message": "该活动已提交", "details": { "submissionId": "sub-01" } }`。页面按 HTTP 状态及 `code` 显示固定提示，不直接渲染未知服务端错误文案。
- `401` 登录失败或会话失效，受保护请求失效后 H5 返回登录；`403` 无参与资格或越权；`404` 记录不存在；`409` 活动不可提交、版本变化或重复提交；`422` 答案校验失败。
- 答案、报告不写入浏览器持久存储和日志。真实环境使用 HTTPS；权限、状态和时间边界由服务端校验，H5 限制按钮不等同于权限校验。

## 接口与字段

| 方法和路径 | 请求 | `data` |
| --- | --- | --- |
| `POST /api/auth/login` | `{ username, password }` | `{ token }` |
| `GET /api/me` | — | `{ id, displayName, groupName }` |
| `PUT /api/me` | `{ displayName }` | 更新后的本人资料；`groupName` 只读 |
| `GET /api/my/activities` | — | `Activity[]`，仅本人可见活动 |
| `GET /api/activities/{id}` | — | `{ ...Activity, questionnaire }`；不可填写时 `questionnaire` 为 `null` |
| `POST /api/activities/{id}/submissions` | `{ questionnaireVersionId, answers: [{ questionId, optionId }] }` | `Submission`，成功 `201` |
| `GET /api/my/submissions` | — | `Submission[]`，仅本人记录 |
| `GET /api/submissions/{id}/report` | — | `{ status, report }`；非 `READY` 时 `report` 为 `null` |

- `Activity`：`{ id, title, description, startsAt, endsAt, status, canSubmit, submissionId }`。`status` 使用 `UPCOMING`（未开始）、`OPEN`（开放中）、`ENDED`（已截止）、`CLOSED`（已关闭）。草稿不对参与者可见。`canSubmit` 和 `submissionId` 由服务端按当前用户给出；未提交时 ID 为 `null`，已提交是参与记录，不是活动状态。服务端需确认开放边界，建议采用 `[startsAt, endsAt)`。
- `questionnaire`：`{ versionId, questions: [{ id, title, type: "SINGLE", options: [{ id, label }] }] }`。以数组顺序渲染，基础范围所有题目必答，每题恰选一个选项。接口不下发选项分值或计分规则，不接收前端分数。
- `Submission`：`{ id, activityId, activityTitle, submittedAt, reportStatus }`。报告状态：`PENDING`（等待或处理中）、`READY`（成功）、`FAILED`（失败）。
- `report`：`{ activityTitle, questionnaireVersionId, ruleVersionId, totalScore, resultLabel, dimensions: [{ name, score }], summary }`。报告只展示服务端返回的数据；结果页标注“教学模拟结果，不构成医学诊断”。

## 联调重点

| 场景 | HTTP / `code` | 前端行为 |
| --- | --- | --- |
| 登录凭证不正确 | `401 INVALID_CREDENTIALS` | 留在登录页并提示 |
| 会话失效 | `401 UNAUTHORIZED` | 清理会话并回到登录 |
| 名单外、访问他人记录 | `403 FORBIDDEN` | 禁止访问，不展示数据 |
| 已关闭或窗口外 | `409 ACTIVITY_UNAVAILABLE` | 提示无法提交，刷新活动详情可见最新状态 |
| 问卷版本不匹配 | `409 QUESTIONNAIRE_CHANGED` | 提示返回详情重新进入，避免把旧答案提交到新版本 |
| 并发或重复提交 | `409 ALREADY_SUBMITTED` | 保留已有的本人 `details.submissionId`，直接打开对应报告状态页 |
| 漏题或非法选项 | `422 INVALID_ANSWERS` | 提示核对答案；客户端校验不替代服务端校验 |

真实接口已接入并通过只读联调冒烟测试，也在专用演示活动完成一次真实答卷提交并生成报告。已验证重复提交返回 `409`、资料修改成功并恢复原资料；仍待验证活动时间边界和完整报告状态变化。H5 的按钮限制不替代后端权限校验。
