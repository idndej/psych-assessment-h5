<script setup>
import { ref, watch } from 'vue'
import { api, ensureSession, leaveSession } from '../../api/index.js'
import { errorText } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: profile, busy, error, reload } = usePageData(api.me)
const name = ref('')
const saving = ref(false)
const saveError = ref('')
const saved = ref(false)

watch(profile, (value) => { name.value = value?.displayName ?? '' })

async function save() {
  if (saving.value || !ensureSession()) return
  const displayName = name.value.trim()
  saveError.value = ''
  saved.value = false
  if (!displayName || displayName.length > 30) {
    saveError.value = '请输入 1–30 个字符的显示名称。'
    return
  }
  saving.value = true
  try {
    profile.value = await api.updateMe({ displayName })
    saved.value = true
  } catch (failure) {
    saveError.value = errorText(failure)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <view class="shell stack">
    <view class="hero stack">
      <text class="heading">个人资料</text>
      <text class="muted">管理你在参与端显示的名称。</text>
    </view>
    <DemoNotice />
    <LoadState :busy="busy" :error="error" @retry="reload()">
      <form v-if="profile" class="panel stack" @submit="save">
        <label class="field">
          <text>显示名称</text>
          <input v-model="name" class="input" :maxlength="30" :disabled="saving" @input="saved = false" />
        </label>
        <text class="muted">所在分组：{{ profile.groupName || '未分组' }}</text>
        <text v-if="saveError" class="error" role="alert">{{ saveError }}</text>
        <text v-else-if="saved" class="muted" role="status">资料已保存。</text>
        <button class="btn btn-primary" form-type="submit" :disabled="saving">{{ saving ? '保存中…' : '保存资料' }}</button>
      </form>
    </LoadState>
    <button class="btn btn-secondary" :disabled="saving" @click="leaveSession">退出登录</button>
  </view>
</template>
