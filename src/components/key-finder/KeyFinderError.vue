<script setup>
import { computed } from "vue";

const props = defineProps({
  error: { type: Object, required: true },
  messages: { type: Object, required: true },
  statusText: { type: String, default: "Unknown" }
});

const message = computed(() => {
  if (props.error.code === "empty-file") return props.messages.emptyFile;
  if (props.error.code === "file-too-large") return props.messages.fileTooLarge;
  if (props.error.code === "container-too-large") return props.messages.containerTooLarge;
  if (props.error.code === "stopped") return props.messages.stopped;
  return props.error.message || props.messages.analysisFailed;
});

const suggestedFix = computed(() => {
  const lower = message.value.toLowerCase();
  let suggestion = "MP3 or WAV is the most stable. Try an audio-only file under 25 MB.";
  if (lower.includes("timed out") || lower.includes("render returned")) {
    suggestion = "The analyzer exceeded the hosting limit. Try a shorter MP3/WAV file, or run the local API.";
  }
  return suggestion;
});
</script>

<template>
  <div class="error-report">
    <strong>{{ messages.analysisFailed }}</strong>
    <p>{{ message }}</p>
    <dl>
      <div><dt>{{ messages.apiUrl }}</dt><dd>{{ error.baseUrl }}</dd></div>
      <div><dt>{{ messages.status }}</dt><dd>{{ statusText }}</dd></div>
      <div><dt>{{ messages.suggestedFix }}</dt><dd>{{ suggestedFix }}</dd></div>
    </dl>
  </div>
</template>
