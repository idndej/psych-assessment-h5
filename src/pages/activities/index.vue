<script setup>
import { api } from '../../api/index.js'
import { activityLabels, formatDate, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: activities, busy, error, reload } = usePageData(api.activities)
</script>

<template>
  <view class="shell stack">
    <view class="hero stack">
      <text class="heading">我的评估活动</text>
      <text class="muted">查看可参与的活动，以及各活动的开放时间。</text>
    </view>
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="reload()">
      <view v-if="!activities?.length" class="panel muted">暂时没有活动。</view>
      <view v-for="activity in activities" :key="activity.id" class="panel stack">
        <view class="row">
          <text class="title">{{ activity.title }}</text>
          <text class="badge" :class="{ good: activity.canSubmit }">{{ activityLabels[activity.status] ?? '状态未知' }}</text>
        </view>
        <text class="muted">截止：{{ formatDate(activity.endsAt) }}{{ activity.submissionId ? ' · 已提交' : '' }}</text>
        <button class="btn btn-secondary" @click="openPage('activity', activity.id)">查看活动：{{ activity.title }}</button>
      </view>
    </LoadState>
  </view>
</template>
