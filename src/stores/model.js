import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

export const useModelStore = defineStore('model', () => {
  const models = ref([])
  const loading = ref(false)

  async function fetchModels() {
    loading.value = true
    try {
      const res = await axios.get('/api/models')
      models.value = res.data
    } finally {
      loading.value = false
    }
  }

  async function uploadModel(file) {
    const fd = new FormData()
    fd.append('model', file)
    const res = await axios.post('/api/upload', fd)
    await fetchModels()
    return res.data
  }

  async function deleteModel(id) {
    await axios.delete(`/api/models/${id}`)
    await fetchModels()
  }

  return { models, loading, fetchModels, uploadModel, deleteModel }
})
