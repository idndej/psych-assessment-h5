<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api } from '../../api/index.js'
import { activityLabels, formatDate, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const id = ref('')
onLoad((query) => { id.value = query.id ?? '' })
const { data: activity, busy, error, reload } = usePageData(() => api.activity(id.value))
</script>

<template>
  <view class="shell stack">
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="reload()">
      <view v-if="activity" class="panel stack">
        <view class="row">
          <text class="title">{{ activity.title }}</text>
          <text class="badge" :class="{ good: activity.canSubmit }">{{ activityLabels[activity.status] ?? '状态未知' }}</text>
        </view>
        <text class="muted">{{ activity.description }}</text>
        <text class="muted">开放：{{ formatDate(activity.startsAt) }}</text>
        <text class="muted">截止：{{ formatDate(activity.endsAt) }}（北京时间）</text>
        <button v-if="activity.submissionId" class="btn btn-secondary" @click="openPage('report', activity.submissionId)">查看已提交的报告</button>
        <button v-else-if="activity.canSubmit" class="btn btn-primary" @click="openPage('survey', activity.id)">开始填写</button>
        <text v-else class="muted">活动当前不可填写。</text>
      </view>
    </LoadState>
  </view>
</template>
