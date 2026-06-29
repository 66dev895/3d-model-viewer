<template>
  <div class="home">
    <div class="hero">
      <h1>3D 模型交互展示平台</h1>
      <p>上传 glTF / GLB 模型，在线预览、标注、编辑材质、截屏分享</p>
      <el-upload
        :show-file-list="false"
        :http-request="handleUpload"
        accept=".glb,.gltf"
        drag
      >
        <div class="upload-area">
          <span class="upload-icon">📦</span>
          <p>拖拽或点击上传模型文件</p>
          <span class="upload-hint">支持 .glb / .gltf 格式</span>
        </div>
      </el-upload>
    </div>

    <div class="model-grid" v-loading="store.loading">
      <h2>模型库 <span v-if="store.models.length">({{ store.models.length }})</span></h2>
      <div class="grid" v-if="store.models.length">
        <div v-for="m in store.models" :key="m.id" class="model-card" @click="$router.push(`/model/${m.id}`)">
          <div class="card-preview">
            <img v-if="m.thumbnail" :src="m.thumbnail" alt="preview" />
            <span v-else class="placeholder-preview">🧊</span>
          </div>
          <div class="card-info">
            <span class="model-name">{{ m.name }}</span>
            <span class="model-size">{{ formatSize(m.size) }}</span>
          </div>
          <el-button class="card-delete" type="danger" size="small" circle @click.stop="onDelete(m.id)">
            ✕
          </el-button>
        </div>
      </div>
      <div v-else class="empty">
        <p>还没有模型，上传第一个吧 👆</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useModelStore } from '../stores/model'

const store = useModelStore()
onMounted(() => store.fetchModels())

async function handleUpload({ file }) {
  try {
    await store.uploadModel(file)
    ElMessage.success(`"${file.name}" 上传成功`)
  } catch (e) {
    ElMessage.error('上传失败: ' + (e.response?.data?.error || e.message))
  }
}

async function onDelete(id) {
  await ElMessageBox.confirm('确定删除该模型？', '确认', { type: 'warning' })
  await store.deleteModel(id)
  ElMessage.success('已删除')
}

function formatSize(bytes) {
  if (!bytes) return ''
  return bytes > 1e6 ? (bytes / 1e6).toFixed(1) + ' MB' : (bytes / 1e3).toFixed(0) + ' KB'
}
</script>

<style lang="less" scoped>
.home { max-width: 1200px; margin: 0 auto; padding: 40px 24px; }

.hero {
  text-align: center; padding: 48px 0;
  h1 { font-size: 32px; margin-bottom: 8px; color: #fff; }
  p { color: #888; margin-bottom: 32px; }
}

.upload-area {
  padding: 40px;
  border: 2px dashed #3a3a4a;
  border-radius: 12px;
  background: #1a1a24;
  cursor: pointer;
  transition: border-color .2s;
  &:hover { border-color: #60a5fa; }
  .upload-icon { font-size: 48px; display: block; margin-bottom: 12px; }
  p { color: #ccc; }
  .upload-hint { color: #666; font-size: 12px; }
}

.model-grid {
  margin-top: 32px;
  h2 { margin-bottom: 16px; color: #fff; span { color: #888; font-weight: 400; font-size: 14px; } }
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.model-card {
  background: #1a1a24;
  border-radius: 10px;
  overflow: hidden;
  cursor: pointer;
  position: relative;
  transition: transform .2s, box-shadow .2s;
  &:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(0,0,0,.4); }
  .card-preview {
    height: 160px; background: #111118;
    display: flex; align-items: center; justify-content: center;
    img { width: 100%; height: 100%; object-fit: cover; }
    .placeholder-preview { font-size: 56px; }
  }
  .card-info {
    padding: 12px 16px;
    display: flex; justify-content: space-between; align-items: center;
    .model-name { font-weight: 600; color: #e0e0e0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 140px; }
    .model-size { color: #666; font-size: 12px; }
  }
  .card-delete {
    position: absolute; top: 8px; right: 8px; opacity: 0;
    transition: opacity .2s;
  }
  &:hover .card-delete { opacity: 1; }
}

.empty { text-align: center; padding: 60px; color: #666; }
</style>
