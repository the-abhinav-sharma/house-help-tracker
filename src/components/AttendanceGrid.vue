<template>
  <div>
    <!-- MOBILE VIEW (< 768px): Single-Day Focus with Day Switcher -->
    <div class="md:hidden space-y-3">
      <!-- Day Selector Bar -->
      <div class="bg-white rounded-xl border border-slate-200 p-3 shadow-xs">
        <div class="flex items-center justify-between gap-2">
          <button
            @click="stepDay(-1)"
            :disabled="selectedDayIndex <= 0"
            class="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs active:scale-95 disabled:opacity-40"
          >
            Prev Day
          </button>

          <div class="text-center">
            <div class="font-bold text-slate-900 text-sm">
              {{ activeDay?.displayDate }} ({{ activeDay?.dayName }})
            </div>
            <button
              v-if="todayIndex !== -1 && selectedDayIndex !== todayIndex"
              @click="selectedDayIndex = todayIndex"
              class="text-xs font-semibold text-amber-600 underline mt-0.5"
            >
              Jump to Today
            </button>
            <span
              v-else-if="activeDay?.isToday"
              class="inline-block text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white px-2 py-0.5 rounded mt-0.5"
            >
              Today
            </span>
          </div>

          <button
            @click="stepDay(1)"
            :disabled="selectedDayIndex >= daysInMonth.length - 1"
            class="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs active:scale-95 disabled:opacity-40"
          >
            Next Day
          </button>
        </div>

        <!-- Quick Day Strip (Scrollable) -->
        <div
          ref="dayStripContainerRef"
          class="flex gap-1.5 overflow-x-auto pt-2.5 mt-2.5 border-t border-slate-100 pb-1"
        >
          <button
            v-for="(day, idx) in daysInMonth"
            :key="day.dateStr"
            :ref="(el) => { dayStripRefs[idx] = el; }"
            @click="selectedDayIndex = idx"
            :class="[
              'shrink-0 px-2 py-1 rounded-lg text-xs font-semibold transition',
              idx === selectedDayIndex
                ? 'bg-slate-900 text-white'
                : day.isToday
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-slate-50 text-slate-600 border border-slate-200',
            ]"
          >
            {{ day.dayNum }} {{ day.dayName }}
          </button>
        </div>
      </div>

      <!-- Helper Shift Cards for Selected Day -->
      <div v-if="activeDay" class="space-y-2.5">
        <div
          v-for="person in staffList"
          :key="person.id"
          class="bg-white rounded-xl border border-slate-200 p-3 shadow-xs"
        >
          <div class="flex items-center justify-between mb-2">
            <h3 class="font-bold text-slate-900 text-sm">{{ person.name }}</h3>
            <span class="text-[11px] text-slate-400">Tap to cycle</span>
          </div>

          <div
            :class="[
              'grid gap-2',
              person.hasMorningShift && person.hasEveningShift ? 'grid-cols-2' : 'grid-cols-1',
            ]"
          >
            <!-- Morning Shift Button -->
            <button
              v-if="person.hasMorningShift"
              type="button"
              @click="cycleStatus(person.id, activeDay.dateStr, 'MORNING')"
              :class="[
                badgeClass(getCellStatus(person.id, activeDay.dateStr, 'MORNING')),
                isRecent(person.id, activeDay.dateStr, 'MORNING')
                  ? 'ring-2 ring-amber-400 ring-offset-1'
                  : '',
              ]"
              class="py-2 px-3 rounded-lg font-semibold text-xs flex items-center justify-between transition active:scale-95 select-none"
            >
              <span class="opacity-80">AM</span>
              <span>{{ badgeLabel(getCellStatus(person.id, activeDay.dateStr, 'MORNING')) }}</span>
            </button>

            <!-- Evening Shift Button -->
            <button
              v-if="person.hasEveningShift"
              type="button"
              @click="cycleStatus(person.id, activeDay.dateStr, 'EVENING')"
              :class="[
                badgeClass(getCellStatus(person.id, activeDay.dateStr, 'EVENING')),
                isRecent(person.id, activeDay.dateStr, 'EVENING')
                  ? 'ring-2 ring-amber-400 ring-offset-1'
                  : '',
              ]"
              class="py-2 px-3 rounded-lg font-semibold text-xs flex items-center justify-between transition active:scale-95 select-none"
            >
              <span class="opacity-80">PM</span>
              <span>{{ badgeLabel(getCellStatus(person.id, activeDay.dateStr, 'EVENING')) }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- DESKTOP VIEW (>= 768px): Full Monthly Matrix Grid -->
    <div class="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto max-h-[68vh]">
        <table class="w-full text-sm text-left border-collapse">
          <thead class="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
            <tr>
              <th class="py-3 px-4 font-semibold w-36">Date</th>
              <th
                v-for="col in shiftColumns"
                :key="col.key"
                class="py-3 px-2 text-center font-semibold min-w-[100px]"
              >
                <div>{{ col.staffName }}</div>
                <div class="text-[11px] font-normal text-slate-500">
                  {{ col.shift === 'MORNING' ? 'AM' : 'PM' }}
                </div>
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="day in daysInMonth"
              :key="day.dateStr"
              :ref="(el) => { if (day.isToday) todayRowRef = el; }"
              :class="[
                'transition-colors',
                day.isToday ? 'bg-amber-50/60 font-medium' : 'hover:bg-slate-50',
              ]"
            >
              <td class="py-2.5 px-4 whitespace-nowrap">
                <div class="flex items-center gap-2">
                  <span class="text-slate-900">{{ day.displayDate }}</span>
                  <span
                    :class="[
                      'text-xs px-1.5 py-0.5 rounded',
                      day.isWeekend ? 'bg-slate-200 text-slate-700' : 'text-slate-400',
                    ]"
                  >
                    {{ day.dayName }}
                  </span>
                  <span
                    v-if="day.isToday"
                    class="text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white px-1.5 py-0.5 rounded"
                  >
                    Today
                  </span>
                </div>
              </td>

              <td
                v-for="col in shiftColumns"
                :key="`${day.dateStr}_${col.key}`"
                class="py-2 px-2 text-center"
              >
                <button
                  type="button"
                  @click="cycleStatus(col.staffId, day.dateStr, col.shift)"
                  :class="[
                    badgeClass(getCellStatus(col.staffId, day.dateStr, col.shift)),
                    isRecent(col.staffId, day.dateStr, col.shift)
                      ? 'ring-2 ring-amber-400 ring-offset-1'
                      : '',
                  ]"
                  class="w-20 py-1.5 rounded-lg font-semibold text-xs transition active:scale-95 select-none"
                  :title="`${col.staffName} (${col.shift})`"
                >
                  {{ badgeLabel(getCellStatus(col.staffId, day.dateStr, col.shift)) }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue';

const props = defineProps({
  year: Number,
  month: Number,
  staffList: Array,
  attendanceMap: Object,
  recentKey: { type: String, default: '' },
});

const emit = defineEmits(['update-status']);
const todayRowRef = ref(null);
const dayStripContainerRef = ref(null);
const dayStripRefs = ref([]);
const selectedDayIndex = ref(0);
const STATUS_CYCLE = ['PRESENT', 'UNPLANNED_LEAVE', 'PAID_OFF_BY_ME'];

const isRecent = (staffId, dateStr, shift) => {
  return props.recentKey === `${staffId}_${dateStr}_${shift}`;
};

const shiftColumns = computed(() => {
  const cols = [];
  props.staffList.forEach((person) => {
    if (person.hasMorningShift) {
      cols.push({
        key: `${person.id}_MORNING`,
        staffId: person.id,
        staffName: person.name,
        shift: 'MORNING',
      });
    }
    if (person.hasEveningShift) {
      cols.push({
        key: `${person.id}_EVENING`,
        staffId: person.id,
        staffName: person.name,
        shift: 'EVENING',
      });
    }
  });
  return cols;
});

const daysInMonth = computed(() => {
  const totalDays = new Date(props.year, props.month, 0).getDate();
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const days = [];
  for (let d = 1; d <= totalDays; d++) {
    const dateObj = new Date(props.year, props.month - 1, d);
    const dateStr = `${props.year}-${String(props.month).padStart(2, '0')}-${String(d).padStart(
      2,
      '0'
    )}`;
    const dayOfWeek = dateObj.getDay();

    days.push({
      dateStr,
      dayNum: d,
      displayDate: dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      dayName: dateObj.toLocaleDateString('en-IN', { weekday: 'short' }),
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      isToday: dateStr === todayStr,
    });
  }
  return days;
});

const todayIndex = computed(() => daysInMonth.value.findIndex((d) => d.isToday));

const activeDay = computed(() => {
  if (!daysInMonth.value.length) return null;
  const idx = Math.min(Math.max(selectedDayIndex.value, 0), daysInMonth.value.length - 1);
  return daysInMonth.value[idx];
});

const stepDay = (delta) => {
  const next = selectedDayIndex.value + delta;
  if (next >= 0 && next < daysInMonth.value.length) {
    selectedDayIndex.value = next;
  }
};

const centerSelectedDay = async (behavior = 'smooth') => {
  await nextTick();
  requestAnimationFrame(() => {
    const container = dayStripContainerRef.value;
    const target = dayStripRefs.value[selectedDayIndex.value];
    if (!container || !target) return;

    const targetCenter = target.offsetLeft + target.offsetWidth / 2;
    const scrollLeft = Math.max(0, targetCenter - container.clientWidth / 2);
    container.scrollTo({
      left: scrollLeft,
      behavior,
    });
  });
};

watch(
  [() => props.year, () => props.month, daysInMonth],
  async () => {
    dayStripRefs.value = [];
    selectedDayIndex.value = todayIndex.value !== -1 ? todayIndex.value : 0;
    await centerSelectedDay('auto');
  },
  { immediate: true }
);

watch(
  () => props.staffList?.length,
  async (len) => {
    if (len > 0) {
      await centerSelectedDay('auto');
    }
  }
);

watch(selectedDayIndex, () => {
  centerSelectedDay('smooth');
});

const getCellStatus = (staffId, dateStr, shift) => {
  return props.attendanceMap[`${staffId}_${dateStr}_${shift}`] || 'PRESENT';
};

const cycleStatus = (staffId, dateStr, shift) => {
  const current = getCellStatus(staffId, dateStr, shift);
  const nextIndex = (STATUS_CYCLE.indexOf(current) + 1) % STATUS_CYCLE.length;
  emit('update-status', {
    staffId,
    logDate: dateStr,
    shift,
    status: STATUS_CYCLE[nextIndex],
  });
};

const badgeLabel = (status) => {
  switch (status || 'PRESENT') {
    case 'PRESENT':
      return 'Present';
    case 'UNPLANNED_LEAVE':
      return 'Leave';
    case 'PAID_OFF_BY_ME':
      return 'Off (Me)';
    default:
      return 'Present';
  }
};

const badgeClass = (status) => {
  switch (status || 'PRESENT') {
    case 'PRESENT':
      return 'bg-emerald-500 text-white hover:bg-emerald-600';
    case 'UNPLANNED_LEAVE':
      return 'bg-rose-500 text-white hover:bg-rose-600';
    case 'PAID_OFF_BY_ME':
      return 'bg-sky-500 text-white hover:bg-sky-600';
    default:
      return 'bg-emerald-500 text-white hover:bg-emerald-600';
  }
};

watch(
  () => props.attendanceMap,
  async () => {
    await nextTick();
    if (todayRowRef.value) {
      todayRowRef.value.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  },
  { once: true }
);
</script>