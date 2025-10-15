<script>
import { deepCopy, FilterType, GroupType } from "@visual-filter/common"
import VueVisualFilter from "../src/VueVisualFilter/index.vue"

export default {
  name: "Serve",
  components: { VueVisualFilter },
  data() {
    return {
      filteringOptions: {
        data: [
          { name: "First Name", type: "nominal", values: ["Obada", "Ahmad", "Omar"] },
          { name: "Last Name", type: "nominal", values: ["Khalili", "Drhili", "Hala hili"] },
          { name: "Grade", type: "numeric", values: [3.72, 3.52, 3.4] },
        ],
        methods: {
          numeric: {
            "="(cellValue, argument) { return cellValue == argument },
            ">"(cellValue, argument) { return cellValue > argument },
            "<"(cellValue, argument) { return cellValue < argument },
          },
          nominal: {
            contains(cellValue, argument) { return cellValue.includes(argument) },
            startsWith(cellValue, argument) { return cellValue.startsWith(argument) },
            endsWith(cellValue, argument) { return cellValue.endsWith(argument) },
          },
        },
      },
      savedFilter: null,
      undoStack: [],
      redoStack: [],
      filterKey: 0, 
    }
  },
  created() {
    // Load saved filter from localStorage
    const saved = localStorage.getItem("vueVisualFilterSaved")
    if (saved) {
      try {
        this.savedFilter = JSON.parse(saved)
      } catch {
        this.savedFilter = null
      }
    }

    // Load from URL if exists
    const params = new URLSearchParams(window.location.search)
    const queryFilter = params.get("filter")
    if (queryFilter) {
      try {
        this.savedFilter = JSON.parse(decodeURIComponent(queryFilter))
        localStorage.setItem("vueVisualFilterSaved", JSON.stringify(this.savedFilter))
      } catch {}
    }
  },
  methods: {
    captureFilterUpdate(ctx) {
      if (this.savedFilter) {
        this.undoStack.push(deepCopy(this.savedFilter))
      }
      this.savedFilter = deepCopy(ctx.filter)
      this.redoStack = []
      localStorage.setItem("vueVisualFilterSaved", JSON.stringify(this.savedFilter))
    },

    undo() {
      if (!this.undoStack.length) return
      this.redoStack.push(deepCopy(this.savedFilter))
      this.savedFilter = this.undoStack.pop()
      this.filterKey++ // force re-render
      localStorage.setItem("vueVisualFilterSaved", JSON.stringify(this.savedFilter))
    },

    redo() {
      if (!this.redoStack.length) return
      this.undoStack.push(deepCopy(this.savedFilter))
      this.savedFilter = this.redoStack.pop()
      this.filterKey++ 
      localStorage.setItem("vueVisualFilterSaved", JSON.stringify(this.savedFilter))
    },

    resetFilter() {
      this.savedFilter = { type: FilterType.GROUP, groupType: GroupType.AND, filters: [] }
      this.undoStack = []
      this.redoStack = []
      localStorage.removeItem("vueVisualFilterSaved")
      this.filterKey++
      // Update URL to clear filter param
      const url = new URL(window.location)
      url.searchParams.delete("filter")
      window.history.replaceState({}, "", url)
    },

    generatePreConfigLink() {
      if (!this.savedFilter) return
      const encoded = encodeURIComponent(JSON.stringify(this.savedFilter))
      const url = `${window.location.origin}${window.location.pathname}?filter=${encoded}`
      navigator.clipboard.writeText(url).then(() => {
        alert("Pre-configured link copied to clipboard!")
      })
      // Update URL immediately for visual feedback
      window.history.replaceState({}, "", url)
    },
  },
}
</script>

<template>
  <div class="p-6">
    <div class="mb-6 space-x-2">
      <button @click="undo" :disabled="!undoStack.length">Undo</button>
      <button @click="redo" :disabled="!redoStack.length">Redo</button>
      <button @click="resetFilter">Reset</button>
      <button @click="generatePreConfigLink" :disabled="!savedFilter">Copy Link</button>
    </div>

    <VueVisualFilter
      :key="filterKey"
      :filtering-options="filteringOptions"
      :model-value="savedFilter"
      @filter-update="captureFilterUpdate"
    />
  </div>
</template>
