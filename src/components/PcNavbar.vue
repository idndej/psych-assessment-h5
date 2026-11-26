<script setup>
import { isDemo, leaveSession } from '../api/index.js'

const props = defineProps({
  active: { type: String, default: '' },
  crumb: { type: String, default: '' },
  backTo: { type: String, default: '' },
})

const navItems = [
  { key: 'activities', label: '评估活动', url: '/pages/activities/index' },
  { key: 'submissions', label: '提交记录', url: '/pages/submissions/index' },
  { key: 'profile', label: '个人资料', url: '/pages/profile/index' },
]

function goTab(url) {
  uni.switchTab({ url })
}

function goBack() {
  if (props.backTo) {
    uni.switchTab({ url: `/pages/${props.backTo}/index` })
    return
  }
  uni.navigateBack({
    fail: () => uni.switchTab({ url: '/pages/activities/index' }),
  })
}
</script>

<template>
  <view class="pc-navbar">
    <view class="pc-navbar-inner">
      <view class="pc-brand" @click="goTab('/pages/activities/index')">
        <view class="pc-brand-mark">
          <svg viewBox="0 0 32 32" width="22" height="22" fill="none" aria-hidden="true">
            <path d="M16 3L27 7.5V15.2C27 22.1 22.3 27.6 16 29.5C9.7 27.6 5 22.1 5 15.2V7.5L16 3Z" stroke="#e8d094" stroke-width="2" fill="rgba(232,208,148,0.14)" />
            <path d="M10.5 16.5H13.3L15 12.8L17.4 19.2L19.1 16.5H21.5" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </view>
        <view class="pc-brand-text">
          <text class="pc-brand-name">CampusMind 校园心理评估</text>
          <text class="pc-brand-sub">Mental Health Assessment Portal</text>
        </view>
      </view>

      <view class="pc-nav-links">
        <view
          v-for="item in navItems"
          :key="item.key"
          class="pc-nav-link"
          :class="{ active: active === item.key }"
          @click="goTab(item.url)"
        >
          <text>{{ item.label }}</text>
        </view>
        <view v-if="crumb" class="pc-crumb">
          <text class="pc-crumb-sep">/</text>
          <text class="pc-crumb-label">{{ crumb }}</text>
        </view>
      </view>

      <view class="pc-nav-actions">
        <button v-if="crumb" class="pc-action-ghost" @click="goBack">返回列表</button>
        <text class="pc-env-pill" :class="{ demo: isDemo }">
          {{ isDemo ? '教学演示模式' : '正式联调环境' }}
        </text>
        <button class="pc-action-exit" @click="leaveSession">退出登录</button>
      </view>
    </view>
  </view>
</template>

<style scoped>
.pc-navbar {
  display: none;
}

@media (min-width: 720px) {
  .pc-navbar {
    display: block;
    position: sticky;
    top: 0;
    z-index: 40;
    background: rgba(252, 253, 252, 0.9);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid rgba(20, 99, 78, 0.11);
    box-shadow: 0 6px 24px -18px rgba(15, 59, 49, 0.35);
  }
  .pc-navbar-inner {
    max-width: 1200px;
    margin: 0 auto;
    height: 66px;
    padding: 0 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    box-sizing: border-box;
  }
  .pc-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    flex-shrink: 0;
  }
  .pc-brand-mark {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: linear-gradient(135deg, #0e3a30 0%, #185e4b 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 14px -6px rgba(15, 59, 49, 0.55);
  }
  .pc-brand-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .pc-brand-name {
    font-size: 15px;
    font-weight: 700;
    color: #13362c;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
  .pc-brand-sub {
    display: none;
  }
  .pc-nav-links {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .pc-nav-link {
    padding: 8px 13px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    color: #465d54;
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.18s ease;
  }
  .pc-nav-link:hover {
    color: #14634e;
    background: rgba(20, 99, 78, 0.08);
  }
  .pc-nav-link.active {
    color: #ffffff;
    background: linear-gradient(135deg, #14634e 0%, #0f4b3b 100%);
    box-shadow: 0 6px 14px -6px rgba(20, 99, 78, 0.5);
  }
  .pc-crumb {
    display: none;
  }
  .pc-nav-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .pc-env-pill {
    display: none;
  }
  .pc-action-ghost,
  .pc-action-exit {
    height: 34px;
    line-height: 32px;
    padding: 0 12px;
    margin: 0;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .pc-action-ghost::after,
  .pc-action-exit::after {
    border: none;
  }
  .pc-action-ghost {
    color: #174e40;
    background: #f1f6f3;
    border: 1px solid #d1e0d7;
  }
  .pc-action-ghost:hover {
    background: #e4efe9;
  }
  .pc-action-exit {
    color: #7f382e;
    background: #fdf4f2;
    border: 1px solid #eed2cd;
  }
  .pc-action-exit:hover {
    background: #fbe7e3;
  }
}

@media (min-width: 1024px) {
  .pc-navbar-inner {
    height: 70px;
    padding: 0 28px;
    gap: 20px;
  }
  .pc-brand-name {
    font-size: 16px;
  }
  .pc-brand-sub {
    display: block;
    font-size: 11px;
    color: #6b8177;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .pc-nav-links {
    gap: 8px;
  }
  .pc-nav-link {
    padding: 9px 16px;
  }
  .pc-crumb {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: 4px;
    font-size: 14px;
    color: #6b8177;
  }
  .pc-crumb-sep {
    color: #b0c1b8;
  }
  .pc-crumb-label {
    font-weight: 600;
    color: #174c3e;
  }
  .pc-env-pill {
    display: inline-block;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    color: #14634e;
    background: #e6f2ec;
    border: 1px solid #c6e0d2;
    white-space: nowrap;
  }
  .pc-env-pill.demo {
    color: #7c5b1b;
    background: #fbf3df;
    border-color: #ead7a7;
  }
}
</style>
