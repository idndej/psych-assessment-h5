<script setup>
import { ref, watch } from 'vue'
import { onHide, onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { api } from '../../api/index.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'
import ReportVisuals from '../../components/ReportVisuals.vue'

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

function goSubmissions() {
  uni.switchTab({ url: '/pages/submissions/index' })
}

function goActivities() {
  uni.switchTab({ url: '/pages/activities/index' })
}
</script>

<template>
  <view class="portal-page">
    <PcNavbar active="submissions" crumb="个人报告" backTo="submissions" />

    <view class="shell stack">
      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="refresh">
        <view v-if="response?.status === 'PENDING'" class="panel status-card stack" role="status">
          <view class="status-icon pending">
            <view class="pulse-ring" />
          </view>
          <text class="title">报告生成中</text>
          <text class="muted">答卷已提交。此页会短时间自动刷新，也可以稍后从「记录」回来查看。</text>
          <view class="status-actions">
            <button class="btn btn-primary" @click="refresh">刷新报告状态</button>
            <button class="btn btn-secondary" @click="goSubmissions">返回提交记录</button>
          </view>
        </view>

        <view v-else-if="response?.status === 'FAILED'" class="panel status-card stack">
          <view class="status-icon failed">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="#96561c" stroke-width="1.8" />
              <path d="M12 7.5V12.5M12 16V16.2" stroke="#96561c" stroke-width="2" stroke-linecap="round" />
            </svg>
          </view>
          <text class="title">报告暂未生成</text>
          <text class="muted">答卷已经提交，无需重新填写。可以稍后刷新或联系活动组织方。</text>
          <view class="status-actions">
            <button class="btn btn-primary" @click="refresh">刷新报告状态</button>
            <button class="btn btn-secondary" @click="goSubmissions">返回提交记录</button>
          </view>
        </view>

        <template v-else-if="response?.status === 'READY' && response.report">
          <view class="hero report-hero">
            <view class="hero-left stack">
              <text class="hero-kicker">PERSONAL ASSESSMENT REPORT</text>
              <text class="heading">{{ response.report.activityTitle }}</text>
              <text class="muted">教学模拟结果，不构成医学诊断。若需专业支持，请联系校园心理咨询中心。</text>
            </view>
            <view class="hero-actions">
              <button class="hero-btn-light" @click="goSubmissions">查看全部记录</button>
              <button class="hero-btn-ghost" @click="goActivities">返回活动大厅</button>
            </view>
          </view>

          <ReportVisuals
            :total-score="response.report.totalScore"
            :result-label="response.report.resultLabel"
            :summary="response.report.summary"
            :dimensions="response.report.dimensions"
          />

          <view class="panel meta-panel stack">
            <view class="meta-head">
              <text class="section-kicker">REPORT METADATA</text>
              <text class="title">评估版本与档案信息</text>
            </view>
            <view class="meta-grid">
              <view class="meta-cell">
                <text class="meta-label">问卷版本</text>
                <text class="meta-value">{{ response.report.questionnaireVersionId }}</text>
              </view>
              <view class="meta-cell">
                <text class="meta-label">规则版本</text>
                <text class="meta-value">{{ response.report.ruleVersionId }}</text>
              </view>
              <view class="meta-cell">
                <text class="meta-label">分析维度</text>
                <text class="meta-value">{{ response.report.dimensions.length }} 项指标</text>
              </view>
              <view class="meta-cell">
                <text class="meta-label">结果等级</text>
                <text class="meta-value">{{ response.report.resultLabel }}</text>
              </view>
            </view>
          </view>
        </template>

        <view v-else class="panel muted">报告状态暂不可用，请稍后再试。</view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 评估结果仅供参考与自我觉察</text>
    </view>
  </view>
</template>

<style scoped>
.status-card {
  max-width: 540px;
  margin: 12px auto;
  padding: 36px 28px;
  align-items: center;
  text-align: center;
}

.status-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-icon.pending {
  background: #e5f2ec;
}

.status-icon.failed {
  background: #fbf0dc;
}

.pulse-ring {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #14634e;
  animation: pendingPulse 1.5s ease-in-out infinite;
}

@keyframes pendingPulse {
  0%, 100% {
    transform: scale(0.8);
    opacity: 0.9;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.4;
  }
}

.status-actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 6px;
}

.report-hero {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.hero-btn-light,
.hero-btn-ghost {
  height: 40px;
  line-height: 38px;
  padding: 0 16px;
  margin: 0;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.hero-btn-light::after,
.hero-btn-ghost::after {
  border: none;
}

.hero-btn-light {
  color: #0e3a30;
  background: #ebd69d;
  border: 1px solid #ebd69d;
}

.hero-btn-ghost {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.28);
}

.meta-head {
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

.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.meta-cell {
  padding: 12px 14px;
  border-radius: 12px;
  background: #f5f9f6;
  border: 1px solid #e1ebe4;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.meta-label {
  font-size: 12px;
  color: #657c73;
}

.meta-value {
  font-size: 14px;
  font-weight: 700;
  color: #16372e;
  overflow-wrap: break-word;
}

@media (min-width: 760px) {
  .report-hero {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
  .hero-left {
    max-width: 660px;
  }
  .meta-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
