<template>
  <div class="model-page">
    <!-- Toolbar -->
    <div class="toolbar">
      <el-button @click="$router.push('/')" text>← 返回</el-button>
      <span class="model-title">{{ modelName }}</span>
      <div class="toolbar-actions">
        <el-button-group>
          <el-button size="small" @click="setView('front')">前</el-button>
          <el-button size="small" @click="setView('back')">后</el-button>
          <el-button size="small" @click="setView('left')">左</el-button>
          <el-button size="small" @click="setView('right')">右</el-button>
          <el-button size="small" @click="setView('top')">上</el-button>
          <el-button size="small" @click="setView('bottom')">下</el-button>
        </el-button-group>
        <el-button size="small" @click="toggleWireframe">
          {{ wireframe ? '实体' : '线框' }}
        </el-button>
        <el-button size="small" @click="captureScreenshot">📷 截屏</el-button>
        <el-button size="small" @click="copyShareLink">🔗 分享</el-button>
      </div>
    </div>

    <div class="viewer-layout">
      <!-- 3D Canvas -->
      <div class="canvas-wrap" ref="canvasWrap"></div>

      <!-- Right Sidebar -->
      <aside class="sidebar">
        <!-- Annotations -->
        <el-collapse v-model="activePanels">
          <el-collapse-item title="标注列表" name="annotations">
            <div class="anno-list">
              <div v-for="(a, i) in annotations" :key="i" class="anno-item" @click="flyToAnnotation(a)">
                <span>{{ a.text }}</span>
                <el-button size="small" type="danger" circle @click.stop="removeAnnotation(i)">✕</el-button>
              </div>
              <p v-if="!annotations.length" class="hint">点击模型表面添加标注</p>
              <el-button v-if="annotations.length" size="small" @click="exportAnnotations">导出标注</el-button>
            </div>
          </el-collapse-item>

          <!-- Material Editor -->
          <el-collapse-item title="材质编辑" name="material">
            <div class="mat-editor" v-if="selectedMesh">
              <p class="mat-name">{{ selectedMesh }}</p>
              <label>颜色 <input type="color" v-model="matColor" @input="updateMaterial" /></label>
              <label>金属度 <input type="range" min="0" max="1" step="0.01" v-model="matMetalness" @input="updateMaterial" /></label>
              <label>粗糙度 <input type="range" min="0" max="1" step="0.01" v-model="matRoughness" @input="updateMaterial" /></label>
              <div class="presets">
                <span v-for="p in presets" :key="p.name" class="preset-dot"
                  :style="{background: p.color}" :title="p.name" @click="applyPreset(p)"></span>
              </div>
            </div>
            <p v-else class="hint">点击模型部件选择编辑</p>
          </el-collapse-item>
        </el-collapse>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'

const route = useRoute()
const modelId = route.params.id
const modelName = ref('')
const canvasWrap = ref(null)
const activePanels = ref(['annotations', 'material'])
const annotations = ref([])
const wireframe = ref(false)
const selectedMesh = ref('')
const matColor = ref('#ffffff')
const matMetalness = ref(0.1)
const matRoughness = ref(0.5)

const presets = [
  { name: '塑料', color: '#e0e0e0', metalness: 0, roughness: 0.4 },
  { name: '金属', color: '#c0c0c0', metalness: 1, roughness: 0.3 },
  { name: '黄金', color: '#ffd700', metalness: 1, roughness: 0.2 },
  { name: '陶瓷', color: '#ffffff', metalness: 0.05, roughness: 0.1 },
  { name: '橡胶', color: '#333333', metalness: 0, roughness: 0.9 },
]

// Three.js globals
let scene, camera, renderer, labelRenderer, controls, modelGroup
let animationId

onMounted(async () => {
  await nextTick()
  initThree()
  loadModel()
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId)
  window.removeEventListener('resize', onResize)
  renderer?.dispose()
  labelRenderer?.domElement?.remove()
})

function initThree() {
  const wrap = canvasWrap.value
  if (!wrap) return

  // Scene
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#1a1a24')
  scene.fog = new THREE.Fog('#1a1a24', 5, 40)

  // Camera
  camera = new THREE.PerspectiveCamera(50, wrap.clientWidth / wrap.clientHeight, 0.1, 100)
  camera.position.set(5, 3, 5)

  // Lights
  scene.add(new THREE.AmbientLight('#ffffff', 1.2))
  const key = new THREE.DirectionalLight('#ffffff', 3)
  key.position.set(5, 10, 5)
  scene.add(key)
  const fill = new THREE.DirectionalLight('#60a5fa', 1)
  fill.position.set(-3, 1, -3)
  scene.add(fill)

  // Grid
  const grid = new THREE.GridHelper(10, 20, '#333344', '#222233')
  scene.add(grid)

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(wrap.clientWidth, wrap.clientHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  wrap.appendChild(renderer.domElement)

  // Label renderer
  labelRenderer = new CSS2DRenderer()
  labelRenderer.setSize(wrap.clientWidth, wrap.clientHeight)
  labelRenderer.domElement.style.position = 'absolute'
  labelRenderer.domElement.style.top = '0'
  labelRenderer.domElement.style.pointerEvents = 'none'
  wrap.appendChild(labelRenderer.domElement)

  // Controls
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.target.set(0, 1, 0)

  // Click handler for annotation & mesh selection
  const raycaster = new THREE.Raycaster()
  renderer.domElement.addEventListener('click', (e) => {
    const rect = renderer.domElement.getBoundingClientRect()
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    )

    if (e.shiftKey && modelGroup) {
      // Shift+Click = add annotation
      raycaster.setFromCamera(mouse, camera)
      const hits = raycaster.intersectObject(modelGroup, true)
      if (hits.length) {
        const pos = hits[0].point.clone()
        promptAndAddAnnotation(pos)
      }
    } else if (modelGroup) {
      // Regular click = select mesh
      raycaster.setFromCamera(mouse, camera)
      const hits = raycaster.intersectObject(modelGroup, true)
      if (hits.length) {
        const obj = hits[0].object
        if (obj.material && obj.material.isMeshStandardMaterial) {
          selectMesh(obj)
        }
      }
    }
  })

  animate()
}

function animate() {
  animationId = requestAnimationFrame(animate)
  controls?.update()
  renderer?.render(scene, camera)
  labelRenderer?.render(scene, camera)
}

async function loadModel() {
  try {
    const res = await fetch(`/uploads/${modelId}`)
    if (!res.ok) throw new Error('模型未找到')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)

    const loader = new GLTFLoader()
    loader.load(url, (gltf) => {
      modelGroup = gltf.scene

      // Center model
      const box = new THREE.Box3().setFromObject(modelGroup)
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      modelGroup.position.sub(center)
      const scale = 4 / maxDim
      modelGroup.scale.setScalar(scale)

      // Enable shadows
      modelGroup.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })

      scene.add(modelGroup)
      controls.target.set(0, size.y * scale / 2, 0)
      controls.update()

      modelName.value = decodeURIComponent(modelId)
      URL.revokeObjectURL(url)
    }, undefined, (err) => {
      console.error('Load error:', err)
      ElMessage.error('模型加载失败: ' + err.message)
    })
  } catch (e) {
    ElMessage.error('加载失败: ' + e.message)
  }
}

function promptAndAddAnnotation(pos) {
  const text = prompt('输入标注文字:')
  if (!text) return
  addAnnotation(pos, text)
}

function addAnnotation(pos, text) {
  const div = document.createElement('div')
  div.textContent = text
  div.style.cssText = 'background:#1a1a24;color:#fff;padding:4px 10px;border-radius:6px;font-size:12px;border:1px solid #60a5fa;pointer-events:auto;cursor:pointer;white-space:nowrap;'
  const label = new CSS2DObject(div)
  label.position.copy(pos)
  label.userData = { text, pos: pos.clone() }
  scene.add(label)
  annotations.value.push({ text, x: pos.x, y: pos.y, z: pos.z })
  ElMessage.success('标注已添加 (Shift+点击添加标注)')
}

function removeAnnotation(i) {
  const a = annotations.value[i]
  // Remove the CSS2D object from scene
  scene.children
    .filter(c => c.isCSS2DObject && c.userData?.text === a.text)
    .forEach(c => scene.remove(c))
  annotations.value.splice(i, 1)
}

function flyToAnnotation(a) {
  const target = new THREE.Vector3(a.x, a.y, a.z)
  controls.target.copy(target)
  controls.update()
}

function selectMesh(mesh) {
  selectedMesh.value = mesh.name || mesh.uuid.slice(0, 8)
  matColor.value = '#' + mesh.material.color.getHexString()
  matMetalness.value = mesh.material.metalness
  matRoughness.value = mesh.material.roughness
}

function updateMaterial() {
  if (!modelGroup) return
  modelGroup.traverse((child) => {
    if (child.isMesh && (child.name || child.uuid.slice(0,8)) === selectedMesh.value) {
      child.material.color.set(matColor.value)
      child.material.metalness = Number(matMetalness.value)
      child.material.roughness = Number(matRoughness.value)
    }
  })
}

function applyPreset(p) {
  matColor.value = p.color
  matMetalness.value = p.metalness
  matRoughness.value = p.roughness
  updateMaterial()
}

function toggleWireframe() {
  wireframe.value = !wireframe.value
  if (!modelGroup) return
  modelGroup.traverse((child) => {
    if (child.isMesh) child.material.wireframe = wireframe.value
  })
}

function setView(dir) {
  const positions = {
    front: [0, 0, 5], back: [0, 0, -5], left: [-5, 0, 0],
    right: [5, 0, 0], top: [0, 5, 0], bottom: [0, -5, 0]
  }
  const [x, y, z] = positions[dir]
  camera.position.set(x, y, z)
  controls.target.set(0, 0, 0)
  controls.update()
}

function captureScreenshot() {
  renderer.render(scene, camera)
  const link = document.createElement('a')
  link.download = 'screenshot.png'
  link.href = renderer.domElement.toDataURL('image/png')
  link.click()
  ElMessage.success('截屏已下载')
}

function copyShareLink() {
  const params = new URLSearchParams()
  params.set('cam', camera.position.toArray().join(','))
  params.set('target', controls.target.toArray().join(','))
  const url = `${location.origin}/model/${modelId}?${params}`
  navigator.clipboard.writeText(url).then(() => ElMessage.success('分享链接已复制'))
}

function exportAnnotations() {
  const json = JSON.stringify(annotations.value, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = 'annotations.json'
  link.href = URL.createObjectURL(blob)
  link.click()
}

function onResize() {
  const wrap = canvasWrap.value
  if (!wrap) return
  const w = wrap.clientWidth, h = wrap.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
  labelRenderer.setSize(w, h)
}
</script>

<style lang="less" scoped>
.model-page { height: calc(100vh - 56px); display: flex; flex-direction: column; }

.toolbar {
  display: flex; align-items: center; gap: 8px;
  padding: 0 12px; height: 44px; background: #1a1a24; border-bottom: 1px solid #2a2a3a;
  .model-title { font-weight: 600; color: #fff; flex: 1; }
  .toolbar-actions { display: flex; gap: 4px; }
  .el-button { color: #ccc; }
}

.viewer-layout { display: flex; flex: 1; overflow: hidden; }

.canvas-wrap {
  flex: 1; position: relative; background: #111;
  min-width: 0;
}

.sidebar {
  width: 280px; background: #1a1a24; border-left: 1px solid #2a2a3a;
  overflow-y: auto; padding: 8px;
  :deep(.el-collapse) {
    border: none;
    .el-collapse-item__header {
      background: #1a1a24; color: #ccc; border: none; padding: 4px 8px; font-weight: 600;
    }
    .el-collapse-item__wrap { background: #1a1a24; border: none; }
    .el-collapse-item__content { padding: 8px; }
  }
}

.anno-list {
  .anno-item {
    display: flex; justify-content: space-between; align-items: center;
    padding: 6px 8px; margin-bottom: 4px; background: #222233; border-radius: 6px; cursor: pointer;
    &:hover { background: #2a2a3a; }
    span { font-size: 13px; }
  }
  .hint { color: #666; font-size: 12px; }
}

.mat-editor {
  label {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 8px; font-size: 12px; color: #888;
    input[type=range] { width: 120px; }
  }
  .mat-name { color: #60a5fa; font-weight: 600; margin-bottom: 12px; }
  .presets { display: flex; gap: 8px; margin-top: 12px; }
  .preset-dot { width: 24px; height: 24px; border-radius: 50%; cursor: pointer; border: 2px solid #333; transition: transform .15s; &:hover { transform: scale(1.2); } }
}

.hint { color: #666; font-size: 12px; margin-top: 8px; }

.el-button--small { font-size: 12px; }
</style>
