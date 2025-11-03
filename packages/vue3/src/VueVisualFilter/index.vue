<script>
import { h } from "vue"
import {
  FilterType,
  GroupType,
  DataType,
  deepCopy,
} from "@visual-filter/common/src/index.ts"
import applyFilter from "@visual-filter/applyer"

import FilterGroup from "./FilterGroup.vue"
import FilterCondition from "./FilterCondition.vue"


const defaultFilter = {
  type: FilterType.GROUP,
  groupType: GroupType.AND,
  filters: [],
}
export default {
  name: "VueVisualFilter",
  emits: ["filterUpdate","stateUpdate"],
  props: {
    filteringOptions: {
      type: Object,
      required: true,
      validator(value) {
        try {
          return (
            value.data.length &&
            value.data.every(
              (field, index, fields) =>
                typeof field.name === "string" &&
                typeof field.type === "string" &&
                field.values.constructor === Array &&
                (index > 0
                  ? field.values.length === fields[index - 1].values.length
                  : true),
            ) &&
            Object.values(value.methods.numeric).every(
              (method) => typeof method === "function",
            ) &&
            Object.values(value.methods.nominal).every(
              (method) => typeof method === "function",
            )
          )
        } catch {
          return false
        }
      },
    },
    buttonClass:{
      type:String,
      default:"px-2 py-1 rounded border text-sm font-bold cursor-pointer transition", 
    },
    selectClass:{
      type:String,
      default:"border rounded px-2 py-1",
    }
  },
  data() {
    return {
      filter: {
        type: FilterType.GROUP,
        groupType: GroupType.AND,
        filters: [],
      },
      history: [],
      future: [],
      isRestoring: false,
    }
  },
  computed: {
    fieldNames() {
      return this.filteringOptions.data.map((field) => field.name)
    },
    numericMethodNames() {
      return Object.keys(this.filteringOptions.methods.numeric)
    },
    nominalMethodNames() {
      return Object.keys(this.filteringOptions.methods.nominal)
    },
    methodNames() {
      return {
        [DataType.NUMERIC]: this.numericMethodNames,
        [DataType.NOMINAL]: this.nominalMethodNames,
      }
    },
  },
  watch: {
    filter: {
      deep: true,
        handler(newValue) {
          if (this.isRestoring) return;
          const last = this.history[this.history.length - 1];
          if (JSON.stringify(last) !== JSON.stringify(newValue)) {
            this.history.push(deepCopy(newValue));
            this.future = [];
          }
        this.$emit("filterUpdate", {
          filter: deepCopy(newValue),
          data: applyFilter(
            newValue,
            this.filteringOptions.methods,
            deepCopy(this.filteringOptions.data),
          ),
        })
        this.$emit("stateUpdate", {
          canUndo: this.history.length > 1,
          canRedo: this.future.length > 0,
          canLoad: localStorage.getItem("savedFilter") !== null,
          hasFilters: this.filter.filters.length > 0,
        })
      },
    },
  },
  methods: {
    updateConditionField(condition, newFieldName) {
      const {
        type: newType,
        values: [newSampleValue = ""],
      } = this.filteringOptions.data.find(
        (field) => field.name === newFieldName,
      )
      if (condition.dataType !== newType) {
        condition.method = this.methodNames[newType][0] || ""
        condition.argument = newSampleValue
        condition.dataType = newType
      }
    },
    addFilter(filters, newFilterType) {
      if (newFilterType === FilterType.GROUP) {
        filters.push({
          type: FilterType.GROUP,
          groupType: GroupType.AND,
          filters: [],
        })
      } else {
        const {
          name,
          type,
          values: [sampleValue = ""],
        } = this.filteringOptions.data[0]

        filters.push({
          type: FilterType.CONDITION,
          fieldName: name,
          dataType: type,
          method:
            (type === DataType.NUMERIC
              ? this.numericMethodNames[0]
              : this.nominalMethodNames[0]) || "",
          argument: sampleValue,
        })
      }
    },
    deleteFilter(filterToDelete) {
      function recursiveDeletion(filter, index, filters) {
        if (filter === filterToDelete) {
          filters.splice(index, 1)
        } else if (filter.type === FilterType.GROUP) {
          filter.filters.map(recursiveDeletion)
        }
      }

      if (filterToDelete !== this.filter) {
        recursiveDeletion(this.filter)
      }
    },
    save() {
      localStorage.setItem(
        "savedFilter",
        JSON.stringify({
          filter: this.filter,
          history: this.history,
          future: this.future,
        }),
      )
      this.history.push(deepCopy(this.filter));
      this.future = [];
    },
    load() {
      const savedFilter=localStorage.getItem("savedFilter");

      const savedState = JSON.parse(
        savedFilter ? savedFilter : "{}",
      )
      if (savedState && savedState.filter) {
        this.filter = deepCopy(savedState.filter);
        this.history = savedState.history || [];
        this.future = savedState.future || [];
      }
    },
    reset() {
      this.history = [];
      this.future = [];
      this.filter = deepCopy(defaultFilter);
    },
    undo() {
      if (this.history.length > 1) {
        const current = this.history.pop(); 
        this.future.push(current); 
        const prev = this.history[this.history.length - 1];
        this.isRestoring = true;
        this.filter = deepCopy(prev);
        this.isRestoring = false;
      }
    },

    redo() {
      if (this.future.length) {
        const next = this.future.pop();
        this.history.push(deepCopy(next));
        this.isRestoring = true;
        this.filter = deepCopy(next);
        this.isRestoring = false;
      }
    },
  },
  render() {
    const createVisualizer = (filter) => {
      if (filter.type === FilterType.GROUP) {
        return h(
          FilterGroup,
          {
            group: filter,
            filterTypes: Object.values(FilterType),
            groupTypes: Object.values(GroupType),
            removable: filter !== this.filter,
            onAddFilter: this.addFilter,
            onDeleteGroup: this.deleteFilter,
          },
          {
            groupTypes: this.$slots.groupTypes,
            filterAddition: this.$slots.filterAddition,
            groupDeletion: this.$slots.groupDeletion,
            groupChildren: () => filter.filters.map(createVisualizer),
          },
        )
      } else {
        return h(
          FilterCondition,
          {
            condition: filter,
            fieldNames: this.fieldNames,
            numericMethodNames: this.numericMethodNames,
            nominalMethodNames: this.nominalMethodNames,
            onUpdateField: this.updateConditionField,
            onDeleteCondition: this.deleteFilter,
            buttonClass:this.buttonClass,
            selectClass:this.selectClass,
          },
          {
            fieldUpdation: this.$slots.fieldUpdation,
            methodUpdation: this.$slots.methodUpdation,
            argumentUpdation: this.$slots.argumentUpdation,
            conditionDeletion: this.$slots.conditionDeletion,
          },
        )
      }
    }

    return createVisualizer(this.filter)
  },
}
</script>
