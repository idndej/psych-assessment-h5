<script setup>
import { ref } from 'vue'
import { isDemo, readDemoCredentials, signIn } from '../../api/index.js'
import { errorText } from '../../lib/presentation.js'
import DemoNotice from '../../components/DemoNotice.vue'

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const error = ref('')

const highlights = [
  {
    title: '隐私隔离与授权保护',
    desc: '个人答卷与评估报告严格按账号隔离，仅本人可查阅，不公开个人作答细节。',
  },
  {
    title: '动态量表与版本校验',
    desc: '自动匹配活动开放时间窗与问卷版本，确保每次作答有效、完整且不可误覆盖。',
  },
  {
    title: '多维度可视化解读',
    desc: '提交后自动生成综合得分仪表与多维雷达对比分析，辅助自我觉察与状态追踪。',
  },
]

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
  <view class="login-viewport">
    <view class="login-top-strip">
      <view class="login-brand">
        <view class="login-logo">
          <svg viewBox="0 0 32 32" width="20" height="20" fill="none" aria-hidden="true">
            <path d="M16 3L27 7.5V15.2C27 22.1 22.3 27.6 16 29.5C9.7 27.6 5 22.1 5 15.2V7.5L16 3Z" stroke="#e8d094" stroke-width="2" fill="rgba(232,208,148,0.14)" />
            <path d="M10.5 16.5H13.3L15 12.8L17.4 19.2L19.1 16.5H21.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </view>
        <text class="login-brand-name">CampusMind · 校园心理健康评估中心</text>
      </view>
      <text class="login-mode-tag">{{ isDemo ? '教学演示环境' : '参与端门户' }}</text>
    </view>

    <view class="login-stage">
      <view class="brand-showcase">
        <view class="showcase-glow" aria-hidden="true" />
        <view class="showcase-content">
          <text class="hero-kicker">CAMPUS MENTAL HEALTH PORTAL</text>
          <text class="showcase-title">以科学测评觉察内心状态</text>
          <text class="showcase-desc">参加校园心理评估活动、在线完成标准化问卷，并即时获取多维度个人分析报告。</text>

          <view class="feature-list">
            <view v-for="(item, idx) in highlights" :key="item.title" class="feature-item">
              <view class="feature-icon">
                <svg v-if="idx === 0" viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                  <path d="M12 3L20 6.5V12C20 16.8 16.6 20.6 12 22C7.4 20.6 4 16.8 4 12V6.5L12 3Z" stroke="#ebd69d" stroke-width="1.8" />
                  <path d="M9.5 12.2L11.2 14L14.8 10.2" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <svg v-else-if="idx === 1" viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="3" stroke="#ebd69d" stroke-width="1.8" />
                  <path d="M8 9H16M8 13H14M8 17H11" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" />
                </svg>
                <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                  <path d="M5 18V11M10 18V7M15 18V13M20 18V5" stroke="#ebd69d" stroke-width="2" stroke-linecap="round" />
                </svg>
              </view>
              <view class="feature-text">
                <text class="feature-title">{{ item.title }}</text>
                <text class="feature-desc">{{ item.desc }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="showcase-foot">
          <text>建议在安静环境下独立作答 · 所有提交记录仅限本人查看</text>
        </view>
      </view>

      <form class="panel auth-card stack" @submit="login()">
        <view class="auth-head">
          <text class="auth-kicker">USER SIGN IN</text>
          <text class="auth-title">登录参与端</text>
          <text class="muted">请使用个人测评账号登录，或使用演示账号体验完整评估流程。</text>
        </view>

        <DemoNotice />

        <label class="field">
          <text>账号</text>
          <view class="input-wrap">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" class="input-icon" aria-hidden="true">
              <circle cx="10" cy="6.8" r="3.2" stroke="#5b756b" stroke-width="1.6" />
              <path d="M4.2 16.5C4.8 13.6 7.1 12 10 12C12.9 12 15.2 13.6 15.8 16.5" stroke="#5b756b" stroke-width="1.6" stroke-linecap="round" />
            </svg>
            <input v-model="username" class="input-inner" placeholder="请输入账号" :disabled="busy" />
          </view>
        </label>

        <label class="field">
          <text>密码</text>
          <view class="input-wrap">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" class="input-icon" aria-hidden="true">
              <rect x="4" y="8.8" width="12" height="8.2" rx="2" stroke="#5b756b" stroke-width="1.6" />
              <path d="M7 8.8V6.5C7 4.8 8.3 3.5 10 3.5C11.7 3.5 13 4.8 13 6.5V8.8" stroke="#5b756b" stroke-width="1.6" />
            </svg>
            <input
              v-model="password"
              class="input-inner"
              :password="!showPassword"
              placeholder="请输入密码"
              :disabled="busy"
            />
            <button
              type="button"
              class="eye-toggle"
              :disabled="busy"
              @click.prevent="showPassword = !showPassword"
            >
              {{ showPassword ? '隐藏' : '显示' }}
            </button>
          </view>
        </label>

        <text v-if="error" class="error" role="alert">{{ error }}</text>

        <view class="auth-actions">
          <button class="btn btn-primary" form-type="submit" :disabled="busy">
            {{ busy ? '登录中…' : '立即登录' }}
          </button>
          <button v-if="isDemo" class="btn btn-secondary" :disabled="busy" @click="login(true)">
            使用演示账号
          </button>
        </view>

        <view class="auth-footnote">
          <text class="muted">登录凭证仅保留在当前浏览器会话内存中，刷新页面后需重新验证。</text>
        </view>
      </form>
    </view>
  </view>
</template>

<style scoped>
.login-viewport {
  min-height: 100vh;
  padding: 18px 14px 36px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
}

.login-top-strip {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px;
  box-sizing: border-box;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.login-logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #0e3a30 0%, #185e4b 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.login-brand-name {
  font-size: 15px;
  font-weight: 700;
  color: #13362c;
}

.login-mode-tag {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #14634e;
  background: #e6f2ec;
  border: 1px solid #c6e0d2;
  white-space: nowrap;
}

.login-stage {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
}

.brand-showcase {
  position: relative;
  overflow: hidden;
  border-radius: 22px;
  padding: 26px 22px;
  color: #ffffff;
  background: linear-gradient(140deg, #0c342b 0%, #154e40 52%, #1d6954 100%);
  border: 1px solid rgba(235, 214, 157, 0.25);
  box-shadow: 0 22px 44px -22px rgba(12, 52, 43, 0.65);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
}

.showcase-glow {
  position: absolute;
  right: -70px;
  top: -70px;
  width: 260px;
  height: 260px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(235, 214, 157, 0.24) 0%, transparent 70%);
  pointer-events: none;
}

.showcase-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.showcase-title {
  font-size: clamp(24px, 3vw, 34px);
  font-weight: 800;
  line-height: 1.24;
  letter-spacing: -0.01em;
}

.showcase-desc {
  font-size: 14px;
  line-height: 1.7;
  color: #d6e7df;
}

.feature-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 6px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.feature-icon {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.feature-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.feature-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
}

.feature-desc {
  font-size: 12px;
  line-height: 1.55;
  color: #cbe0d6;
}

.showcase-foot {
  position: relative;
  z-index: 1;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 12px;
  color: #d2e4dc;
}

.auth-card {
  padding: 26px 22px;
  border-radius: 22px;
  justify-content: center;
}

.auth-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auth-kicker {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #8b7438;
}

.auth-title {
  font-size: 24px;
  font-weight: 800;
  color: #13362c;
}

.input-wrap {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 12px;
  border: 1px solid #b5c8bd;
  border-radius: 12px;
  background: #fbfdfb;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
}

.input-wrap:focus-within {
  border-color: #14634e;
  box-shadow: 0 0 0 3px rgba(20, 99, 78, 0.12);
}

.input-icon {
  flex-shrink: 0;
}

.input-inner {
  flex: 1;
  min-width: 0;
  height: 46px;
  font-size: 16px;
  color: #162b25;
  background: transparent;
}

.eye-toggle {
  flex-shrink: 0;
  height: 30px;
  line-height: 30px;
  padding: 0 10px;
  margin: 0;
  border: none;
  border-radius: 8px;
  background: #edf3ef;
  color: #36574c;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.eye-toggle::after {
  border: none;
}

.auth-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.auth-footnote {
  padding-top: 12px;
  border-top: 1px solid #e7eee9;
}

@media (min-width: 760px) {
  .login-viewport {
    padding: 28px 24px 42px;
  }
  .login-stage {
    grid-template-columns: 1.12fr 0.88fr;
    gap: 24px;
    align-items: stretch;
  }
  .brand-showcase {
    padding: 36px 32px;
  }
  .auth-card {
    padding: 34px 30px;
  }
}
</style>
