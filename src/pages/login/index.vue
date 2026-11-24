<script setup>
import { ref } from 'vue'
import { isDemo, readDemoCredentials, signIn } from '../../api/index.js'
import { errorText } from '../../lib/presentation.js'
import DemoNotice from '../../components/DemoNotice.vue'

const username = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

async function login(useDemo = false) {
  if (busy.value) return
  error.value = ''
  if (!useDemo && (!username.value.trim() || !password.value)) {
    error.value = '请输入账号和密码。'
    return
  }
  busy.value = true
  try {
    const credentials = useDemo ? await readDemoCredentials() : { username: username.value.trim(), password: password.value }
    await signIn(credentials)
    password.value = ''
    uni.switchTab({ url: '/pages/activities/index' })
  } catch (failure) {
    error.value = errorText(failure)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <view class="shell stack">
    <view class="hero stack">
      <text class="hero-kicker">校园心理健康 · 参与端</text>
      <text class="heading">心理评估</text>
      <text class="muted">参加评估活动、完成问卷，查看自己的提交和报告。</text>
    </view>
    <DemoNotice />
    <form class="panel stack" @submit="login()">
      <text class="title">登录参与端</text>
      <label class="field">
        <text>账号</text><input v-model="username" class="input" placeholder="请输入账号" :disabled="busy" />
      </label>
      <label class="field">
        <text>密码</text><input v-model="password" class="input" password placeholder="请输入密码" :disabled="busy" />
      </label>
      <text v-if="error" class="error" role="alert">{{ error }}</text>
      <button class="btn btn-primary" form-type="submit" :disabled="busy">{{ busy ? '登录中…' : '登录' }}</button>
      <button v-if="isDemo" class="btn btn-secondary" :disabled="busy" @click="login(true)">使用演示账号</button>
    </form>
  </view>
</template>
