<script>
import { DataType } from '@visual-filter/common/src/index.ts';

export default {
  name: "FilterCondition",
  emits: ["updateField", "deleteCondition"],
  props: {
    condition: {
      type: Object,
      required: true,
      validator(value) {
        return value.constructor === Object
      },
    },
    fieldNames: {
      type: Array,
      required: true,
    },
    numericMethodNames: {
      type: Array,
      required: true,
    },
    nominalMethodNames: {
      type: Array,
      required: true,
    },
    buttonClass: {
      type: String,
      default: "px-2 py-1 rounded border text-sm font-bold cursor-pointer transition", 
    },
    selectClass: {
      type: String,
      default: "border rounded px-2 py-1",
    },

  },
  computed: {
    isNumeric() {
      return this.condition.dataType === DataType.NUMERIC
    },
    methodNames() {
      switch (this.condition.dataType) {
        case DataType.NUMERIC:
          return this.numericMethodNames;
        case DataType.NOMINAL:
          return this.nominalMethodNames;
        default:
          return [];
      }
    },
  },
  methods: {
    updateField(newFieldName) {
      if (this.fieldNames.includes(newFieldName)) {
        this.$emit("updateField", this.condition, newFieldName)
      }
    },
  },
}
</script>

<template>
  <div class="space-x-2">
    <slot name="fieldUpdation" v-bind="{ fieldNames, condition, updateField }">
      <select
        v-model="condition.fieldName"
        @change="updateField($event.target.value)"
        data-testId="field-name-select"
        :class="selectClass"
      >
        <option v-for="field in fieldNames" :key="field" :value="field">
          {{ field }}
        </option>
      </select>
    </slot>
    <slot
      name="methodUpdation"
      v-bind="{
        methodNames,
        condition,
      }"
    >
      <select v-model="condition.method" data-testId="method-select" :class="selectClass"
>
        <option
          v-for="method in methodNames"
          :key="method"
          :value="method"
        >
          {{ method }}
        </option>
      </select>
    </slot>
    <slot name="argumentUpdation" :condition="condition">
      <input
        type="text"
        v-model="condition.argument"
        data-testId="argument-input"
        :class="selectClass"
      />
    </slot>
    <slot
      name="conditionDeletion"
      :deleteCondition="() => $emit('deleteCondition', condition)"
    >
      <button @click="$emit('deleteCondition', condition)" :class="buttonClass" data-testId="remove-condition-button">x</button>
    </slot>
  </div>
</template>
