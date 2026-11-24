<script setup>
import { ref, watch } from 'vue'
import { onHide, onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { api } from '../../api/index.js'
import { usePageData } from '../../lib/use-page-data.js'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const id = ref('')
const visible = ref(false)
let checksLeft = 0
let timer
onLoad((query) => { id.value = query.id ?? '' })
const { data: response, busy, error, reload } = usePageData(() => api.report(id.value))

function stopChecks() {
  visible.value = false
  clearTimeout(timer)
}

onHide(stopChecks)
onUnload(stopChecks)
onShow(() => {
  checksLeft = 6
  visible.value = true
})

watch([response, busy, error, visible], () => {
  clearTimeout(timer)
  if (visible.value && !busy.value && !error.value && response.value?.status === 'PENDING' && checksLeft > 0) {
    timer = setTimeout(() => {
      checksLeft -= 1
      reload({ background: true })
    }, 3000)
  }
})

function refresh() {
  checksLeft = 6
  reload()
}
</script>

<template>
  <view class="shell stack">
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="refresh">
      <view v-if="response?.status === 'PENDING'" class="panel stack" role="status">
        <text class="title">报告生成中</text>
        <text class="muted">答卷已提交。此页会短时间自动刷新，也可以稍后从「记录」回来查看。</text>
        <button class="btn btn-secondary" @click="refresh">刷新报告状态</button>
      </view>
      <view v-else-if="response?.status === 'FAILED'" class="panel stack">
        <text class="title">报告暂未生成</text>
        <text class="muted">答卷已经提交，无需重新填写。可以稍后刷新或联系活动组织方。</text>
        <button class="btn btn-secondary" @click="refresh">刷新报告状态</button>
      </view>
      <template v-else-if="response?.status === 'READY' && response.report">
        <view class="hero stack">
          <text class="hero-kicker">个人报告</text>
          <text class="heading">{{ response.report.activityTitle }}</text>
          <text class="muted">教学模拟结果，不构成医学诊断。</text>
        </view>
        <view class="panel stack">
          <view class="row"><text class="title">总分：{{ response.report.totalScore }}</text><text class="badge good">{{ response.report.resultLabel }}</text></view>
          <view v-for="dimension in response.report.dimensions" :key="dimension.name" class="row">
            <text>{{ dimension.name }}</text><text>{{ dimension.score }} 分</text>
          </view>
          <text class="muted">{{ response.report.summary }}</text>
          <text class="muted">问卷版本：{{ response.report.questionnaireVersionId }}</text>
          <text class="muted">规则版本：{{ response.report.ruleVersionId }}</text>
        </view>
      </template>
      <view v-else class="panel muted">报告状态暂不可用，请稍后再试。</view>
    </LoadState>
  </view>
</template>
