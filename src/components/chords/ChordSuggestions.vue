<script setup>
// A "Did you mean …?" line. Each item is a button, or a link when it has an href.
defineProps({
  items: { type: Array, required: true },
  label: { type: String, required: true }
});

defineEmits(["pick"]);
</script>

<template>
  <span class="chord-suggestions">
    <span>{{ label }}</span>
    <template v-for="item in items" :key="item.symbol">
      <a v-if="item.href" :href="item.href">{{ item.symbol }}</a>
      <button v-else type="button" @click="$emit('pick', item.symbol)">{{ item.symbol }}</button>
    </template>
  </span>
</template>
