<script setup>
import { isDemo } from '../api/index.js'
</script>

<template>
  <view v-if="isDemo" class="demo-note">教学演示 · 使用模拟数据，请勿输入真实个人信息</view>
</template>
