<template>
  <div class="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-20">
    <header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
      <div>
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900">House Help Tracker</h1>
        <p class="text-xs sm:text-sm text-slate-500">Default is Present. Tap any cell to log Leave or Off by Me</p>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
        <button
          @click="resetTodayToPresent"
          :disabled="savingBulk"
          class="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition active:scale-98 disabled:opacity-50"
        >
          {{ savingBulk ? 'Saving...' : 'Reset Today Present' }}
        </button>

        <div class="flex items-center justify-between sm:justify-start bg-white border border-slate-200 rounded-lg shadow-xs">
          <button
            @click="changeMonth(-1)"
            class="px-3.5 py-2 sm:py-1.5 text-slate-600 hover:bg-slate-100 rounded-l-lg font-bold active:bg-slate-200"
          >
            Prev
          </button>
          <span class="px-3 py-2 sm:py-1.5 text-sm font-semibold min-w-[125px] text-center">
            {{ formattedMonthYear }}
          </span>
          <button
            @click="changeMonth(1)"
            class="px-3.5 py-2 sm:py-1.5 text-slate-600 hover:bg-slate-100 rounded-r-lg font-bold active:bg-slate-200"
          >
            Next
          </button>
        </div>
      </div>
    </header>

    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 mb-4">
      <span class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-emerald-500 inline-block"></span> Present (Default)
      </span>
      <span class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-rose-500 inline-block"></span> Leave (By Helper)
      </span>
      <span class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-sm bg-sky-500 inline-block"></span> Off Given By Me
      </span>
      <span v-if="syncStatus" class="ml-auto text-slate-400 italic">{{ syncStatus }}</span>
    </div>

    <div
      v-if="errorMessage"
      class="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm"
    >
      {{ errorMessage }}
    </div>

    <div v-if="loading" class="text-center py-12 text-slate-500">
      Loading attendance records...
    </div>

    <template v-else>
      <SummaryCards
        :staff-list="staffList"
        :attendance-map="attendanceMap"
        :year="currentYear"
        :month="currentMonth"
      />
      <AttendanceGrid
        :year="currentYear"
        :month="currentMonth"
        :staff-list="staffList"
        :attendance-map="attendanceMap"
        :recent-key="recentKey"
        @update-status="handleStatusUpdate"
      />
    </template>

    <!-- Floating Undo Toast -->
    <div
      v-if="undoToast"
      class="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-6 sm:w-96 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-3 border border-slate-700"
    >
      <div class="min-w-0 text-xs">
        <div class="font-semibold text-amber-300 truncate">{{ undoToast.title }}</div>
        <div class="text-slate-300 truncate">{{ undoToast.detail }}</div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button
          @click="triggerUndo"
          class="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs active:scale-95 transition"
        >
          Undo
        </button>
        <button
          @click="dismissUndoToast"
          class="px-1.5 py-1 text-slate-400 hover:text-white text-xs font-bold"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import attendanceApi from './api/attendanceApi';
import SummaryCards from './components/SummaryCards.vue';
import AttendanceGrid from './components/AttendanceGrid.vue';

const now = new Date();
const currentYear = ref(now.getFullYear());
const currentMonth = ref(now.getMonth() + 1);

const staffList = ref([]);
const attendanceMap = ref({});
const loading = ref(true);
const savingBulk = ref(false);
const errorMessage = ref('');
const syncStatus = ref('');

const recentKey = ref('');
const undoToast = ref(null);
let undoTimer = null;
let highlightTimer = null;

const pendingCellRequests = new Map();

const STATUS_LABELS = {
  PRESENT: 'Present',
  UNPLANNED_LEAVE: 'Leave',
  PAID_OFF_BY_ME: 'Off (Me)',
};

const formatStatus = (status) => STATUS_LABELS[status || 'PRESENT'] || 'Present';

const formattedMonthYear = computed(() => {
  return new Date(currentYear.value, currentMonth.value - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
});

const mapLogsToDictionary = (logs) => {
  const map = {};
  logs.forEach((item) => {
    map[`${item.staffId}_${item.logDate}_${item.shift}`] = item.status;
  });
  attendanceMap.value = map;
};

const highlightCell = (key) => {
  recentKey.value = key;
  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    if (recentKey.value === key) recentKey.value = '';
  }, 2200);
};

const showUndoToast = ({ title, detail, undoActions }) => {
  undoToast.value = { title, detail, undoActions };
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => {
    undoToast.value = null;
  }, 5000);
};

const dismissUndoToast = () => {
  clearTimeout(undoTimer);
  undoToast.value = null;
};

const fetchInitialData = async () => {
  loading.value = true;
  errorMessage.value = '';
  try {
    const [staffRes, logsRes] = await Promise.all([
      attendanceApi.getActiveStaff(),
      attendanceApi.getMonthlyLogs(currentYear.value, currentMonth.value),
    ]);
    staffList.value = staffRes.data;
    mapLogsToDictionary(logsRes.data);
  } catch (err) {
    errorMessage.value = 'Failed to connect to Spring Boot backend on http://localhost:2990.';
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const fetchMonthLogs = async () => {
  errorMessage.value = '';
  try {
    const logsRes = await attendanceApi.getMonthlyLogs(currentYear.value, currentMonth.value);
    mapLogsToDictionary(logsRes.data);
  } catch (err) {
    errorMessage.value = 'Could not load records for selected month.';
  }
};

const executeCellMutation = async ({ staffId, logDate, shift, status }) => {
  syncStatus.value = 'Saving...';
  errorMessage.value = '';

  try {
    if (!status || status === 'PRESENT') {
      await attendanceApi.clearAttendance(staffId, logDate, shift);
    } else {
      await attendanceApi.saveAttendance({ staffId, logDate, shift, status, notes: null });
    }
    syncStatus.value = 'Saved';
    setTimeout(() => {
      if (syncStatus.value === 'Saved') syncStatus.value = '';
    }, 1500);
  } catch (err) {
    syncStatus.value = '';
    errorMessage.value = 'Save failed. Syncing latest records...';
    await fetchMonthLogs();
  }
};

const applyStatusChange = ({ staffId, logDate, shift, status }) => {
  const key = `${staffId}_${logDate}_${shift}`;
  const effectiveStatus = status || 'PRESENT';

  if (effectiveStatus === 'PRESENT') {
    delete attendanceMap.value[key];
  } else {
    attendanceMap.value[key] = effectiveStatus;
  }

  highlightCell(key);

  const previousPromise = pendingCellRequests.get(key) || Promise.resolve();

  const nextPromise = previousPromise
    .catch(() => {})
    .then(() => executeCellMutation({ staffId, logDate, shift, status: effectiveStatus }))
    .finally(() => {
      if (pendingCellRequests.get(key) === nextPromise) {
        pendingCellRequests.delete(key);
      }
    });

  pendingCellRequests.set(key, nextPromise);
  return nextPromise;
};

const handleStatusUpdate = ({ staffId, logDate, shift, status }) => {
  const key = `${staffId}_${logDate}_${shift}`;
  const previousStatus = attendanceMap.value[key] || 'PRESENT';
  const nextStatus = status || 'PRESENT';
  const staff = staffList.value.find((p) => p.id === staffId);
  const shiftShort = shift === 'MORNING' ? 'AM' : 'PM';
  const shortDate = new Date(`${logDate}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });

  showUndoToast({
    title: `${staff?.name || 'Helper'} (${shiftShort}) • ${shortDate}`,
    detail: `${formatStatus(previousStatus)} → ${formatStatus(nextStatus)}`,
    undoActions: [{ staffId, logDate, shift, status: previousStatus }],
  });

  return applyStatusChange({ staffId, logDate, shift, status: nextStatus });
};

const triggerUndo = async () => {
  if (!undoToast.value) return;
  const actions = undoToast.value.undoActions;
  dismissUndoToast();

  await Promise.all(actions.map((action) => applyStatusChange(action)));
};

const resetTodayToPresent = async () => {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  savingBulk.value = true;
  const tasks = [];
  const undoActions = [];

  staffList.value.forEach((person) => {
    if (person.hasMorningShift) {
      const key = `${person.id}_${todayStr}_MORNING`;
      const prev = attendanceMap.value[key] || 'PRESENT';
      if (prev !== 'PRESENT') {
        undoActions.push({
          staffId: person.id,
          logDate: todayStr,
          shift: 'MORNING',
          status: prev,
        });
        tasks.push(
          applyStatusChange({
            staffId: person.id,
            logDate: todayStr,
            shift: 'MORNING',
            status: 'PRESENT',
          })
        );
      }
    }
    if (person.hasEveningShift) {
      const key = `${person.id}_${todayStr}_EVENING`;
      const prev = attendanceMap.value[key] || 'PRESENT';
      if (prev !== 'PRESENT') {
        undoActions.push({
          staffId: person.id,
          logDate: todayStr,
          shift: 'EVENING',
          status: prev,
        });
        tasks.push(
          applyStatusChange({
            staffId: person.id,
            logDate: todayStr,
            shift: 'EVENING',
            status: 'PRESENT',
          })
        );
      }
    }
  });

  if (undoActions.length > 0) {
    showUndoToast({
      title: 'Reset Today to Present',
      detail: `${undoActions.length} shifts restored to Present`,
      undoActions,
    });
    await Promise.all(tasks);
  }

  savingBulk.value = false;
};

const changeMonth = (delta) => {
  let newMonth = currentMonth.value + delta;
  let newYear = currentYear.value;

  if (newMonth > 12) {
    newMonth = 1;
    newYear++;
  } else if (newMonth < 1) {
    newMonth = 12;
    newYear--;
  }

  currentMonth.value = newMonth;
  currentYear.value = newYear;
  fetchMonthLogs();
};

onMounted(fetchInitialData);
</script>