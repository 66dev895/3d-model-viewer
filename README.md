# 🏗️ 3D模型交互展示平台

> Vue3 + Three.js + Node.js — glTF/GLB 模型在线预览、标注、材质编辑与分享

## 功能

- 📦 **模型上传** — 支持 glTF / GLB 拖拽上传
- 🔍 **3D 预览** — Orbit 旋转/缩放/平移，6个标准视角一键切换
- 🏷️ **标注系统** — Shift+点击模型表面添加标注，标注列表管理，导出 JSON
- 🎨 **材质编辑** — 点击模型部件，调整颜色/金属度/粗糙度，5种预设材质
- 📷 **截屏** — 一键导出当前视图 PNG
- 🔗 **分享** — 复制含相机参数的分享链接
- 🔲 **线框模式** — 线框/实体切换

## 技术栈

| 层 | 技术 |
|---|------|
| 前端框架 | Vue 3 (Composition API) |
| 状态管理 | Pinia |
| 路由 | Vue Router 4 |
| 3D 渲染 | Three.js (GLTFLoader, OrbitControls, CSS2DRenderer) |
| UI 组件 | Element Plus |
| 样式 | Less |
| 构建 | Vite |
| 后端 | Express + Multer |

## 快速启动

```bash
# 1. 安装前端依赖
npm install

# 2. 安装后端依赖
cd server && npm install && cd ..

# 3. 启动后端 (端口 3005)
npm run server

# 4. 启动前端 (端口 3004)
npm run dev
```

打开 http://localhost:3004

## 使用说明

1. 首页拖拽或点击上传 .glb/.gltf 模型文件
2. 点击模型卡片进入预览页
3. **Shift+点击** 模型表面添加标注
4. **直接点击** 模型部件选中进行材质编辑
5. 右侧面板管理标注和材质
6. 工具栏按钮：视角切换 / 线框模式 / 截屏 / 分享
