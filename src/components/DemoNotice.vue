<script setup>
import { isDemo } from '../api/index.js'
</script>

<template>
  <view v-if="isDemo" class="demo-note">
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" style="flex-shrink: 0" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="#9e7a2b" stroke-width="1.6" />
      <path d="M10 6V10.5M10 13.5V14" stroke="#9e7a2b" stroke-width="1.8" stroke-linecap="round" />
    </svg>
    <text>教学演示环境 · 当前使用本地模拟数据，请勿输入真实个人信息</text>
  </view>
</template>
