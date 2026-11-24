<script setup>
defineProps({ busy: Boolean, error: String })
defineEmits(['retry'])
</script>

<template>
  <view v-if="busy" class="panel muted" role="status">加载中…</view>
  <view v-else-if="error" class="panel stack">
    <text class="error" role="alert">{{ error }}</text>
    <button class="btn btn-secondary" @click="$emit('retry')">重新加载</button>
  </view>
  <slot v-else />
</template>
