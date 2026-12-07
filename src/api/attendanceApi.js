import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 8000,
});

export default {
  getActiveStaff() {
    return apiClient.get('/staff');
  },
  getMonthlyLogs(year, month) {
    return apiClient.get('', { params: { year, month } });
  },
  saveAttendance(payload) {
    return apiClient.post('', payload);
  },
  clearAttendance(staffId, logDate, shift) {
    return apiClient.delete('', {
      params: { staffId, logDate, shift },
    });
  },
};