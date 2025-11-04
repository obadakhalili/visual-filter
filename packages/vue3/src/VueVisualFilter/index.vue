<script>
import { h } from "vue"
import { FilterType, GroupType, DataType as BaseDataType, deepCopy } from "@visual-filter/common"
import applyFilter from "@visual-filter/applyer"

import FilterGroup from "./FilterGroup.vue"
import FilterCondition from "./FilterCondition.vue"

// Extend DataType locally (in case the common package doesn't yet include 'date')
const DataType = { ...BaseDataType, DATE: "date" }

const EMPTY_ROOT = () => ({
  type: FilterType.GROUP,
  groupType: GroupType.AND,
  filters: [],
})

export default {
  name: "VueVisualFilter",
  emits: ["filterUpdate", "update:modelValue"],
  props: {
    filteringOptions: { type: Object, required: true },
    modelValue: { type: Object, default: null },
    initialFilter: { type: Object, default: null },
    storageKey: { type: String, default: null }, 
  },

  data() {
    return {
      internalFilter: EMPTY_ROOT(),
      history: [],
      historyIndex: -1,
      lastSaved: null,
      isProgrammatic: false,
      lastRecordedJSON: "",
    }
  },

  computed: {
    filter: {
      get() { return this.modelValue ?? this.internalFilter },
      set(v) { this.modelValue ? this.$emit("update:modelValue", deepCopy(v)) : (this.internalFilter = v) },
    },
    fieldNames() { return this.filteringOptions.data.map(f => f.name) },
    numericMethodNames() { return Object.keys(this.filteringOptions.methods.numeric || {}) },
    nominalMethodNames() { return Object.keys(this.filteringOptions.methods.nominal || {}) },
    dateMethodNames()    { return Object.keys(this.filteringOptions.methods.date    || {}) },
  },

  watch: {
    filter: {
      deep: true,
      handler() {
        // emit results
        this.$emit("filterUpdate", {
          filter: deepCopy(this.filter),
          data: applyFilter(
            this.filter,
            this.filteringOptions.methods,
            deepCopy(this.filteringOptions.data),
          ),
        })

        // history (skip programmatic restores)
        if (this.isProgrammatic) return
        const json = JSON.stringify(this.filter)
        if (json !== this.lastRecordedJSON) {
          this.pushHistory(this.filter)
          this.lastRecordedJSON = json
        }
      },
    },
    initialFilter: {
      immediate: true,
      deep: true,
      handler(val) {
        const base = val && typeof val === "object" ? val : EMPTY_ROOT()
        this._programmatic(() => {
          this.filter = deepCopy(base)
          this.history = [deepCopy(base)]
          this.historyIndex = 0
          this.lastRecordedJSON = JSON.stringify(this.filter)
        })
      },
    },
  },

  methods: {
    _programmatic(fn) {
      const prev = this.isProgrammatic
      this.isProgrammatic = true
      try { fn() } finally { this.isProgrammatic = prev }
    },

    pushHistory(state) {
      if (this.historyIndex < this.history.length - 1)
        this.history = this.history.slice(0, this.historyIndex + 1)
      this.history.push(deepCopy(state))
      this.historyIndex = this.history.length - 1
    },

    restoreFromHistory(i) {
      if (i < 0 || i >= this.history.length) return
      this._programmatic(() => {
        this.filter = deepCopy(this.history[i])
        this.historyIndex = i
        this.lastRecordedJSON = JSON.stringify(this.filter)
      })
    },

    undo() { if (this.historyIndex > 0) this.restoreFromHistory(this.historyIndex - 1) },
    redo() { if (this.historyIndex < this.history.length - 1) this.restoreFromHistory(this.historyIndex + 1) },

    updateConditionField(cond, newFieldName) {
      const t = this.filteringOptions.data.find(f => f.name === newFieldName)
      if (!t) return
      const { type: newType, values: [sample = ""] } = t

      if (cond.dataType !== newType) {
        // choose method by type
        if (newType === DataType.NUMERIC)      cond.method = this.numericMethodNames[0] || ""
        else if (newType === DataType.DATE)    cond.method = this.dateMethodNames[0]    || ""
        else                                   cond.method = this.nominalMethodNames[0] || ""

        // normalize argument shape when switching types
        cond.argument = sample
        cond.dataType = newType
      }

      cond.fieldName = newFieldName
      this.filter = deepCopy(this.filter)
    },

    addFilter(filters, newFilterType) {
      if (newFilterType === FilterType.GROUP) {
        filters.push({ type: FilterType.GROUP, groupType: GroupType.AND, filters: [] })
      } else {
        const { name, type, values: [sample = ""] } = this.filteringOptions.data[0]
        const method =
          (type === DataType.NUMERIC
            ? this.numericMethodNames[0]
            : type === DataType.DATE
              ? this.dateMethodNames[0]
              : this.nominalMethodNames[0]) || ""
        filters.push({
          type: FilterType.CONDITION,
          fieldName: name,
          dataType: type,
          method,
          argument: method.toLowerCase() === "between" ? ["", ""] : sample,
        })
      }
      this.filter = deepCopy(this.filter)
    },

    deleteFilter(target) {
      const rm = (node) => {
        if (!node || node.type !== FilterType.GROUP) return false
        const a = node.filters
        for (let i = 0; i < a.length; i++) {
          const c = a[i]
          if (c === target) { a.splice(i, 1); return true }
          if (c.type === FilterType.GROUP && rm(c)) return true
        }
        return false
      }
      if (target !== this.filter) { rm(this.filter); this.filter = deepCopy(this.filter) }
    },

    // public API
    loadFilter(next) {
      this._programmatic(() => {
        const clone = deepCopy(next)
        this.filter = clone
        this.history = [deepCopy(clone)]
        this.historyIndex = 0
        this.lastRecordedJSON = JSON.stringify(this.filter)
      })
    },
    reset() {
      const base = this.initialFilter ?? EMPTY_ROOT()
      this.loadFilter(base)
    },
    save() {
      this.lastSaved = deepCopy(this.filter)
      if (this.storageKey) {
        try { localStorage.setItem(this.storageKey, JSON.stringify(this.lastSaved)) } catch {}
      }
    },
    loadSaved() {
      let src = this.lastSaved
      if (!src && this.storageKey) {
        try {
          const raw = localStorage.getItem(this.storageKey)
          if (raw) src = JSON.parse(raw)
        } catch {}
      }
      if (!src) return
      this.loadFilter(src)
    },
  },

  render() {
    const build = (f) =>
      f.type === FilterType.GROUP
        ? h(
            FilterGroup,
            {
              group: f,
              filterTypes: Object.values(FilterType),
              groupTypes: Object.values(GroupType),
              removable: f !== this.filter,
              onAddFilter: this.addFilter,
              onDeleteGroup: this.deleteFilter,
            },
            {
              groupTypes: this.$slots.groupTypes,
              filterAddition: this.$slots.filterAddition,
              groupDeletion: this.$slots.groupDeletion,
              groupChildren: () => f.filters.map(build),
            },
          )
        : h(
            FilterCondition,
            {
              condition: f,
              fieldNames: this.fieldNames,
              numericMethodNames: this.numericMethodNames,
              nominalMethodNames: this.nominalMethodNames,
              dateMethodNames: this.dateMethodNames,
              onUpdateField: this.updateConditionField,
              onDeleteCondition: this.deleteFilter,
            },
            {
              fieldUpdation: this.$slots.fieldUpdation,
              methodUpdation: this.$slots.methodUpdation,
              argumentUpdation: this.$slots.argumentUpdation,
              conditionDeletion: this.$slots.conditionDeletion,
            },
          )
    return build(this.filter)
  },
}
</script>
