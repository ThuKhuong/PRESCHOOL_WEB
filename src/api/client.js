import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const login = async (email, password) => {
  const res = await api.post('/auth/login', { email, password })
  return res.data
}

// Teacher endpoints
export const teacherAssignedClassrooms = async () => {
  const res = await api.get('/teacher/assigned-classrooms')
  return res.data
}

export const teacherTodayTasks = async () => {
  const res = await api.get('/teacher/today-tasks')
  return res.data
}

export const teacherMarkAttendance = async (payload) => {
  const res = await api.post('/teacher/attendance/mark', payload)
  return res.data
}

export const teacherMarkAllAttendance = async ({ classroom_id, status }) => {
  const res = await api.post('/teacher/attendance/mark-all', { classroom_id, status })
  return res.data
}

export const teacherRoster = async ({ classroom_id, q = '' }) => {
  const res = await api.get(`/teacher/roster/${classroom_id}`, { params: { q } })
  return res.data
}

export const teacherChildDetail = async ({ classroom_id, child_id }) => {
  const res = await api.get(`/teacher/roster/${classroom_id}/child/${child_id}`)
  return res.data
}

export const teacherAttendanceList = async ({ classroom_id, date }) => {
  const res = await api.get(`/teacher/attendance/${classroom_id}`, { params: { date } })
  return res.data
}

export const teacherUploadProof = async ({ image_base64 }) => {
  const res = await api.post('/teacher/attendance/upload-proof', { image_base64 })
  return res.data
}

// Activities
export const teacherCreateActivityPlan = async (payload) => {
  const res = await api.post('/teacher/activities', payload)
  return res.data
}

export const teacherUpdateActivityPlan = async (id, payload) => {
  const res = await api.put(`/teacher/activities/${id}`, payload)
  return res.data
}

export const teacherListActivities = async ({ classroom_id, from_date, to_date }) => {
  const res = await api.get('/teacher/activities', { params: { classroom_id, from_date, to_date } })
  return res.data
}

export const teacherGetActivityParticipation = async (id) => {
  const res = await api.get(`/teacher/activities/${id}/participation`)
  return res.data
}

export const teacherSetActivityParticipation = async (id, entries) => {
  const res = await api.post(`/teacher/activities/${id}/participation`, { entries })
  return res.data
}

export const teacherUploadActivityPhoto = async (id, image_base64) => {
  const res = await api.post(`/teacher/activities/${id}/upload-photo`, { image_base64 })
  return res.data
}

export const teacherListActivityPhotos = async (id) => {
  const res = await api.get(`/teacher/activities/${id}/photos`)
  return res.data
}

// Notifications
export const teacherSendNotifications = async ({ classroom_id, child_ids, parent_ids, title, body, send_email, schedule_at }) => {
  const payload = { classroom_id, child_ids, parent_ids, title, body, send_email, schedule_at }
  const res = await api.post('/teacher/notifications/send', payload)
  return res.data
}

export const fetchUsers = async ({ page = 1, limit = 10, role }) => {
  const res = await api.get('/users', { params: { page, limit, role } })
  return res.data
}

export const getUser = async (id) => {
  const res = await api.get(`/users/${id}`)
  return res.data
}

export const createUser = async (payload) => {
  const res = await api.post('/users', payload)
  return res.data
}

export const updateUser = async (id, payload) => {
  const res = await api.put(`/users/${id}`, payload)
  return res.data
}

export const disableUser = async (id) => {
  const res = await api.delete(`/users/${id}`)
  return res.data
}

export const deleteUserHard = async (id) => {
  const res = await api.delete(`/users/${id}`, { params: { hard: true } })
  return res.data
}

export const setUserStatus = async (id, status) => {
  const res = await api.put(`/users/${id}`, { status })
  return res.data
}

// Assets
export const fetchAssets = async ({ page = 1, limit = 10, category, status } = {}) => {
  const res = await api.get('/assets', { params: { page, limit, category, status } })
  return res.data
}

export const getAsset = async (id) => {
  const res = await api.get(`/assets/${id}`)
  return res.data
}

export const createAsset = async (payload) => {
  const res = await api.post('/assets', payload)
  return res.data
}

export const updateAsset = async (id, payload) => {
  const res = await api.put(`/assets/${id}`, payload)
  return res.data
}

export const deleteAsset = async (id) => {
  const res = await api.delete(`/assets/${id}`)
  return res.data
}

export const fetchAssetCategories = async () => {
  const res = await api.get('/assets/categories')
  return res.data
}

// Asset allocations
export const fetchAllocations = async ({ asset_id, classroom_id } = {}) => {
  const res = await api.get('/asset-allocations', { params: { asset_id, classroom_id } })
  return res.data
}

export const createAllocation = async (payload) => {
  const res = await api.post('/asset-allocations', payload)
  return res.data
}

export const updateAllocation = async (id, payload) => {
  const res = await api.put(`/asset-allocations/${id}`, payload)
  return res.data
}

export const deleteAllocation = async (id) => {
  const res = await api.delete(`/asset-allocations/${id}`)
  return res.data
}

// Maintenance
export const fetchMaintenance = async ({ asset_id } = {}) => {
  const res = await api.get('/maintenance', { params: { asset_id } })
  return res.data
}

export const createMaintenance = async (payload) => {
  const res = await api.post('/maintenance', payload)
  return res.data
}

export const updateMaintenance = async (id, payload) => {
  const res = await api.put(`/maintenance/${id}`, payload)
  return res.data
}

export const deleteMaintenance = async (id) => {
  const res = await api.delete(`/maintenance/${id}`)
  return res.data
}

// Classrooms
export const fetchClassrooms = async ({ grade, school_year } = {}) => {
  const res = await api.get('/classrooms', { params: { grade, school_year } })
  return res.data
}

export const fetchSchoolYears = async () => {
  const res = await api.get('/classrooms/years')
  return res.data
}

export const createClassroom = async (payload) => {
  const res = await api.post('/classrooms', payload)
  return res.data
}

export const updateClassroom = async (id, payload) => {
  const res = await api.put(`/classrooms/${id}`, payload)
  return res.data
}

export const deleteClassroom = async (id) => {
  const res = await api.delete(`/classrooms/${id}`)
  return res.data
}

export default api

// Backups
export const fetchBackups = async () => {
  const res = await api.get('/backups')
  return res.data
}

export const requestBackup = async ({ name } = {}) => {
  const res = await api.post('/backups', { name })
  return res.data
}

export const deleteBackup = async (id) => {
  const res = await api.delete(`/backups/${id}`)
  return res.data
}

export const downloadBackup = async (id) => {
  const res = await api.get(`/backups/${id}/download`, { responseType: 'blob' })
  return res.data // Blob
}

export const restoreBackup = async (id, { tables } = {}) => {
  const res = await api.post(`/backups/${id}/restore`, { tables })
  return res.data
}

// Reports
export const fetchReportSummary = async () => {
  const res = await api.get('/reports/summary')
  return res.data
}