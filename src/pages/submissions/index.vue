<script setup>
import { computed, ref } from 'vue'
import { api } from '../../api/index.js'
import { formatDate, openPage, reportLabels } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: submissions, busy, error, reload } = usePageData(api.submissions)
const activeStatus = ref('ALL')

const counts = computed(() => {
  const list = submissions.value ?? []
  return {
    total: list.length,
    ready: list.filter((item) => item.reportStatus === 'READY').length,
    pending: list.filter((item) => item.reportStatus === 'PENDING').length,
    failed: list.filter((item) => item.reportStatus === 'FAILED').length,
  }
})

const statusTabs = computed(() => [
  { key: 'ALL', label: `全部 (${counts.value.total})` },
  { key: 'READY', label: `可查看 (${counts.value.ready})` },
  { key: 'PENDING', label: `生成中 (${counts.value.pending})` },
  { key: 'FAILED', label: `生成失败 (${counts.value.failed})` },
])

const filteredSubmissions = computed(() => {
  const list = submissions.value ?? []
  if (activeStatus.value === 'ALL') return list
  return list.filter((item) => item.reportStatus === activeStatus.value)
})
</script>

<template>
  <view class="portal-page">
    <PcNavbar active="submissions" />

    <view class="shell stack">
      <view class="hero records-hero">
        <view class="hero-copy stack">
          <text class="hero-kicker">SUBMISSION ARCHIVE</text>
          <text class="heading">我的提交记录</text>
          <text class="muted">集中追踪已提交问卷的报告生成状态与历史评估档案。</text>
        </view>
        <view class="kpi-strip">
          <view class="kpi-card">
            <text class="kpi-num">{{ counts.total }}</text>
            <text class="kpi-label">累计提交</text>
          </view>
          <view class="kpi-card accent">
            <text class="kpi-num">{{ counts.ready }}</text>
            <text class="kpi-label">报告已出</text>
          </view>
          <view class="kpi-card">
            <text class="kpi-num">{{ counts.pending }}</text>
            <text class="kpi-label">生成中</text>
          </view>
        </view>
      </view>

      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="reload()">
        <view class="panel filter-bar">
          <view
            v-for="tab in statusTabs"
            :key="tab.key"
            class="filter-pill"
            :class="{ active: activeStatus === tab.key }"
            @click="activeStatus = tab.key"
          >
            <text>{{ tab.label }}</text>
          </view>
        </view>

        <view v-if="!filteredSubmissions.length" class="panel empty-box">
          <text class="title">暂时没有对应的提交记录</text>
          <text class="muted">完成任一开放中的评估活动后，提交记录和报告入口会显示在这里。</text>
        </view>

        <view v-else class="records-grid">
          <view v-for="record in filteredSubmissions" :key="record.id" class="panel record-card">
            <view class="record-top">
              <view class="record-badge-row">
                <text
                  class="badge"
                  :class="{
                    good: record.reportStatus === 'READY',
                    warning: record.reportStatus === 'FAILED',
                    info: record.reportStatus === 'PENDING',
                  }"
                >
                  <text class="status-dot" :class="{ pulse: record.reportStatus === 'PENDING' }" />
                  <text>{{ reportLabels[record.reportStatus] ?? '状态未知' }}</text>
                </text>
                <text class="record-id">档案 #{{ record.id }}</text>
              </view>
              <text class="title">{{ record.activityTitle }}</text>
            </view>

            <view class="record-meta">
              <svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true">
                <rect x="3" y="4.5" width="14" height="12.5" rx="2" stroke="#5b7268" stroke-width="1.5" />
                <path d="M6.5 2.8V5.8M13.5 2.8V5.8M3 8.5H17" stroke="#5b7268" stroke-width="1.5" stroke-linecap="round" />
              </svg>
              <text class="muted">提交时间：{{ formatDate(record.submittedAt) }}</text>
            </view>

            <button
              class="btn"
              :class="record.reportStatus === 'READY' ? 'btn-primary' : 'btn-secondary'"
              @click="openPage('report', record.id)"
            >
              查看报告：{{ record.activityTitle }}
            </button>
          </view>
        </view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 提交档案仅限本人账号查阅</text>
    </view>
  </view>
</template>

<style scoped>
.records-hero {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.kpi-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.kpi-card {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.11);
  border: 1px solid rgba(255, 255, 255, 0.16);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.kpi-card.accent {
  background: rgba(235, 214, 157, 0.18);
  border-color: rgba(235, 214, 157, 0.4);
}

.kpi-num {
  font-size: 24px;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.1;
}

.kpi-label {
  font-size: 12px;
  color: #d6e7df;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 14px 16px;
}

.filter-pill {
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #496057;
  background: #f1f5f2;
  border: 1px solid #dce6df;
  cursor: pointer;
  transition: all 0.16s ease;
}

.filter-pill.active {
  color: #ffffff;
  background: #14634e;
  border-color: #14634e;
}

.empty-box {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 36px 20px;
}

.records-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.record-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.record-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 36px -20px rgba(15, 59, 49, 0.28);
}

.record-top {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.record-badge-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.record-id {
  font-size: 12px;
  font-weight: 600;
  color: #6b8177;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.status-dot.pulse {
  animation: dotPulse 1.3s ease-in-out infinite;
}

@keyframes dotPulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.75);
  }
}

.record-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f5f9f6;
  border: 1px solid #e3ece6;
  margin-top: auto;
}

@media (min-width: 720px) {
  .records-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }
}

@media (min-width: 760px) {
  .records-hero {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  .hero-copy {
    max-width: 520px;
  }
  .kpi-strip {
    min-width: 310px;
  }
}
</style>
