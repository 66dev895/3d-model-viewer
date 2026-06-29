import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import ModelView from '../views/ModelView.vue'

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/model/:id', name: 'model', component: ModelView, props: true }
]

export default createRouter({ history: createWebHistory(), routes })
