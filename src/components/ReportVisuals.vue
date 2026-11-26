<script setup>
import { computed } from 'vue'

const props = defineProps({
  totalScore: { type: Number, required: true },
  resultLabel: { type: String, default: '' },
  summary: { type: String, default: '' },
  dimensions: { type: Array, default: () => [] },
})

const ringRadius = 56
const ringCircumference = 2 * Math.PI * ringRadius

const scoreScaleMax = computed(() => {
  const dimTotal = props.dimensions.reduce((sum, item) => sum + Math.max(0, Number(item.score) || 0), 0)
  const base = Math.max(100, props.totalScore, dimTotal)
  return Math.ceil(base / 10) * 10
})

const totalRatio = computed(() => {
  if (scoreScaleMax.value <= 0) return 0
  return Math.max(0.06, Math.min(1, props.totalScore / scoreScaleMax.value))
})

const ringOffset = computed(() => ringCircumference * (1 - totalRatio.value))

const dimensionMax = computed(() => {
  const maxVal = props.dimensions.reduce((max, item) => Math.max(max, Number(item.score) || 0), 0)
  if (maxVal <= 10) return 10
  if (maxVal <= 25) return 25
  if (maxVal <= 50) return 50
  return Math.max(100, Math.ceil(maxVal / 10) * 10)
})

const enrichedDimensions = computed(() => {
  const max = dimensionMax.value
  return props.dimensions.map((item) => {
    const score = Number(item.score) || 0
    const percent = Math.max(4, Math.min(100, Math.round((score / max) * 100)))
    return { name: item.name, score, percent }
  })
})

const hasRadar = computed(() => enrichedDimensions.value.length >= 3)

const radarModel = computed(() => {
  const list = enrichedDimensions.value
  if (list.length < 3) return null
  const cx = 120
  const cy = 120
  const maxR = 82
  const count = list.length
  const rings = [0.25, 0.5, 0.75, 1].map((scale) => {
    const pts = list.map((_, idx) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * idx) / count
      return `${(cx + Math.cos(angle) * maxR * scale).toFixed(1)},${(cy + Math.sin(angle) * maxR * scale).toFixed(1)}`
    })
    return pts.join(' ')
  })
  const axes = list.map((item, idx) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * idx) / count
    const x2 = cx + Math.cos(angle) * maxR
    const y2 = cy + Math.sin(angle) * maxR
    const labelR = maxR + 22
    const lx = ((cx + Math.cos(angle) * labelR) / 240) * 100
    const ly = ((cy + Math.sin(angle) * labelR) / 240) * 100
    return {
      name: item.name,
      score: item.score,
      x1: cx,
      y1: cy,
      x2: Number(x2.toFixed(1)),
      y2: Number(y2.toFixed(1)),
      lx: `${lx.toFixed(1)}%`,
      ly: `${ly.toFixed(1)}%`,
    }
  })
  const dataVertices = list.map((item, idx) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * idx) / count
    const r = Math.max(0.12, item.percent / 100) * maxR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  })
  return {
    rings,
    axes,
    dataVertices,
    polygonPoints: dataVertices.map((pt) => `${pt.x},${pt.y}`).join(' '),
  }
})
</script>

<template>
  <view class="visual-grid">
    <view class="panel score-card">
      <view class="card-head">
        <text class="section-kicker">OVERALL INDEX</text>
        <text class="badge good">{{ resultLabel }}</text>
      </view>
      <view class="gauge-wrap">
        <svg viewBox="0 0 144 144" class="gauge-svg" aria-hidden="true">
          <defs>
            <linearGradient id="reportGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#14634e" />
              <stop offset="65%" stop-color="#2a8d70" />
              <stop offset="100%" stop-color="#c9a557" />
            </linearGradient>
          </defs>
          <circle cx="72" cy="72" :r="ringRadius" class="gauge-track" />
          <circle
            cx="72"
            cy="72"
            :r="ringRadius"
            class="gauge-fill"
            stroke="url(#reportGaugeGrad)"
            :stroke-dasharray="ringCircumference"
            :stroke-dashoffset="ringOffset"
          />
        </svg>
        <view class="gauge-center">
          <text class="gauge-score">{{ totalScore }}</text>
          <text class="gauge-unit">综合得分</text>
        </view>
      </view>
      <view class="summary-box">
        <text class="summary-title">结果综合解读</text>
        <text class="muted">{{ summary }}</text>
      </view>
    </view>

    <view class="panel dim-card">
      <view class="card-head">
        <view class="stack-tight">
          <text class="section-kicker">DIMENSION ANALYSIS</text>
          <text class="title">各维度得分分布</text>
        </view>
        <text class="badge">{{ dimensions.length }} 个维度</text>
      </view>

      <view class="dim-body with-radar">
        <view v-if="hasRadar && radarModel" class="radar-box">
          <view class="radar-stage">
            <svg viewBox="0 0 240 240" class="radar-svg" aria-hidden="true">
              <polygon
                v-for="(pts, idx) in radarModel.rings"
                :key="idx"
                :points="pts"
                class="radar-ring"
              />
              <line
                v-for="(axis, idx) in radarModel.axes"
                :key="`axis-${idx}`"
                :x1="axis.x1"
                :y1="axis.y1"
                :x2="axis.x2"
                :y2="axis.y2"
                class="radar-axis"
              />
              <polygon :points="radarModel.polygonPoints" class="radar-area" />
              <circle
                v-for="(pt, idx) in radarModel.dataVertices"
                :key="`pt-${idx}`"
                :cx="pt.x"
                :cy="pt.y"
                r="4.2"
                class="radar-dot"
              />
            </svg>
            <view
              v-for="(axis, idx) in radarModel.axes"
              :key="`lbl-${idx}`"
              class="radar-label"
              :style="{ left: axis.lx, top: axis.ly }"
            >
              <text class="radar-label-name">{{ axis.name }}</text>
              <text class="radar-label-val">{{ axis.score }}分</text>
            </view>
          </view>
        </view>

        <view v-else-if="enrichedDimensions.length > 0" class="col-chart-box">
          <svg viewBox="0 0 220 176" class="col-chart-svg" aria-hidden="true">
            <defs>
              <linearGradient id="dimColGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#14634e" />
                <stop offset="100%" stop-color="#3ca484" />
              </linearGradient>
            </defs>
            <line x1="20" y1="24" x2="200" y2="24" class="col-grid" />
            <line x1="20" y1="68" x2="200" y2="68" class="col-grid" />
            <line x1="20" y1="112" x2="200" y2="112" class="col-grid" />
            <line x1="20" y1="156" x2="200" y2="156" class="col-base" />
            <g v-for="(item, idx) in enrichedDimensions" :key="`col-${item.name}`">
              <rect
                :x="enrichedDimensions.length === 1 ? 86 : 46 + idx * 82"
                :y="156 - Math.max(12, Math.round((item.percent / 100) * 124))"
                width="46"
                :height="Math.max(12, Math.round((item.percent / 100) * 124))"
                rx="8"
                fill="url(#dimColGrad)"
              />
              <circle
                :cx="(enrichedDimensions.length === 1 ? 86 : 46 + idx * 82) + 23"
                :cy="156 - Math.max(12, Math.round((item.percent / 100) * 124))"
                r="4"
                fill="#c9a557"
              />
            </g>
          </svg>
          <view class="col-labels">
            <text v-for="item in enrichedDimensions" :key="`clbl-${item.name}`" class="col-label-item">
              {{ item.name }}（{{ item.score }}）
            </text>
          </view>
        </view>

        <view class="bars-list">
          <view v-for="item in enrichedDimensions" :key="item.name" class="bar-item">
            <view class="bar-meta">
              <text class="bar-name">{{ item.name }}</text>
              <text class="bar-score">{{ item.score }} 分</text>
            </view>
            <view class="bar-track">
              <view class="bar-fill" :style="{ width: `${item.percent}%` }" />
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style scoped>
.visual-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}

@media (min-width: 760px) {
  .visual-grid {
    grid-template-columns: 0.88fr 1.32fr;
    gap: 20px;
    align-items: stretch;
  }
}

.score-card,
.dim-card {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.stack-tight {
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

.gauge-wrap {
  position: relative;
  width: 168px;
  height: 168px;
  margin: 4px auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.gauge-svg {
  width: 168px;
  height: 168px;
  transform: rotate(-90deg);
}

.gauge-track {
  fill: none;
  stroke: #e7efe9;
  stroke-width: 12;
}

.gauge-fill {
  fill: none;
  stroke-width: 12;
  stroke-linecap: round;
  transition: stroke-dashoffset 0.5s ease;
}

.gauge-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.gauge-score {
  font-size: 38px;
  font-weight: 800;
  line-height: 1.05;
  color: #123c31;
}

.gauge-unit {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 600;
  color: #5b7268;
}

.summary-box {
  padding: 14px 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f5f9f6 0%, #faf8f2 100%);
  border: 1px solid #e1ebe4;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.summary-title {
  font-size: 14px;
  font-weight: 700;
  color: #16483a;
}

.dim-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

@media (min-width: 720px) {
  .dim-body.with-radar {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    align-items: center;
    gap: 20px;
  }
}

.radar-box,
.col-chart-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
}

.col-chart-svg {
  width: 220px;
  height: 176px;
}

.col-grid {
  stroke: #e2ebe5;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}

.col-base {
  stroke: #b9ccc0;
  stroke-width: 1.5;
}

.col-labels {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 4px;
}

.col-label-item {
  font-size: 12px;
  font-weight: 600;
  color: #2f4d43;
}

.radar-stage {
  position: relative;
  width: 236px;
  height: 236px;
}

.radar-svg {
  width: 100%;
  height: 100%;
}

.radar-ring {
  fill: rgba(242, 247, 243, 0.45);
  stroke: #d7e4dc;
  stroke-width: 1;
}

.radar-axis {
  stroke: #d7e4dc;
  stroke-width: 1;
}

.radar-area {
  fill: rgba(20, 99, 78, 0.22);
  stroke: #14634e;
  stroke-width: 2.2;
}

.radar-dot {
  fill: #c9a557;
  stroke: #ffffff;
  stroke-width: 1.8;
}

.radar-label {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
  text-align: center;
  min-width: 58px;
}

.radar-label-name {
  font-size: 11px;
  font-weight: 600;
  color: #365046;
  line-height: 1.2;
}

.radar-label-val {
  font-size: 10px;
  font-weight: 700;
  color: #14634e;
}

.bars-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.bar-item {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.bar-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bar-name {
  font-size: 14px;
  font-weight: 600;
  color: #1c3a31;
}

.bar-score {
  font-size: 14px;
  font-weight: 700;
  color: #14634e;
}

.bar-track {
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: #eaf1ec;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #14634e 0%, #2a8d70 72%, #c9a557 100%);
  transition: width 0.45s ease;
}
</style>
