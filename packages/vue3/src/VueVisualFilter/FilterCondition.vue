<script>
// We don't import DataType; detect by string to avoid drift between packages.
export default {
  name: "FilterCondition",
  emits: ["updateField", "deleteCondition"],
  props: {
    condition: { type: Object, required: true },
    fieldNames: { type: Array, required: true },
    numericMethodNames: { type: Array, required: true },
    nominalMethodNames: { type: Array, required: true },
    dateMethodNames: { type: Array, default: () => [] }, // may be empty
  },
  computed: {
    isNumeric() { return this.condition?.dataType === "numeric" },
    isDate()    { return this.condition?.dataType === "date" },
    isBetween() {
      const m = (this.condition?.method || "").toLowerCase()
      return this.isDate && m === "between"
    },
    methodList() {
      if (this.isNumeric) return this.numericMethodNames
      if (this.isDate)    return this.dateMethodNames
      return this.nominalMethodNames
    },
  },
  watch: {
    // Whenever the selected method changes, normalize the argument shape
    "condition.method": {
      immediate: true,
      handler(newVal) {
        const isBetween = this.isDate && String(newVal || "").toLowerCase() === "between"
        if (isBetween) {
          if (!Array.isArray(this.condition.argument)) {
            // normalize to 2-slot array
            this.$set?.(this.condition, "argument", ["", ""]) // Vue2 compat if needed
            this.condition.argument = ["", ""]
          } else if (this.condition.argument.length < 2) {
            this.condition.argument = [this.condition.argument[0] || "", ""]
          }
        } else {
          // For non-between methods, ensure a primitive string value
          if (Array.isArray(this.condition.argument)) {
            this.condition.argument = this.condition.argument[0] || ""
          }
        }
      },
    },
    // If datatype changes away from date while we’re between → normalize
    "condition.dataType"(t) {
      if (t !== "date" && Array.isArray(this.condition.argument)) {
        this.condition.argument = this.condition.argument[0] || ""
      }
    },
  },
  methods: {
    updateField(evt) {
      const newFieldName = evt?.target?.value ?? evt
      if (this.fieldNames.includes(newFieldName)) {
        this.$emit("updateField", this.condition, newFieldName)
      }
    },
  },
}
</script>

<template>
  <div class="space-x-2">
    <!-- Field -->
    <select
      v-model="condition.fieldName"
      @change="updateField"
      data-testid="field-name-select"
    >
      <option v-for="f in fieldNames" :key="f" :value="f">{{ f }}</option>
    </select>

    <!-- Method (list depends on dataType) -->
    <select v-model="condition.method" data-testid="method-select">
      <option v-for="m in methodList" :key="m" :value="m">{{ m }}</option>
    </select>

    <!-- Argument(s) -->
    <!-- numeric: single number -->
    <input
      v-if="isNumeric"
      type="number"
      v-model="condition.argument"
      data-testid="argument-input-number"
    />

    <!-- date, non-between: single date -->
    <input
      v-else-if="isDate && !isBetween"
      type="date"
      v-model="condition.argument"
      data-testid="argument-input-date"
    />

    <!-- date, between: two dates -->
    <template v-else-if="isBetween">
      <input
        type="date"
        v-model="condition.argument[0]"
        data-testid="argument-input-date-start"
      />
      <span>to</span>
      <input
        type="date"
        v-model="condition.argument[1]"
        data-testid="argument-input-date-end"
      />
    </template>

    <!-- nominal: single text -->
    <input
      v-else
      type="text"
      v-model="condition.argument"
      data-testid="argument-input-text"
    />

    <!-- Delete -->
    <button @click="$emit('deleteCondition', condition)" data-testid="remove-condition-button">x</button>
  </div>
</template>
