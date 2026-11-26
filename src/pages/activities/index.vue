<script setup>
import { computed, ref } from 'vue'
import { api } from '../../api/index.js'
import { activityLabels, formatDate, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: activities, busy, error, reload } = usePageData(api.activities)
const activeFilter = ref('ALL')
const keyword = ref('')

const stats = computed(() => {
  const list = activities.value ?? []
  return {
    total: list.length,
    open: list.filter((item) => item.canSubmit).length,
    submitted: list.filter((item) => Boolean(item.submissionId)).length,
    upcoming: list.filter((item) => item.status === 'UPCOMING').length,
  }
})

const filterTabs = computed(() => [
  { key: 'ALL', label: `全部 (${stats.value.total})` },
  { key: 'OPEN', label: `可参与 (${stats.value.open})` },
  { key: 'SUBMITTED', label: `已提交 (${stats.value.submitted})` },
  { key: 'UPCOMING', label: `未开始 (${stats.value.upcoming})` },
])

const filteredActivities = computed(() => {
  const list = activities.value ?? []
  const query = keyword.value.trim().toLowerCase()
  return list.filter((item) => {
    if (activeFilter.value === 'OPEN' && !item.canSubmit) return false
    if (activeFilter.value === 'SUBMITTED' && !item.submissionId) return false
    if (activeFilter.value === 'UPCOMING' && item.status !== 'UPCOMING') return false
    if (query) {
      const text = `${item.title ?? ''} ${item.description ?? ''}`.toLowerCase()
      return text.includes(query)
    }
    return true
  })
})

function cardTone(activity) {
  if (activity.submissionId) return 'submitted'
  if (activity.canSubmit) return 'open'
  if (activity.status === 'UPCOMING') return 'upcoming'
  return 'closed'
}
</script>

<template>
  <view class="portal-page">
    <PcNavbar active="activities" />

    <view class="shell stack">
      <view class="hero activities-hero">
        <view class="hero-copy stack">
          <text class="hero-kicker">ASSESSMENT CENTER</text>
          <text class="heading">我的评估活动</text>
          <text class="muted">查看当前开放的心理评估任务、时间窗口及个人完成进度。</text>
        </view>
        <view class="kpi-strip">
          <view class="kpi-card">
            <text class="kpi-num">{{ stats.total }}</text>
            <text class="kpi-label">全部活动</text>
          </view>
          <view class="kpi-card accent">
            <text class="kpi-num">{{ stats.open }}</text>
            <text class="kpi-label">当前可填</text>
          </view>
          <view class="kpi-card">
            <text class="kpi-num">{{ stats.submitted }}</text>
            <text class="kpi-label">已完成</text>
          </view>
        </view>
      </view>

      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="reload()">
        <view class="toolbar panel">
          <view class="filter-pills">
            <view
              v-for="tab in filterTabs"
              :key="tab.key"
              class="filter-pill"
              :class="{ active: activeFilter === tab.key }"
              @click="activeFilter = tab.key"
            >
              <text>{{ tab.label }}</text>
            </view>
          </view>
          <view class="search-box">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" class="search-icon" aria-hidden="true">
              <circle cx="9" cy="9" r="5.5" stroke="#5d746b" stroke-width="1.6" />
              <path d="M13.2 13.2L16.5 16.5" stroke="#5d746b" stroke-width="1.6" stroke-linecap="round" />
            </svg>
            <input v-model="keyword" class="search-input" placeholder="搜索活动名称或关键词…" />
          </view>
        </view>

        <view v-if="!filteredActivities.length" class="panel empty-box">
          <text class="title">暂无符合条件的活动</text>
          <text class="muted">你可以切换上方筛选标签，或清空搜索词查看全部活动。</text>
        </view>

        <view v-else class="activity-grid">
          <view v-for="activity in filteredActivities" :key="activity.id" class="panel activity-card">
            <view class="card-accent" :class="cardTone(activity)" />
            <view class="card-body">
              <view class="row">
                <text class="badge" :class="{ good: activity.canSubmit, info: Boolean(activity.submissionId), warning: activity.status === 'UPCOMING' }">
                  <text class="status-dot" />
                  <text>{{ activityLabels[activity.status] ?? '状态未知' }}</text>
                </text>
                <text v-if="activity.submissionId" class="badge good">已提交</text>
              </view>

              <text class="title card-title">{{ activity.title }}</text>
              <text class="muted card-desc">{{ activity.description || '点击查看活动详情、开放时间窗口及参与要求。' }}</text>

              <view class="meta-box">
                <view class="meta-row">
                  <text class="meta-key">开放时间</text>
                  <text class="meta-val">{{ formatDate(activity.startsAt) }}</text>
                </view>
                <view class="meta-row">
                  <text class="meta-key">截止时间</text>
                  <text class="meta-val">{{ formatDate(activity.endsAt) }}</text>
                </view>
              </view>

              <button
                class="btn"
                :class="activity.canSubmit ? 'btn-primary' : 'btn-secondary'"
                @click="openPage('activity', activity.id)"
              >
                查看活动：{{ activity.title }}
              </button>
            </view>
          </view>
        </view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 所有作答数据仅用于教学实训与自我觉察</text>
    </view>
  </view>
</template>

<style scoped>
.activities-hero {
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

.toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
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

.search-box {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid #c7d7cd;
  background: #fbfdfb;
}

.search-icon {
  flex-shrink: 0;
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 38px;
  font-size: 14px;
  color: #162b25;
}

.empty-box {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 36px 20px;
}

.activity-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.activity-card {
  position: relative;
  overflow: hidden;
  padding: 0;
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.activity-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 36px -20px rgba(15, 59, 49, 0.28);
}

.card-accent {
  height: 5px;
  width: 100%;
  background: #c7d4cc;
}

.card-accent.open {
  background: linear-gradient(90deg, #14634e 0%, #309978 100%);
}

.card-accent.submitted {
  background: linear-gradient(90deg, #2d6a8e 0%, #4d91b5 100%);
}

.card-accent.upcoming {
  background: linear-gradient(90deg, #c9a557 0%, #dfb96b 100%);
}

.card-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.card-title {
  font-size: 19px;
}

.card-desc {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 44px;
}

.meta-box {
  padding: 10px 12px;
  border-radius: 12px;
  background: #f5f9f6;
  border: 1px solid #e3ece6;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: auto;
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
}

.meta-key {
  color: #657c73;
}

.meta-val {
  color: #1c3a31;
  font-weight: 600;
}

@media (min-width: 720px) {
  .activity-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 760px) {
  .activities-hero {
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
  .toolbar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  .search-box {
    width: 240px;
  }
}

@media (min-width: 1100px) {
  .activity-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
  }
}
</style>
