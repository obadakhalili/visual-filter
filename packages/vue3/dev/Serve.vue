<script setup>
import { ref, reactive, onMounted, nextTick } from "vue"
import VueVisualFilter from "../src/VueVisualFilter/index.vue"
import { FilterType, GroupType } from "@visual-filter/common"

const vf = ref(null)

const filteringOptions = {
  data: [
    { name: "First Name",  type: "nominal", values: ["Ahmad", "Ali", "Mohammed"] },
    { name: "Last Name",   type: "nominal", values: ["Abdul-Karim", "Al-Haj", "Habib"] },
    { name: "Grade",       type: "numeric", values: [3.5, 3.7, 3.9] },
    { name: "Created At",  type: "date",    values: ["2024-01-01", "2024-02-15", "2024-03-10"] },
  ],
  methods: {
    numeric: { "=":(a,b)=>a==b, ">":(a,b)=>a>b, "<":(a,b)=>a<b },
    nominal: {
      contains:(a,b)=>String(a).includes(b),
      startsWith:(a,b)=>String(a).startsWith(b),
      endsWith:(a,b)=>String(a).endsWith(b),
    },
    date: {
      before:  (cell,arg)=>new Date(cell) < new Date(arg),
      after:   (cell,arg)=>new Date(cell) > new Date(arg),
      on:      (cell,arg)=>new Date(cell).toDateString()===new Date(arg).toDateString(),
      between: (cell,[start,end]) => {
        if (!start || !end) return false
        const c = new Date(cell), s = new Date(start), e = new Date(end)
        return c >= s && c <= e
      },
    },
  },
}


const initialFilter = {
  type: FilterType.GROUP,
  groupType: GroupType.AND,
  filters: [{
    type: FilterType.CONDITION,
    fieldName: "Created At",
    dataType: "date",
    method: "between",
    argument: ["2024-01-01", "2024-02-29"],
  }],
}

const out = reactive({ filterJson: "", rowsJson: "", link: "" })
const onFilterUpdate = ({ filter, data }) => {
  out.filterJson = JSON.stringify(filter, null, 2)
  out.rowsJson   = JSON.stringify(data, null, 2)
  out.link = location.origin + location.pathname +
             "?filter=" + encodeURIComponent(JSON.stringify(filter))
}

onMounted(async () => {
  await nextTick()
  // support pre-configured link
  const q = new URLSearchParams(location.search)
  const raw = q.get("filter")
  if (raw) {
    try { vf.value?.loadFilter(JSON.parse(decodeURIComponent(raw))) }
    catch (e) { console.warn("Invalid ?filter:", e) }
  }
})

const reset = () => vf.value?.reset()
const undo  = () => vf.value?.undo()
const redo  = () => vf.value?.redo()
const save  = () => vf.value?.save()
const load  = () => vf.value?.loadSaved()
</script>

<template>
  <div style="padding:16px; font-family:sans-serif;">
    <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
      <button @click="reset">Reset</button>
      <button @click="undo">Undo</button>
      <button @click="redo">Redo</button>
      <button @click="save">Save</button>
      <button @click="load">Load Saved</button>
      <a :href="out.link" target="_blank">Open pre-configured link</a>
    </div>

    <VueVisualFilter
      ref="vf"
      :filtering-options="filteringOptions"
      :initialFilter="initialFilter"
      storageKey="myFilterKey"
      @filter-update="onFilterUpdate"
    />

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:16px;">
      <div>
        <h3>Current Filter JSON (ctx.filter)</h3>
        <pre style="background:#f7f7f7; padding:8px; min-height:200px;">{{ out.filterJson }}</pre>
      </div>
      <div>
        <h3>Filtered Rows (ctx.data)</h3>
        <pre style="background:#f7f7f7; padding:8px; min-height:200px;">{{ out.rowsJson }}</pre>
      </div>
    </div>

    <div v-if="out.link" style="margin-top:12px; word-break:break-all;">
      <strong>Sharable link:</strong> {{ out.link }}
    </div>
  </div>
</template>
