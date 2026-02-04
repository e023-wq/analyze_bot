<script setup>
import { ref, reactive, onUnmounted } from 'vue'

const config = reactive({
  fileName: 'PragPlayAnalyze-2026-02-04.txt',
  startTime: '00:00:00',
  endTime: '23:59:59',
  targetHand: 8
})

const results = ref(null)
const isAutoRunning = ref(false) // 记录是否正在自动运行
let timer = null // 定时器引用

const handleAnalyze = async () => {
  const pureConfig = JSON.parse(JSON.stringify(config))
  const response = await window.api.startAnalysis({ config: pureConfig, targetTable: 'ALL' })
  if (response.success) {
    results.value = response.data
  } else {
    // 如果报错了，自动停止定时器
    if (isAutoRunning.value) toggleAutoRun()
    alert('错误: ' + response.error)
  }
}

// 切换自动运行状态
const toggleAutoRun = () => {
  isAutoRunning.value = !isAutoRunning.value
  
  if (isAutoRunning.value) {
    handleAnalyze() // 立即执行一次
    timer = setInterval(handleAnalyze, 3000) // 每 3 秒自动刷新一次 (可根据需要调整时间)
  } else {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

const clearResults = () => {
  // 如果正在监控，建议先停止
  if (isAutoRunning.value) {
    toggleAutoRun()
  }
  results.value = null
}

// 组件卸载时（比如关闭窗口前）强制清除定时器
onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="app-container">
    <div class="card">
      <h1 class="title">第 {{ config.targetHand }} 手方向分析</h1>

      <div class="config-section">
        <!-- 第二行：目标手数、开始时间、结束时间（三列并排） -->
        <div class="form-row">
          <div class="form-group">
            <label>目标手数</label>
            <input type="number" v-model.number="config.targetHand" min="1" />
          </div>

          <!-- <div class="form-group">
            <label>目标手数 (已固定)</label>
            <input type="number" v-model.number="config.targetHand" disabled />
          </div> -->
          <div class="form-group">
            <label>开始时间</label>
            <input type="time" step="1" v-model="config.startTime" />
          </div>
          <div class="form-group">
            <label>结束时间</label>
            <input type="time" step="1" v-model="config.endTime" />
          </div>
        </div>
      </div>

      <div class="action-area">
        <button 
          @click="toggleAutoRun" 
          class="analyze-btn" 
          :class="{ 'running': isAutoRunning }"
        >
          <span class="btn-icon">{{ isAutoRunning ? '📡' : '🚀' }}</span>
          {{ isAutoRunning ? '正在实时监控 (每3秒刷新)...' : '开始实时分析' }}
        </button>
        
        <!-- 新增清空按钮 -->
        <button @click="clearResults" class="clear-btn" v-if="results">
          <span class="btn-icon">🗑️</span> 清空当前结果
        </button>
      </div>

      <div v-if="results" class="results-section">
        <div class="advice-card" :class="results.summary.Player > results.summary.Banker ? 'advice-p' : 'advice-b'">
          <h3>💡 建议下注: 
            {{ results.summary.Player > results.summary.Banker ? 'Player (闲)' : 'Banker (庄)' }}
          </h3>
          <p>胜率占优: {{ results.summary.Player > results.summary.Banker ? results.pRate : results.bRate }}%</p>
        </div>

        <div class="stats-bar">
          <div class="stat-box">闲: {{ results.summary.Player }} ({{ results.pRate }}%)</div>
          <div class="stat-box">庄: {{ results.summary.Banker }} ({{ results.bRate }}%)</div>
          <div class="stat-box">和: {{ results.summary.Tie }} ({{ results.tRate }}%)</div>
        </div>

        <div class="table-list">
          <div v-for="item in results.tableResults" :key="item.tableId" class="table-item">
            <!-- 主要显示名字，ID 缩小放在旁边 -->
            <span class="t-name-wrapper">
              <span class="t-name">{{ item.tableName }}</span>
              <span class="t-id-small">#{{ item.tableId }}</span>
            </span>
            
            <span class="t-time">{{ item.time }}</span>
            <span class="t-res" :class="item.result">{{ item.result }}</span>
            
            <span class="t-tag">
              <span v-if="item.isBacktracked" class="backtrack-tag">数据不足，使用上条记录</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
/* 1. 基础布局适配 */
body, html {
  margin: 0; padding: 0;
  background-color: #121212; color: #e0e0e0;
  font-family: 'Segoe UI', sans-serif;
}

.app-container {
  display: flex; justify-content: center;
  align-items: flex-start; min-height: 100vh;
  padding: 20px; box-sizing: border-box;
}

.card {
  background-color: #1e1e1e; 
  padding: 1.5rem;
  border-radius: 12px; 
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  width: 100%; 
  max-width: 800px;
  display: flex; 
  flex-direction: column;
  max-height: 95vh;
}

/* 2. 顶部配置区 (紧凑型) */
.title {
  font-size: 1.2rem; text-align: center;
  margin-bottom: 1rem; color: #fff;
}

.config-section {
  display: flex; flex-direction: column; gap: 10px;
  background: rgba(255, 255, 255, 0.03);
  padding: 12px; border-radius: 8px; border: 1px solid #333;
}

.form-row {
  display: grid; grid-template-columns: 1fr 1.2fr 1.2fr; gap: 10px;
}

.form-group { display: flex; flex-direction: column; gap: 4px; }
.full-width { grid-column: span 3; }

label {
  font-size: 0.7rem; color: #888;
  text-transform: uppercase; font-weight: bold;
}

input {
  background-color: #252525; border: 1px solid #444;
  color: #fff; padding: 6px 10px; border-radius: 6px;
  font-size: 0.9rem; transition: border-color 0.2s;
}

input:focus { outline: none; border-color: #3d5afe; }

/* 3. 按钮样式 */
.analyze-btn {
  width: 100%; padding: 12px; margin-top: 10px;
  background: linear-gradient(135deg, #3d5afe 0%, #304ffe 100%);
  color: white; border: none; border-radius: 8px;
  cursor: pointer; font-weight: bold;
  display: flex; justify-content: center; align-items: center; gap: 8px;
  transition: all 0.3s;
}

.analyze-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }

/* 4. 结果展示区 (核心优化) */
.results-section {
  flex: 1; display: flex; flex-direction: column;
  margin-top: 15px; min-height: 0; /* 允许内部滚动 */
}

.advice-card {
  padding: 12px; border-radius: 8px; text-align: center;
  border: 2px solid #444; margin-bottom: 10px;
}
.advice-p { border-color: #4caf50; background: rgba(76, 175, 80, 0.1); }
.advice-b { border-color: #f44336; background: rgba(244, 67, 54, 0.1); }

.stats-bar { display: flex; gap: 10px; margin-bottom: 10px; }
.stat-box {
  flex: 1; text-align: center; padding: 6px;
  background: #252525; border-radius: 6px; font-size: 0.85rem;
}

/* 5. 成绩列表 (整齐排列) */
.table-list {
  flex: 1; overflow-y: auto;
  border: 1px solid #333; border-radius: 6px; background: #1a1a1a;
}

.table-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 10px 20px; border-bottom: 1px solid #2a2a2a;
}

.t-name-wrapper {
  flex: 0 0 220px; /* 增加宽度以容纳长名字 */
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.t-name {
  font-weight: bold;
  color: #fff;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis; /* 名字太长显示省略号 */
}

.t-id-small {
  font-size: 0.7rem;
  color: #666;
  margin-top: 2px;
}
.tid { flex: 0 0 70px; font-weight: bold; }
/* .t-time { flex: 1; text-align: center; color: #888; font-family: monospace; }
.t-res { flex: 0 0 100px; text-align: center; font-weight: bold; }
.t-tag { flex: 0 0 150px; text-align: right; } */

.t-time { flex: 1; text-align: center; }
.t-res { flex: 0 0 80px; }
.t-tag { flex: 0 0 150px; }

.backtrack-tag {
  font-size: 0.65rem; background: #ff9800; color: #000;
  padding: 2px 5px; border-radius: 4px; font-weight: bold;
}

/* 结果颜色 */
.Player { color: #4caf50; }
.Banker { color: #f44336; }
.Tie { color: #ffeb3b; }

/* 滚动条美化 */
.table-list::-webkit-scrollbar { width: 6px; }
.table-list::-webkit-scrollbar-thumb { background: #444; border-radius: 3px; }

/* 基础按钮样式保持不变，增加一个 .running 类 */
.analyze-btn.running {
  background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%); /* 变成绿色 */
  box-shadow: 0 4px 15px rgba(76, 175, 80, 0.3);
}

.analyze-btn.running:hover {
  background: linear-gradient(135deg, #66bb6a 0%, #4caf50 100%);
}

/* 可选：给图标加个简单的闪烁动画，更有“监控”感 */
@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

.running .btn-icon {
  animation: pulse 1.5s infinite;
}

.action-area {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.clear-btn {
  width: 100%;
  padding: 8px;
  background: transparent;
  color: #888;
  border: 1px solid #444;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.85rem;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  border-color: #666;
}

.clear-btn .btn-icon {
  font-size: 1rem;
}
</style>