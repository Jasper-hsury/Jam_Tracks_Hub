<script setup>
import { computed } from "vue";
import { useSiteLocale } from "../../i18n/useSiteLocale.js";
import { withCurrentYear } from "../../services/copyrightYear.mjs";

const { localePath, translate } = useSiteLocale();
const rights = computed(() => withCurrentYear(
  translate("footer.rights", "© {{year}} Jam Tracks Hub. All rights reserved.")
));
</script>

<template>
  <footer class="footer">
    <p>
      <span class="footer-rights">{{ rights }}</span>
      <span class="footer-legal-separator" aria-hidden="true"> · </span>
      <a class="footer-legal-link" :href="localePath('/legal.html')">{{ translate("footer.legal", "Legal & Usage Policy") }}</a>
    </p>
    <div class="social-links">
      <a
        href="https://youtube.com/@weekly_backing_track?si=-Rp6XDvP0A8fclp3"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="translate('footer.youtubeLabel', 'Visit Jam Tracks Hub YouTube channel')"
      >YouTube</a>
      <a
        href="https://www.instagram.com/reyu_jasper?igsh=dmVsazFvb2pwMmsw&utm_source=qr"
        target="_blank"
        rel="noopener noreferrer"
        :aria-label="translate('footer.instagramLabel', 'Visit Jasper\'s Instagram profile')"
      >Instagram</a>
    </div>
  </footer>
</template>
