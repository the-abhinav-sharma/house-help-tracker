<template>
  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-5 sm:mb-6">
    <div
      v-for="person in staffList"
      :key="person.id"
      class="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-xs"
    >
      <div class="flex items-center justify-between gap-2 mb-3">
        <div class="min-w-0">
          <h3 class="font-bold text-slate-900 text-base sm:text-lg truncate">{{ person.name }}</h3>
          <p class="text-xs text-slate-500">{{ shiftLabel(person) }}</p>
        </div>
        <span class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
          {{ statsByStaffId[person.id]?.totalShifts ?? 0 }} shifts
        </span>
      </div>

      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="bg-emerald-50 border border-emerald-100 rounded-lg p-2">
          <div class="text-lg sm:text-xl font-bold text-emerald-700">
            {{ statsByStaffId[person.id]?.present ?? 0 }}
          </div>
          <div class="text-[10px] sm:text-[11px] font-medium text-emerald-600 uppercase">Present</div>
        </div>
        <div class="bg-rose-50 border border-rose-100 rounded-lg p-2">
          <div class="text-lg sm:text-xl font-bold text-rose-700">
            {{ statsByStaffId[person.id]?.leave ?? 0 }}
          </div>
          <div class="text-[10px] sm:text-[11px] font-medium text-rose-600 uppercase">Leave</div>
        </div>
        <div class="bg-sky-50 border border-sky-100 rounded-lg p-2">
          <div class="text-lg sm:text-xl font-bold text-sky-700">
            {{ statsByStaffId[person.id]?.offByMe ?? 0 }}
          </div>
          <div class="text-[10px] sm:text-[11px] font-medium text-sky-600 uppercase">Off by Me</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  staffList: { type: Array, required: true },
  attendanceMap: { type: Object, required: true },
  year: { type: Number, required: true },
  month: { type: Number, required: true },
});

const shiftLabel = (person) => {
  if (person.hasMorningShift && person.hasEveningShift) return 'Morning & Evening';
  if (person.hasMorningShift) return 'Morning Only';
  return 'Evening Only';
};

const countedDaysInMonth = computed(() => {
  const totalDays = new Date(props.year, props.month, 0).getDate();
  const today = new Date();
  const curYear = today.getFullYear();
  const curMonth = today.getMonth() + 1;

  if (props.year > curYear || (props.year === curYear && props.month > curMonth)) {
    return [];
  }

  const maxDay =
    props.year === curYear && props.month === curMonth ? today.getDate() : totalDays;

  const days = [];
  for (let d = 1; d <= maxDay; d++) {
    days.push(
      `${props.year}-${String(props.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    );
  }
  return days;
});

const statsByStaffId = computed(() => {
  const totals = {};
  const days = countedDaysInMonth.value;

  props.staffList.forEach((person) => {
    let present = 0;
    let leave = 0;
    let offByMe = 0;

    const shifts = [];
    if (person.hasMorningShift) shifts.push('MORNING');
    if (person.hasEveningShift) shifts.push('EVENING');

    days.forEach((dateStr) => {
      shifts.forEach((shift) => {
        const status = props.attendanceMap[`${person.id}_${dateStr}_${shift}`] || 'PRESENT';
        if (status === 'UNPLANNED_LEAVE') leave++;
        else if (status === 'PAID_OFF_BY_ME') offByMe++;
        else present++;
      });
    });

    totals[person.id] = {
      present,
      leave,
      offByMe,
      totalShifts: present + leave + offByMe,
    };
  });

  return totals;
});
</script>