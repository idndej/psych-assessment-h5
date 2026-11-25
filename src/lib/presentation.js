export const activityLabels = { UPCOMING: '未开始', OPEN: '开放中', ENDED: '已截止', CLOSED: '已关闭' }
export const reportLabels = { PENDING: '生成中', READY: '可查看', FAILED: '生成失败' }

const errors = {
  INVALID_CREDENTIALS: '账号或密码不正确。',
  UNAUTHORIZED: '登录已失效，请重新登录。',
  FORBIDDEN: '你没有权限查看或操作此内容。',
  NOT_FOUND: '未找到这条记录。',
  ACTIVITY_UNAVAILABLE: '活动当前不可提交。请返回详情查看最新状态。',
  QUESTIONNAIRE_CHANGED: '问卷版本已变化，请返回详情重新进入。',
  ALREADY_SUBMITTED: '本活动已有提交记录，请前往「记录」查看。',
  INVALID_ANSWERS: '答卷校验未通过，请检查每道题的选项。',
  INVALID_PROFILE: '请输入 1–30 个字符的显示名称。',
  NETWORK_ERROR: '暂时无法连接，请检查网络后重试。',
  INVALID_RESPONSE: '服务响应格式异常，请稍后重试。',
}

export function errorText(error) {
  if (Object.prototype.hasOwnProperty.call(errors, error?.code)) return errors[error.code]
  if (error?.status === 403) return errors.FORBIDDEN
  if (error?.status === 404) return errors.NOT_FOUND
  return '操作未完成，请稍后重试。'
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  timeZone: 'Asia/Shanghai', hourCycle: 'h23',
})

export function formatDate(value) {
  const time = Date.parse(value)
  return Number.isFinite(time) ? dateFormat.format(time) : '—'
}

export function openPage(page, id, replace = false) {
  const url = `/pages/${page}/index?id=${encodeURIComponent(id)}`
  if (replace) uni.redirectTo({ url })
  else uni.navigateTo({ url })
}
