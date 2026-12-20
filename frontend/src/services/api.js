import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL.replace(/\/+$/, '')}/api`,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function checkHealth() {
  const { data } = await api.get('/health');
  return data;
}

export async function getStudents(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
  const { data } = await api.get('/students', { params: cleanParams });
  return data;
}

export async function getStats() {
  const { data } = await api.get('/students/stats');
  return data;
}

export async function getStudentById(id) {
  const { data } = await api.get(`/students/${id}`);
  return data;
}

export async function createStudent(payload) {
  const { data } = await api.post('/students', payload);
  return data;
}

export async function updateStudent(id, payload) {
  const { data } = await api.put(`/students/${id}`, payload);
  return data;
}

export async function deleteStudent(id) {
  const { data } = await api.delete(`/students/${id}`);
  return data;
}

export async function bulkDeleteStudents(ids) {
  const { data } = await api.post('/students/bulk-delete', { ids });
  return data;
}

export async function bulkPromoteStudents(ids) {
  const { data } = await api.post('/students/bulk-promote', { ids });
  return data;
}

export default api;
