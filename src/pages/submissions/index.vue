<script setup>
import { api } from '../../api/index.js'
import { formatDate, openPage, reportLabels } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: submissions, busy, error, reload } = usePageData(api.submissions)
</script>

<template>
  <view class="shell stack">
    <view class="hero stack">
      <text class="heading">我的提交记录</text>
      <text class="muted">查看已提交的问卷和对应的报告状态。</text>
    </view>
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="reload()">
      <view v-if="!submissions?.length" class="panel muted">暂时没有提交记录。</view>
      <view v-for="record in submissions" :key="record.id" class="panel stack">
        <view class="row">
          <text class="title">{{ record.activityTitle }}</text>
          <text class="badge" :class="{ good: record.reportStatus === 'READY', warning: record.reportStatus === 'FAILED' }">{{ reportLabels[record.reportStatus] ?? '状态未知' }}</text>
        </view>
        <text class="muted">提交于 {{ formatDate(record.submittedAt) }}</text>
        <button class="btn btn-secondary" @click="openPage('report', record.id)">查看报告：{{ record.activityTitle }}</button>
      </view>
    </LoadState>
  </view>
</template>
