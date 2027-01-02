<script setup>
// A "Did you mean …?" line with a button for each chord.
defineProps({
  items: { type: Array, required: true },
  label: { type: String, required: true }
});

defineEmits(["pick"]);
</script>

<template>
  <span class="chord-suggestions">
    <span>{{ label }}</span>
    <button v-for="item in items" :key="item.symbol" type="button" @click="$emit('pick', item.symbol)">{{ item.symbol }}</button>
  </span>
</template>
