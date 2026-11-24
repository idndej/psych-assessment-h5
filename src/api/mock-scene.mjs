const day = 86_400_000

export function createScene(now) {
  const date = (offset) => new Date(now + offset * day).toISOString()
  const activities = [
    ['open', '校园学习体验自评', '以模拟问卷体验活动参与、答卷提交和报告生成流程。', -1, 3, 'OPEN'],
    ['upcoming', '学期适应体验', '该模拟活动尚未开始，开放后方可填写。', 3, 6, 'UPCOMING'],
    ['ended', '入学体验回访', '答题时间已结束，可在记录中查看已提交的报告。', -16, -10, 'ENDED'],
    ['closed', '自评功能回顾', '该模拟活动已由组织方关闭。', -9, -4, 'CLOSED'],
    ['closed-with-record', '学习习惯回访', '活动已关闭，既有提交仍可查询。', -9, -4, 'CLOSED'],
    ['outside-list', '仅限指定小组的活动', '不属于当前模拟账号的参与范围。', -1, 2, 'OPEN'],
    ['archived', '作息体验自评', '已结束的模拟活动，用于演示报告成功状态。', -22, -17, 'ENDED'],
  ].map(([id, title, description, start, end, status]) => ({
    id, title, description, startsAt: date(start), endsAt: date(end), status,
  }))
  const questionnaire = {
    versionId: 'demo-questionnaire-v1',
    questions: [
      ['weekly-plan', '过去一周，我有为学习安排可执行的小计划。'],
      ['study-break', '日程较满时，我给自己留出短暂的休息时间。'],
      ['study-support', '有学习上的疑问时，我知道可以向谁寻求帮助。'],
    ].map(([id, title]) => ({
      id, title, type: 'SINGLE',
      options: ['很少', '有时', '经常'].map((label, index) => ({ id: `${id}-${index}`, label })),
    })),
  }
  const submissions = [
    ['seed-ready', 'archived', 'READY', -18],
    ['seed-failed', 'closed-with-record', 'FAILED', -6],
    ['seed-pending', 'ended', 'PENDING', -12],
  ].map(([id, activityId, reportStatus, offset]) => ({
    id, activityId, activityTitle: activities.find((activity) => activity.id === activityId).title,
    submittedAt: date(offset), reportStatus,
  }))
  return { activities, questionnaire, submissions }
}
