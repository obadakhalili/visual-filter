<script>
export default {
  name: "Serve",
  data() {
    return {
      filteringOptions: {
        data: [
          {
            name: "First Name",
            type: "nominal",
            values: ["Obada", "Ahmad", "Omar"],
          },
          {
            name: "Last Name",
            type: "nominal",
            values: ["Khalili", "Drhili", "Hala hili"],
          },
          {
            name: "Grade",
            type: "numeric",
            values: [3.72, 3.52, 3.4],
          },
        ],
        methods: {
          numeric: {
            "="(cellValue, argument) {
              return cellValue == argument
            },
            ">"(cellValue, argument) {
              return cellValue > argument
            },
            "<"(cellValue, argument) {
              return cellValue < argument
            },
          },
          nominal: {
            contains(cellValue, argument) {
              return cellValue.includes(argument)
            },
            startsWith(cellValue, argument) {
              return cellValue.startsWith(argument)
            },
            endsWith(cellValue, argument) {
              return cellValue.endsWith(argument)
            },
          },
          
        },
      },
      isUndo:false,
      isRedo:false,
      isLoad:false,
      canSave:false,
      hasFilters:false,
    }
  },
  methods: {
    captureFilterUpdate(ctx) {
      console.log(ctx)
    },
    updateState(state) {
      this.isUndo = state.canUndo
      this.isRedo = state.canRedo
      this.isLoad = state.canLoad
      this.canSave = state.hasFilters
      this.hasFilters = state.hasFilters
    },
  },
  
  mounted() {
    const params = new URLSearchParams(window.location.search);
    const filterParam = params.get("filter");
    this.isLoad = localStorage.getItem("savedFilter") !== null;
    if (filterParam === "grades") {
      this.$refs.vf.filter = {
        type: "group",
        groupType: "and",
        filters: [
          {
            type: "condition",
            fieldName: "Grade",
            dataType: "numeric",
            method: ">",
            argument: 3.5,
          },
        ],
      };
    } else if (filterParam === "first_name_adam") {
      this.$refs.vf.filter = {
        type: "group",
        groupType: "and",
        filters: [
          {
            type: "condition",
            fieldName: "First Name",
            dataType: "nominal",
            method: "startsWith",
            argument: "Adam",
          },
        ],
      };
    }
  },
}
</script>

<template>
  <div style="padding: 20px">

    <div class="buttons">
      <button @click="$refs.vf.save()" :disabled="!canSave">Save</button>
      <button @click="$refs.vf.load()" :disabled="!isLoad">Load</button>
      <button @click="$refs.vf.reset()" :disabled="!hasFilters">Reset</button>
      <button @click="$refs.vf.undo()" :disabled="!isUndo">Undo</button>
      <button @click="$refs.vf.redo()" :disabled="!isRedo">Redo</button>
    </div>
    
    <VueVisualFilter
      ref="vf"
      :filtering-options="filteringOptions"
      @filter-update="captureFilterUpdate"
      @state-update="updateState"
      buttonClass="bg-red-300 text-white border px-2 py-1 cursor-pointer rounded-full"
      selectClass="px-2 py-1 rounded-xl"
    />

    
    <div style="margin-top: 15px;">
      <h4>Preconfigured Filters:</h4>
      <a href="?filter=grades">Load "Grade > 3.5"</a>
      <a href="?filter=first_name_adam" style="margin-left: 10px;">Load "First Name starts with Adam"</a>
    </div>

  </div>
</template>

<style scoped>
.buttons {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}
.buttons button {
  padding: 8px 12px;
  font-size: 14px;
  cursor: pointer;
  background-color: #f0f0f0;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.buttons button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
  background-color: #e0e0e0;
  border-color: #ccc;
}
</style>
