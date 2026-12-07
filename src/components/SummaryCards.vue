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
          {{ statsByStaffId[person.id]?.totalLogged ?? 0 }} shifts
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
});

const shiftLabel = (person) => {
  if (person.hasMorningShift && person.hasEveningShift) return 'Morning & Evening';
  if (person.hasMorningShift) return 'Morning Only';
  return 'Evening Only';
};

const statsByStaffId = computed(() => {
  const totals = {};
  props.staffList.forEach((person) => {
    totals[person.id] = { present: 0, leave: 0, offByMe: 0, totalLogged: 0 };
  });

  Object.entries(props.attendanceMap).forEach(([key, status]) => {
    const staffIdStr = key.split('_')[0];
    if (!totals[staffIdStr]) return;

    if (status === 'PRESENT') totals[staffIdStr].present++;
    else if (status === 'UNPLANNED_LEAVE') totals[staffIdStr].leave++;
    else if (status === 'PAID_OFF_BY_ME') totals[staffIdStr].offByMe++;

    totals[staffIdStr].totalLogged =
      totals[staffIdStr].present + totals[staffIdStr].leave + totals[staffIdStr].offByMe;
  });

  return totals;
});
</script>