<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { api, ensureSession } from '../../api/index.js'
import { errorText, openPage } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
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

watch(() => questionnaire.value?.versionId, () => {
  for (const questionId of Object.keys(selections)) delete selections[questionId]
  confirm.value = false
})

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
  <view class="shell stack">
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="reload()">
      <view v-if="activity?.canSubmit && supported" class="stack">
        <view class="panel stack">
          <text class="title">{{ activity.title }}</text>
          <text class="muted">每题选一项 · 已答 {{ answered }} / {{ questions.length }}</text>
        </view>
        <view v-for="(question, index) in questions" :key="question.id" class="panel stack">
          <text class="title">{{ index + 1 }}. {{ question.title }}</text>
          <radio-group :aria-label="question.title" @change="selections[question.id] = $event.detail.value">
            <label v-for="option in question.options" :key="option.id" class="option">
              <radio :value="option.id" :checked="selections[question.id] === option.id" :disabled="confirm || submitting" color="#14634e" />
              <text>{{ option.label }}</text>
            </label>
          </radio-group>
        </view>
        <text v-if="submitError" class="error" role="alert">{{ submitError }}</text>
        <view v-if="confirm" class="panel stack">
          <text class="muted">提交后无法修改，确认提交这份答卷吗？</text>
          <button class="btn btn-primary" :disabled="submitting" @click="submit">{{ submitting ? '提交中…' : '确认提交' }}</button>
          <button class="btn btn-secondary" :disabled="submitting" @click="confirm = false">返回修改</button>
        </view>
        <button v-else class="btn btn-primary" @click="requestConfirmation">提交问卷</button>
      </view>
      <view v-else class="panel stack">
        <text class="muted">{{ activity?.canSubmit ? '当前问卷无法显示，请联系组织方。' : '活动当前不可填写。' }}</text>
        <button v-if="activity?.submissionId" class="btn btn-secondary" @click="openPage('report', activity.submissionId, true)">查看已有记录</button>
      </view>
    </LoadState>
  </view>
</template>

<style scoped>
.option { display: flex; align-items: center; min-height: 45px; gap: 8px; }
</style>
