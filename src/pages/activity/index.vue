<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api } from '../../api/index.js'
import { activityLabels, formatDate, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const id = ref('')
onLoad((query) => { id.value = query.id ?? '' })
const { data: activity, busy, error, reload } = usePageData(() => api.activity(id.value))

const guidelines = [
  { title: '真实作答', desc: '请结合近期真实感受独立作答，题目答案没有绝对对错之分。' },
  { title: '单次有效提交', desc: '同一评估活动每位参与者仅可正式提交一次，提交后不可修改。' },
  { title: '隐私严格保护', desc: '答卷与个人分析报告仅绑定本人账号展示，不会对他人公开。' },
]

function backToList() {
  uni.switchTab({ url: '/pages/activities/index' })
}
</script>

<template>
  <view class="portal-page">
    <PcNavbar active="activities" crumb="活动详情" backTo="activities" />

    <view class="shell stack">
      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="reload()">
        <view v-if="activity" class="detail-grid">
          <view class="stack main-col">
            <view class="hero stack">
              <view class="row">
                <text class="hero-kicker">ASSESSMENT DETAIL</text>
                <text class="badge" :class="{ good: activity.canSubmit, info: Boolean(activity.submissionId), warning: activity.status === 'UPCOMING' }">
                  {{ activityLabels[activity.status] ?? '状态未知' }}
                </text>
              </view>
              <text class="heading">{{ activity.title }}</text>
              <text class="muted">{{ activity.description || '请仔细阅读下方测评说明，在活动开放时间内完成在线作答。' }}</text>
            </view>

            <view class="panel stack">
              <view class="head-block">
                <text class="section-kicker">GUIDELINES</text>
                <text class="title">测评须知与隐私保障</text>
              </view>
              <view class="guide-grid">
                <view v-for="(item, idx) in guidelines" :key="item.title" class="guide-item">
                  <text class="guide-num">0{{ idx + 1 }}</text>
                  <text class="guide-title">{{ item.title }}</text>
                  <text class="muted">{{ item.desc }}</text>
                </view>
              </view>
            </view>
          </view>

          <view class="side-col">
            <view class="panel side-card stack">
              <view class="head-block">
                <text class="section-kicker">SCHEDULE &amp; ACTION</text>
                <text class="title">时间窗口与参与状态</text>
              </view>

              <view class="timeline-box">
                <view class="time-row">
                  <text class="time-key">开放时间</text>
                  <text class="time-val">{{ formatDate(activity.startsAt) }}</text>
                </view>
                <view class="time-row">
                  <text class="time-key">截止时间</text>
                  <text class="time-val">{{ formatDate(activity.endsAt) }}（北京时间）</text>
                </view>
                <view class="time-row">
                  <text class="time-key">当前状态</text>
                  <text class="time-val">{{ activityLabels[activity.status] ?? '状态未知' }}</text>
                </view>
                <view class="time-row">
                  <text class="time-key">提交记录</text>
                  <text class="time-val">{{ activity.submissionId ? '已完成提交' : '暂未提交' }}</text>
                </view>
              </view>

              <button v-if="activity.submissionId" class="btn btn-primary" @click="openPage('report', activity.submissionId)">
                查看已提交的报告
              </button>
              <button v-else-if="activity.canSubmit" class="btn btn-primary" @click="openPage('survey', activity.id)">
                开始填写
              </button>
              <view v-else class="disabled-tip">
                <text class="muted">活动当前不可填写。</text>
              </view>

              <button class="btn btn-secondary" @click="backToList">返回活动列表</button>
            </view>
          </view>
        </view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 请在规定开放时间内完成作答</text>
    </view>
  </view>
</template>

<style scoped>
.detail-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.head-block {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.section-kicker {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #8b7438;
}

.guide-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.guide-item {
  padding: 14px 16px;
  border-radius: 14px;
  background: #f5f9f6;
  border: 1px solid #e1ebe4;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.guide-num {
  font-size: 12px;
  font-weight: 800;
  color: #8b7438;
  letter-spacing: 0.08em;
}

.guide-title {
  font-size: 15px;
  font-weight: 700;
  color: #15342b;
}

.timeline-box {
  padding: 14px;
  border-radius: 14px;
  background: #f5f9f6;
  border: 1px solid #e1ebe4;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.time-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.time-key {
  font-size: 12px;
  color: #657c73;
}

.time-val {
  font-size: 14px;
  font-weight: 600;
  color: #16372e;
}

.disabled-tip {
  padding: 12px 14px;
  border-radius: 12px;
  background: #f2f5f3;
  border: 1px dashed #c2d1c8;
  text-align: center;
}

@media (min-width: 720px) {
  .guide-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 760px) {
  .detail-grid {
    grid-template-columns: 1.4fr 1fr;
    gap: 20px;
    align-items: start;
  }
  .side-card {
    position: sticky;
    top: 90px;
  }
}
</style>
