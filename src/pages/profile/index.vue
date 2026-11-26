<script setup>
import { computed, ref, watch } from 'vue'
import { api, ensureSession, isDemo, leaveSession } from '../../api/index.js'
import { errorText } from '../../lib/presentation.js'
import { usePageData } from '../../lib/use-page-data.js'
import PcNavbar from '../../components/PcNavbar.vue'
import DemoNotice from '../../components/DemoNotice.vue'
import LoadState from '../../components/LoadState.vue'

const { data: profile, busy, error, reload } = usePageData(api.me)
const name = ref('')
const saving = ref(false)
const saveError = ref('')
const saved = ref(false)

watch(profile, (value) => { name.value = value?.displayName ?? '' })

const avatarInitial = computed(() => {
  const text = (profile.value?.displayName || '').trim()
  return text ? text.slice(0, 1).toUpperCase() : '用'
})

function switchPage(url) {
  uni.switchTab({ url })
}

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
  <view class="portal-page">
    <PcNavbar active="profile" />

    <view class="shell stack">
      <view class="hero stack">
        <text class="hero-kicker">PERSONAL ACCOUNT</text>
        <text class="heading">个人资料与账号中心</text>
        <text class="muted">管理你在参与端展示的个人名称，并查看当前分组与会话安全状态。</text>
      </view>

      <DemoNotice />

      <LoadState :busy="busy" :error="error" @retry="reload()">
        <view v-if="profile" class="profile-grid">
          <view class="panel identity-card stack">
            <view class="identity-top">
              <view class="avatar-ring">
                <text class="avatar-letter">{{ avatarInitial }}</text>
              </view>
              <view class="identity-info">
                <text class="identity-name">{{ profile.displayName }}</text>
                <view class="identity-badges">
                  <text class="badge good">已认证参与账号</text>
                  <text class="badge">{{ profile.groupName || '未分组' }}</text>
                </view>
              </view>
            </view>

            <view class="info-list">
              <view class="info-row">
                <text class="info-key">所在分组</text>
                <text class="info-val">{{ profile.groupName || '未分组' }}</text>
              </view>
              <view class="info-row">
                <text class="info-key">运行环境</text>
                <text class="info-val">{{ isDemo ? '教学演示模式' : '正式联调接口' }}</text>
              </view>
              <view class="info-row">
                <text class="info-key">数据权限</text>
                <text class="info-val">仅本人可见</text>
              </view>
            </view>

            <view class="quick-links">
              <button class="btn btn-secondary" @click="switchPage('/pages/activities/index')">浏览评估活动</button>
              <button class="btn btn-secondary" @click="switchPage('/pages/submissions/index')">查看提交记录</button>
            </view>
          </view>

          <view class="stack settings-col">
            <form class="panel stack" @submit="save">
              <view class="card-head-block">
                <text class="section-kicker">PROFILE SETTINGS</text>
                <text class="title">基础资料设置</text>
              </view>

              <label class="field">
                <text>显示名称</text>
                <input v-model="name" class="input" :maxlength="30" :disabled="saving" @input="saved = false" />
                <text class="hint">支持 1–30 个字符，保存后将同步更新于个人资料页。</text>
              </label>

              <text v-if="saveError" class="error" role="alert">{{ saveError }}</text>
              <view v-else-if="saved" class="save-ok" role="status">
                <text>资料已保存并同步更新。</text>
              </view>

              <button class="btn btn-primary" form-type="submit" :disabled="saving">
                {{ saving ? '保存中…' : '保存资料' }}
              </button>
            </form>

            <view class="panel security-card stack">
              <view class="card-head-block">
                <text class="section-kicker">SESSION SECURITY</text>
                <text class="title">会话与隐私安全</text>
              </view>
              <text class="muted">当前登录令牌仅保留在内存会话中，刷新页面或退出登录后将自动清除本地会话状态，避免在公共设备上残留个人信息。</text>
              <button class="btn btn-exit" :disabled="saving" @click="leaveSession">退出登录</button>
            </view>
          </view>
        </view>
      </LoadState>
    </view>

    <view class="pc-footer">
      <text>CampusMind 校园心理健康评估中心 · 严格保护参与者的身份与隐私安全</text>
    </view>
  </view>
</template>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

.identity-top {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar-ring {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0d362d 0%, #1c6b55 70%, #c9a557 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 10px 20px -10px rgba(15, 59, 49, 0.55);
}

.avatar-letter {
  font-size: 26px;
  font-weight: 800;
  color: #ffffff;
}

.identity-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.identity-name {
  font-size: 20px;
  font-weight: 800;
  color: #13362c;
  overflow-wrap: break-word;
}

.identity-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.info-list {
  padding: 12px 14px;
  border-radius: 14px;
  background: #f5f9f6;
  border: 1px solid #e3ece6;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 13px;
}

.info-key {
  color: #657c73;
}

.info-val {
  color: #16372e;
  font-weight: 600;
}

.quick-links {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.card-head-block {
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

.hint {
  font-size: 12px;
  font-weight: 400;
  color: #677e75;
}

.save-ok {
  padding: 10px 12px;
  border-radius: 10px;
  background: #e6f5ed;
  border: 1px solid #bbe0cb;
  color: #145840;
  font-size: 14px;
  font-weight: 600;
}

.btn-exit {
  color: #8e3328;
  background: #fdf3f1;
  border-color: #eccbc5;
}

.btn-exit:hover {
  background: #fbe5e1;
}

@media (min-width: 760px) {
  .profile-grid {
    grid-template-columns: 0.88fr 1.12fr;
    gap: 20px;
    align-items: start;
  }
  .quick-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
