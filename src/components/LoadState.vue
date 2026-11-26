<script setup>
defineProps({ busy: Boolean, error: String })
defineEmits(['retry'])
</script>

<template>
  <view v-if="busy" class="panel load-box" role="status">
    <view class="spinner" aria-hidden="true" />
    <text class="muted">正在加载页面数据…</text>
  </view>
  <view v-else-if="error" class="panel stack">
    <text class="error" role="alert">{{ error }}</text>
    <button class="btn btn-secondary" @click="$emit('retry')">重新加载</button>
  </view>
  <slot v-else />
</template>

<style scoped>
.load-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 120px;
}

.spinner {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2.5px solid #d5e4dc;
  border-top-color: #14634e;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
