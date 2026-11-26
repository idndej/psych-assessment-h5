<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api, ensureSession } from '../../api/index.js'
import { errorText, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const id = ref('')
onLoad((query) => { id.value = query.id ?? '' })
const { data: activity, busy, error, reload } = usePageData(() => api.activity(id.value))
const questionnaire = computed(() => activity.value?.questionnaire)
const selections = reactive(Object.create(null))
const submitting = ref(false)
const confirm = ref(false)
const submitError = ref('')
const questions = computed(() => questionnaire.value?.questions ?? [])
const supported = computed(() => questions.value.length > 0 && questions.value.every((question) => question.type === 'SINGLE'))
const answered = computed(() => questions.value.filter((question) => question.options.some((option) => option.id === selections[question.id])).length)
const progressPercent = computed(() => (questions.value.length ? Math.round((answered.value / questions.value.length) * 100) : 0))

watch(() => questionnaire.value?.versionId, () => {
  for (const questionId of Object.keys(selections)) delete selections[questionId]
  confirm.value = false
})

function isAnswered(question) {
  return question.options.some((option) => option.id === selections[question.id])
}

function scrollToQuestion(index) {
  if (typeof document === 'undefined') return
  const target = document.getElementById(`q-${index}`)
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

function requestConfirmation() {
  submitError.value = ''
  if (!supported.value || answered.value !== questions.value.length) {
    submitError.value = '请先完成全部必答题。'
    return
  }
  confirm.value = true
}

async function submit() {
  if (submitting.value || !confirm.value || !activity.value?.canSubmit || !ensureSession()) return
  submitting.value = true
  submitError.value = ''
  try {
    const answers = questions.value.map(({ id: questionId }) => ({ questionId, optionId: selections[questionId] }))
    const record = await api.submit(id.value, { questionnaireVersionId: questionnaire.value.versionId, answers })
    openPage('report', record.id, true)
  } catch (failure) {
    const originalId = failure?.details?.submissionId
    if (failure.status === 409 && failure.code === 'ALREADY_SUBMITTED' && typeof originalId === 'string' && originalId) {
      openPage('report', originalId, true)
      return
    }
    submitError.value = errorText(failure)
  } finally {
    submitting.value = false
    confirm.value = false
  }
}
</script>

<template>
  <view class="portal-page">
    <PcNavbar active="activities" crumb="在线作答" backTo="activities" />

    <view class="shell stack">
      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="reload()">
        <view v-if="activity?.canSubmit && supported" class="stack">
          <view class="hero survey-hero">
            <view class="survey-hero-top">
              <view class="stack-tight">
                <text class="hero-kicker">ONLINE QUESTIONNAIRE</text>
                <text class="heading">{{ activity.title }}</text>
                <text class="muted">每题请选择一个最符合近期状态的选项，全部完成后即可提交。</text>
              </view>
              <view class="progress-badge">
                <text class="progress-num">{{ progressPercent }}%</text>
                <text class="progress-sub">已答 {{ answered }} / {{ questions.length }}</text>
              </view>
            </view>
            <view class="hero-track">
              <view class="hero-fill" :style="{ width: `${progressPercent}%` }" />
            </view>
          </view>

          <view class="survey-layout">
            <view class="stack questions-col">
              <view
                v-for="(question, index) in questions"
                :id="`q-${index}`"
                :key="question.id"
                class="panel question-card stack"
              >
                <view class="row">
                  <text class="q-index">Q{{ String(index + 1).padStart(2, '0') }}</text>
                  <text class="badge" :class="{ good: isAnswered(question) }">
                    {{ isAnswered(question) ? '已作答' : '必答题' }}
                  </text>
                </view>

                <text class="title">{{ index + 1 }}. {{ question.title }}</text>

                <radio-group :aria-label="question.title" class="options-group" @change="selections[question.id] = $event.detail.value">
                  <label
                    v-for="option in question.options"
                    :key="option.id"
                    class="option-card"
                    :class="{ selected: selections[question.id] === option.id }"
                  >
                    <radio
                      :value="option.id"
                      :checked="selections[question.id] === option.id"
                      :disabled="confirm || submitting"
                      color="#14634e"
                    />
                    <text class="option-text">{{ option.label }}</text>
                  </label>
                </radio-group>
              </view>

              <text v-if="submitError" class="error" role="alert">{{ submitError }}</text>

              <view class="mobile-submit-bar">
                <button class="btn btn-primary" @click="requestConfirmation">提交问卷</button>
              </view>
            </view>

            <view class="sheet-col">
              <view class="panel sheet-card stack">
                <view class="head-block">
                  <text class="section-kicker">ANSWER SHEET</text>
                  <text class="title">答题卡导航</text>
                </view>
                <text class="muted">当前进度：{{ answered }} / {{ questions.length }} 题</text>
                <view class="sheet-grid">
                  <view
                    v-for="(question, index) in questions"
                    :key="`dot-${question.id}`"
                    class="sheet-dot"
                    :class="{ done: isAnswered(question) }"
                    @click="scrollToQuestion(index)"
                  >
                    <text>{{ index + 1 }}</text>
                  </view>
                </view>
                <view class="sheet-legend">
                  <view class="legend-item">
                    <view class="legend-swatch done" />
                    <text>已答</text>
                  </view>
                  <view class="legend-item">
                    <view class="legend-swatch" />
                    <text>未答</text>
                  </view>
                </view>
                <button class="btn btn-primary" @click="requestConfirmation">提交问卷</button>
              </view>
            </view>
          </view>

          <view v-if="confirm" class="confirm-overlay">
            <view class="panel confirm-dialog stack" role="dialog" aria-modal="true">
              <view class="confirm-icon">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" stroke="#14634e" stroke-width="1.8" />
                  <path d="M12 7.5V12.5M12 15.8V16" stroke="#14634e" stroke-width="2" stroke-linecap="round" />
                </svg>
              </view>
              <text class="title">确认提交答卷</text>
              <text class="muted">已完成 {{ answered }} / {{ questions.length }} 题。提交后无法修改，确认提交这份答卷吗？</text>
              <view class="confirm-actions">
                <button class="btn btn-primary" :disabled="submitting" @click="submit">
                  {{ submitting ? '提交中…' : '确认提交' }}
                </button>
                <button class="btn btn-secondary" :disabled="submitting" @click="confirm = false">
                  返回修改
                </button>
              </view>
            </view>
          </view>
        </view>

        <view v-else class="panel stack">
          <text class="muted">{{ activity?.canSubmit ? '当前问卷无法显示，请联系组织方。' : '活动当前不可填写。' }}</text>
          <button v-if="activity?.submissionId" class="btn btn-secondary" @click="openPage('report', activity.submissionId, true)">
            查看已有记录
          </button>
        </view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 请根据真实感受独立作答</text>
    </view>
  </view>
</template>

<style scoped>
.survey-hero {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.survey-hero-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.stack-tight {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.progress-badge {
  padding: 10px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(235, 214, 157, 0.35);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.progress-num {
  font-size: 24px;
  font-weight: 800;
  color: #ebd69d;
  line-height: 1.1;
}

.progress-sub {
  font-size: 12px;
  color: #d9e8e1;
}

.hero-track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  overflow: hidden;
}

.hero-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #ebd69d 0%, #7de2be 100%);
  transition: width 0.25s ease;
}

.survey-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.q-index {
  padding: 3px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 800;
  color: #14634e;
  background: #e7f3ec;
}

.options-group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option-card {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid #d5e2da;
  background: #fbfdfb;
  cursor: pointer;
  transition: all 0.16s ease;
  box-sizing: border-box;
}

.option-card:hover {
  border-color: #84b39e;
  background: #f2f8f4;
}

.option-card.selected {
  border-color: #14634e;
  background: #e9f5ee;
  box-shadow: 0 0 0 2px rgba(20, 99, 78, 0.1);
}

.option-text {
  font-size: 15px;
  line-height: 1.5;
  color: #19312a;
}

.sheet-col {
  display: none;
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

.sheet-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.sheet-dot {
  height: 36px;
  border-radius: 10px;
  border: 1px solid #cedcd3;
  background: #f6faf7;
  color: #4d655c;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
}

.sheet-dot.done {
  color: #ffffff;
  background: #14634e;
  border-color: #14634e;
}

.sheet-legend {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 12px;
  color: #5b7268;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-swatch {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  border: 1px solid #cedcd3;
  background: #f6faf7;
}

.legend-swatch.done {
  background: #14634e;
  border-color: #14634e;
}

.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  padding: 18px;
  background: rgba(12, 34, 28, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirm-dialog {
  width: 100%;
  max-width: 440px;
  padding: 26px 24px;
  border-radius: 22px;
  text-align: center;
  align-items: center;
}

.confirm-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #e7f4ec;
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirm-actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 6px;
}

@media (min-width: 760px) {
  .survey-layout {
    grid-template-columns: minmax(0, 1fr) 260px;
    gap: 18px;
    align-items: start;
  }
  .sheet-col {
    display: block;
  }
  .sheet-card {
    position: sticky;
    top: 90px;
  }
  .mobile-submit-bar {
    display: none;
  }
}

@media (min-width: 1024px) {
  .survey-layout {
    grid-template-columns: minmax(0, 1fr) 310px;
    gap: 22px;
  }
}
</style>
