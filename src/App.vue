<template>
  <div id="app-shell">
    <header class="app-header">
      <router-link to="/" class="logo">🏗️ 3D模型展示平台</router-link>
      <nav>
        <router-link to="/">模型库</router-link>
        <span class="nav-hint">| 上传 · 预览 · 标注 · 分享</span>
      </nav>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>

<style lang="less" scoped>
#app-shell {
  min-height: 100vh;
  background: #0f0f14;
  color: #e0e0e0;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 56px;
  background: #1a1a24;
  border-bottom: 1px solid #2a2a3a;

  .logo {
    font-size: 18px;
    font-weight: 700;
    color: #60a5fa;
    text-decoration: none;
  }

  nav {
    display: flex;
    align-items: center;
    gap: 16px;
    a { color: #ccc; text-decoration: none; &:hover { color: #60a5fa; } }
    .nav-hint { color: #666; font-size: 12px; }
  }
}
</style>
